const { Contract, Wallet, FetchRequest, JsonRpcProvider, getAddress, ZeroAddress, ZeroHash } = require('ethers');

const catalog = Object.freeze({
  diagnosis: ['Seasonal allergies', 'Common cold', 'Mild sprain', 'Skin irritation', 'Routine checkup'],
  prescription: ['None', 'Antihistamine', 'Pain relief', 'Topical care', 'Other'],
  treatment: ['Observation', 'Follow-up visit', 'Physical therapy', 'Supportive care', 'Referral']
});
const fields = Object.keys(catalog);
const abi = [
  'function publisher() view returns (address)',
  'function catalog() pure returns (string[5],string[5],string[5])',
  'function publish(bytes32,uint8,uint8,uint8)',
  'function read(bytes32) view returns ((bytes32 id,uint8 diagnosis,uint8 prescription,uint8 treatment))',
  'function latest(uint256,uint256) view returns (uint256,(bytes32 id,uint8 diagnosis,uint8 prescription,uint8 treatment)[])'
];

// Only these three codes, in this order, can cross the publication boundary.
function encodeSummary(summary) {
  if (!summary || typeof summary !== 'object' || Object.keys(summary).length !== fields.length) return null;
  const codes = fields.map(key => catalog[key].indexOf(summary[key]));
  return codes.includes(-1) ? null : codes;
}

function decode(row) {
  if (row.id === ZeroHash) return null;
  const summary = { id: row.id };
  for (const key of fields) {
    const label = catalog[key][Number(row[key])];
    if (!label) throw Error('Unknown category');
    summary[key] = label;
  }
  return summary;
}

function reportRegistry({ provider, chainId, address, signer }) {
  if (![31337, 11155111].includes(chainId)) throw Error('Unsupported report network.');
  const contract = getAddress(address);
  if (contract === ZeroAddress) throw Error('Missing contract.');
  const reader = new Contract(contract, abi, provider);
  const target = { chainId, contract, network: chainId === 31337 ? 'Local Hardhat' : 'Sepolia' };
  async function check() {
    if (Number(await provider.send('eth_chainId', [])) !== chainId) throw Error('Wrong chain.');
    const labels = await reader.catalog();
    if (JSON.stringify(labels) !== JSON.stringify(Object.values(catalog))) throw Error('Unexpected catalog.');
  }
  let sending = false;
  return {
    target,
    async list(offset) {
      await check();
      const [total, rows] = await reader.latest(offset, 10);
      return { total: Number(total), reports: rows.map(decode) };
    },
    async read(id) {
      await check();
      return decode(await reader.read(id));
    },
    async publish(id, summary, previousTx) {
      const codes = encodeSummary(summary);
      if (!codes) throw Error('Invalid summary.');
      if (sending) throw Error('Relayer busy.');
      sending = true;
      try {
        await check();
        const writer = await signer();
        if (await reader.publisher() !== await writer.getAddress()) throw Error('Incorrect relayer.');
        const existing = decode(await reader.read(id));
        if (existing) {
          if (!fields.every(key => existing[key] === summary[key])) throw Error('Conflicting publication.');
          return { txHash: previousTx, confirmed: true };
        }
        if (previousTx) {
          const tx = await provider.getTransaction(previousTx);
          if (tx && !tx.blockNumber) return { txHash: previousTx, confirmed: false };
          if (tx && (await provider.getTransactionReceipt(previousTx))?.status !== 0) {
            throw Error('Publication pending reconciliation.');
          }
        }
        const sent = await reader.connect(writer).publish(id, ...codes, { chainId });
        return { txHash: sent.hash, confirmed: false };
      } finally {
        sending = false;
      }
    }
  };
}

// Server-only. An invalid setup never routes a transaction to another network.
function configuredRegistry(local) {
  if (local && process.env.NODE_ENV !== 'production') {
    const provider = new JsonRpcProvider('http://127.0.0.1:8545', 31337, { staticNetwork: true });
    return reportRegistry({ provider, chainId: 31337, address: require('../../contracts/contract-address.json').PublicReports,
      signer: () => provider.getSigner(1) });
  }
  const { SEPOLIA_RPC_URL: url, SEPOLIA_MEDICAL_RECORDS_ADDRESS: address, RELAYER_PRIVATE_KEY: key } = process.env;
  if (!url && !address && !key) return null;
  try {
    if (!key || new URL(url).protocol !== 'https:') throw Error('Missing settings.');
    const request = new FetchRequest(url);
    request.timeout = 8000;
    const provider = new JsonRpcProvider(request, 11155111, { staticNetwork: true, cacheTimeout: -1 });
    const wallet = new Wallet(key, provider);
    return reportRegistry({ provider, chainId: 11155111, address, signer: () => wallet });
  } catch {
    console.warn('Public reports disabled. Check the Sepolia address, HTTPS RPC and relayer settings.');
    return null;
  }
}

module.exports = { catalog, encodeSummary, reportRegistry, configuredRegistry };
