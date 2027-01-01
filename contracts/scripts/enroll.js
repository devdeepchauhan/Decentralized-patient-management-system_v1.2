const { ethers } = require('hardhat');
// Legacy deployments only. PublicReports has no doctor enrollment transaction.

async function main() {
  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const address = process.env.LEGACY_MEDICAL_RECORDS_ADDRESS;
  if (!address || ![31337, 11155111].includes(chainId)) {
    throw Error('PublicReports uses approval in Vaidya. Only old contracts support wallet enrollment.');
  }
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
