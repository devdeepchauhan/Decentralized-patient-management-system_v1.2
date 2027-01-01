// Run only against Hardhat's in-process test network, without contacting Sepolia.
const hre = require('hardhat');
async function run() {
  if (hre.network.name !== 'hardhat') throw Error('Use an isolated Hardhat network.');
  const [, relay] = await hre.ethers.getSigners();
  const registry = await hre.ethers.deployContract('PublicReports', [relay.address]);
  await registry.waitForDeployment();
  await require('../../server/test/publication')(hre.ethers.provider, registry, relay);
}
run().catch(error => {
  console.error(error.name, error.message.slice(0, 300), error.stack?.match(/publication.js:\d+/)?.[0]);
  process.exitCode = 1;
});
