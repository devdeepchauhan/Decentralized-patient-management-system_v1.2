const config = require('./hardhat.config');
const { subtask } = require('hardhat/config');
const { TASK_NODE_SERVER_CREATED, TASK_NODE_SERVER_READY } = require('hardhat/builtin-tasks/task-names');
const deployment = require('./contract-address.json');

// This config is used only for the dedicated, disposable development chain.
subtask(TASK_NODE_SERVER_CREATED).setAction(async ({ hostname, provider }, hre) => {
  if (hostname !== '127.0.0.1' || hre.network.name !== 'hardhat' || deployment.chainId !== 31337) {
    throw Error('Local startup requires loopback and a client configured for Hardhat (31337).');
  }
  const [, relayer] = await hre.ethers.getSigners();
  const contract = await hre.ethers.deployContract('PublicReports', [relayer.address]);
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  const code = await provider.request({ method: 'eth_getCode', params: [address, 'latest'] });
  if (code === '0x' || address.toLowerCase() !== deployment.PublicReports.toLowerCase()) {
    throw Error('The fresh local deployment does not match contract-address.json. Check your client configuration.');
  }
  console.log('PublicReports deployed locally at', address);
});

// Avoid printing development private keys to the terminal.
subtask(TASK_NODE_SERVER_READY).setAction(async ({ address, port }) => {
  console.log(`Local Hardhat RPC http://${address}:${port} · Chain ID 31337 · Test ETH only`);
  console.log('Keep this terminal open. Restarting resets public summaries.');
});

module.exports = config;
