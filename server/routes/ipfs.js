const express = require('express');
const router = express.Router();
const { id, getAddress, verifyMessage, ZeroAddress } = require('ethers');
const { reportMessage } = require('../utils/reportMessage.mjs');
const MockIPFS = require('../models/MockIPFS');
const User = require('../models/User');
const { auth, verifiedCheck, roleCheck } = require('../middleware/auth');

const readers = [auth, verifiedCheck, roleCheck(['PATIENT', 'DOCTOR'])];

// Deliberately publish only the contract's public address, never an RPC key.
router.get('/wallet/config', readers, (_req, res) => {
  const address = process.env.SEPOLIA_MEDICAL_RECORDS_ADDRESS?.trim();
  if (!address) return res.json({ mode: 'signed' });
  try {
    const MedicalRecords = getAddress(address);
    if (MedicalRecords !== ZeroAddress) return res.json({ mode: 'chain', chainId: 11155111, MedicalRecords });
  } catch { /* Invalid configuration must not silently enable off-chain writes. */ }
  return res.status(503).json({ msg: 'Check the configured Sepolia contract address.' });
});

function validProof({ data, doctor, cid, proof }) {
  try {
    const message = reportMessage(id, {
      origin: proof.origin, doctorId: String(doctor), patientHashId: proof.patientHashId, cid, data
    });
    const signer = verifyMessage(message, proof.signature);
    return signer !== ZeroAddress && signer.toLowerCase() === proof.doctorWallet.toLowerCase();
  } catch {
    return false;
  }
}

router.post('/wallet/reports', auth, verifiedCheck, roleCheck(['DOCTOR']), async (req, res, next) => {
  try {
    if (process.env.SEPOLIA_MEDICAL_RECORDS_ADDRESS?.trim()) {
      return res.status(409).json({ msg: 'Sepolia is enabled. Reconnect your wallet.' });
    }
    const { cid, data, patientHashId, signature } = req.body || {};
    const origin = process.env.APP_ORIGIN || req.get('origin');
    if (!origin || typeof cid !== 'string' || !/^DOC-[a-f0-9]{32}$/.test(cid) ||
        typeof patientHashId !== 'string' || !patientHashId || typeof data !== 'string' ||
        typeof signature !== 'string' || !/^0x[0-9a-fA-F]{130}$/.test(signature)) {
      return res.status(400).json({ msg: 'Incomplete signed report.' });
    }
    let report;
    try { report = JSON.parse(data); } catch { /* Validate below. */ }
    if (typeof report?.diagnosis !== 'string' || !report.diagnosis.trim() ||
        typeof report.prescription !== 'string' || !report.prescription.trim()) {
      return res.status(400).json({ msg: 'Enter a diagnosis and prescription.' });
    }
    const proof = { signature, origin, patientHashId, doctorWallet: req.user.walletAddress };
    const record = { cid, data, doctor: req.user.id, proof };
    if (!validProof(record)) return res.status(403).json({ msg: 'Sign with your registered doctor wallet.' });
    const patient = await User.findOne({ role: 'PATIENT', hashId: patientHashId }).select('_id');
    if (!patient) return res.status(404).json({ msg: 'Patient not found.' });
    await MockIPFS.create({ ...record, patient: patient._id });
    res.status(201).json({ cid });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ msg: 'This document has already been saved.' });
    next(err);
  }
});

// The cookie identity determines access. A wallet address is never a read credential.
router.get('/wallet/reports', readers, async (req, res, next) => {
  try {
    const query = { 'proof.signature': { $exists: true } };
    if (req.user.role === 'PATIENT') {
      query.patient = req.user.id;
    } else {
      const { patientHashId } = req.query;
      if (typeof patientHashId !== 'string' || !patientHashId) return res.sendStatus(400);
      const patient = await User.findOne({ role: 'PATIENT', hashId: patientHashId }).select('_id');
      if (!patient) return res.sendStatus(404);
      query.doctor = req.user.id;
      query.patient = patient._id;
    }
    const rows = await MockIPFS.find(query).select('cid proof.doctorWallet createdAt').sort({ createdAt: -1 }).lean();
    res.json(rows.map(row => ({ cid: row.cid, doctorWallet: row.proof.doctorWallet, createdAt: row.createdAt })));
  } catch (err) { next(err); }
});

// @route   POST api/ipfs/upload
// @desc    Mock upload data to IPFS (stores in DB instead)
// @access  Private (Doctor)
router.post('/upload', auth, verifiedCheck, async (req, res) => {
  try {
    if (req.user.role !== 'DOCTOR') {
      return res.status(403).json({ msg: 'Not authorized to upload records' });
    }
    
    const { cid, data, patientHashId } = req.body;
    
    if(typeof cid !== 'string' || !cid || typeof data !== 'string' || !data || typeof patientHashId !== 'string' || !patientHashId) {
        return res.status(400).json({ msg: 'Missing IPFS CID or Data' });
    }

    const patient = await User.findOne({ role: 'PATIENT', hashId: patientHashId });
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });
    const mockRecord = new MockIPFS({ cid, data, doctor: req.user.id, patient: patient._id });
    await mockRecord.save();

    res.json({ success: true, cid });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/ipfs/:cid
// @desc    Mock fetch data from IPFS 
// @access  Private 
router.get('/:cid', readers, async (req, res) => {
  try {
    const record = await MockIPFS.findOne({
      cid: req.params.cid,
      [req.user.role === 'PATIENT' ? 'patient' : 'doctor']: req.user.id
    });
    
    if (!record) {
      return res.status(404).json({ msg: 'IPFS Document not found on the mock provider' });
    }

    if (record.proof && !validProof(record)) {
      return res.status(409).json({ msg: 'Report signature verification failed.' });
    }
    res.json({ data: record.data, signatureVerified: !!record.proof });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
