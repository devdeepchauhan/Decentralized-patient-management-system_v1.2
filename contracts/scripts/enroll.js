const { ethers } = require('hardhat');
const deployment = require('../contract-address.json');

async function main() {
  const network = await ethers.provider.getNetwork();
  if (Number(network.chainId) !== deployment.chainId) throw Error('Check deployment network');
  const doctor = ethers.getAddress(process.env.DOCTOR_ADDRESS);
  const records = await ethers.getContractAt('MedicalRecords', deployment.MedicalRecords);
  if (await records.verifyDoctor(doctor)) return console.log('Already enrolled');
  const tx = await records.addDoctor(doctor);
  await tx.wait();
  console.log('Enrolled', doctor);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
