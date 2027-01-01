const { ethers, network } = require('hardhat');
const deployment = require('../contract-address.json');

async function main() {
  const chain = (await ethers.provider.getNetwork()).chainId;
  const local = network.name === 'localhost' && chain === 31337n;
  if (!local && (network.name !== 'sepolia' || chain !== 11155111n)) throw Error('Use localhost or Sepolia.');
  const [owner, localRelay] = await ethers.getSigners();
  if (!owner) throw Error('Missing deployment account.');
  const relay = local ? localRelay.address : ethers.getAddress(process.env.RELAYER_ADDRESS);
  if (relay === ethers.ZeroAddress || relay === owner.address) throw Error('Use a separate, dedicated relayer.');
  if (local && (await ethers.provider.getCode(deployment.PublicReports)) !== '0x') {
    throw Error('The local node deploys PublicReports automatically. Restart the disposable node if needed.');
  }
  const contract = await ethers.deployContract('PublicReports', [relay]);
  await contract.waitForDeployment();
  if (await contract.publisher() !== relay) throw Error('Unexpected publisher.');
  const address = await contract.getAddress();
  console.log(local ? 'Local PublicReports ' + address : 'SEPOLIA_MEDICAL_RECORDS_ADDRESS=' + address);
}

main().catch(() => {
  console.error('Deployment failed. Check the RPC, network, funded deployer and distinct public RELAYER_ADDRESS.');
  process.exitCode = 1;
});
