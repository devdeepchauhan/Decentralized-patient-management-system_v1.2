const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const chainId = Number((await hre.ethers.provider.getNetwork()).chainId);
  if (![31337, 11155111].includes(chainId)) throw Error('Use Hardhat or Sepolia.');
  const Contract = await hre.ethers.getContractFactory("MedicalRecords");
  console.log("Deploying MedicalRecords...");
  const contract = await Contract.deploy();

  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log("MedicalRecords deployed to:", address);

  // A hosted deployment must never replace the laptop's Hardhat address.
  if (chainId === 11155111) {
    console.log('SEPOLIA_MEDICAL_RECORDS_ADDRESS=' + address);
    return;
  }
  const addressPath = path.join(__dirname, "..", "contract-address.json");
  fs.writeFileSync(addressPath, JSON.stringify({ MedicalRecords: address, chainId }, null, 2));
  console.log(`Saved contract address to ${addressPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
