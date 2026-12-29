const { ethers } = require('hardhat');
const local = require('../contract-address.json');

async function main() {
  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const address = chainId === 11155111 ? process.env.SEPOLIA_MEDICAL_RECORDS_ADDRESS :
    chainId === 31337 && local.chainId === chainId ? local.MedicalRecords : null;
  if (!address) throw Error('Check the network and SEPOLIA_MEDICAL_RECORDS_ADDRESS.');
  const doctor = ethers.getAddress(process.env.DOCTOR_ADDRESS);
  const records = await ethers.getContractAt('MedicalRecords', ethers.getAddress(address));
  const [deployer] = await ethers.getSigners();
  if (!deployer || await records.admin() !== deployer.address) throw Error('Use the contract administrator account.');
  if (await records.verifyDoctor(doctor)) return console.log('Already enrolled');
  const tx = await records.addDoctor(doctor);
  await tx.wait();
  console.log('Enrolled', doctor);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
