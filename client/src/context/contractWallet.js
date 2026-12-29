import { BrowserProvider, Contract, getAddress } from 'ethers';

const abi = [
  'function admin() view returns (address)',
  'function addRecord(string,address,string)',
  'function getRecordByHash(string) view returns (string,address,address,uint256,string)',
  'function getPatientRecords(address) view returns (string[])',
  'function verifyDoctor(address) view returns (bool)'
];

export async function contractWallet(wallet, deployment, local) {
  const network = local ? 'Hardhat (31337)' : 'Sepolia';
  const chainId = local ? 31337 : 11155111;
  if (deployment.chainId !== chainId) throw Error('Unexpected contract network');
  const address = getAddress(deployment.MedicalRecords);
  const correctChain = async () => BigInt(await wallet.request({ method: 'eth_chainId' })) === BigInt(chainId);
  const params = [{ chainId: '0x' + chainId.toString(16) }];
  const switchChain = () => wallet.request({ method: 'wallet_switchEthereumChain', params });
  if (!await correctChain()) {
    try {
      await switchChain();
    } catch (error) {
      const missing = error.code === 4902 || error.data?.originalError?.code === 4902;
      if (!missing || !local) throw error;
      await wallet.request({
        method: 'wallet_addEthereumChain',
        params: [{
          ...params[0], chainName: 'Vaidya Hardhat Local', rpcUrls: ['http://127.0.0.1:8545'],
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }
        }]
      });
      if (!await correctChain()) await switchChain();
    }
  }
  if (!await correctChain()) throw Error('Wrong network');
  const code = await wallet.request({ method: 'eth_getCode', params: [address, 'latest'] });
  if (!code || /^0x0*$/.test(code)) {
    throw Object.assign(Error('Missing contract'), { code: 'NO_CONTRACT' });
  }
  const provider = new BrowserProvider(wallet);
  const signer = await provider.getSigner();
  const account = await signer.getAddress();
  const contract = new Contract(address, abi, signer);
  await contract.admin();
  const isDoctor = await contract.verifyDoctor(account);
  if (!await correctChain()) throw Error('Network changed');
  return {
    network, account, isDoctor,
    getRecord: hash => contract.getRecordByHash(hash),
    getPatientRecords: patient => contract.getPatientRecords(patient),
    async addMedicalRecord(...args) {
      if (!await correctChain()) throw Error('Network changed');
      const tx = await contract.addRecord(...args);
      return tx.wait();
    }
  };
}
