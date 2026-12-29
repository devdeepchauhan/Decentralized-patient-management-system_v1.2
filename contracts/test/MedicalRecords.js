const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MedicalRecords", function () {
  let records, admin, doctor, patient;
  beforeEach(async function () {
    [admin, doctor, patient] = await ethers.getSigners();
    records = await ethers.deployContract("MedicalRecords");
    await records.waitForDeployment();
  });

  it("starts with the deployer as administrator and doctor", async function () {
    expect(await records.admin()).to.equal(admin.address);
    expect(await records.verifyDoctor(admin.address)).to.equal(true);
    expect(await records.verifyDoctor(doctor.address)).to.equal(false);
  });

  it("restricts enrollment to the administrator", async function () {
    await expect(records.connect(doctor).addDoctor(doctor.address)).to.be.revertedWith("Only admin");
    await expect(records.addDoctor(ethers.ZeroAddress)).to.be.revertedWith("Invalid doctor");
    await records.addDoctor(doctor.address);
    await expect(records.connect(doctor).addDoctor(patient.address)).to.be.revertedWith("Only admin");
  });

  it("rejects writes by an unapproved wallet", async function () {
    await expect(records.connect(doctor).addRecord("A", patient.address, "cid"))
      .to.be.revertedWith("Only authorized doctors can perform this action");
  });

  it("indexes an approved doctor's record and prevents replacement", async function () {
    await records.addDoctor(doctor.address);
    await expect(records.connect(doctor).addRecord("A", patient.address, "cid"))
      .to.emit(records, "RecordAdded").withArgs("A", patient.address, doctor.address);
    await expect(records.addRecord("A", patient.address, "new")).to.be.revertedWith("Record with this hash already exists");
    expect(await records.getPatientRecords(patient.address)).to.deep.equal(["A"]);
    expect(await records.getPatientRecords(admin.address)).to.deep.equal([]);
    const result = await records.getRecordByHash("A");
    expect(result[2]).to.equal(doctor.address);
    expect(result[4]).to.equal("cid");
  });

  it("rejects missing identifiers and unknown records", async function () {
    await expect(records.addRecord("", patient.address, "cid")).to.be.revertedWith("Missing reference");
    await expect(records.addRecord("A", patient.address, "")).to.be.revertedWith("Missing reference");
    await expect(records.addRecord("A", ethers.ZeroAddress, "cid")).to.be.revertedWith("Invalid patient");
    await expect(records.getRecordByHash("A")).to.be.revertedWith("Record not found");
  });
});
