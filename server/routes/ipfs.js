const express = require('express');
const router = express.Router();
const validProof = require('../utils/validProof');
const { catalog, encodeSummary } = require('../utils/reportChain');
const MockIPFS = require('../models/MockIPFS');
const User = require('../models/User');
const { auth, verifiedCheck, roleCheck } = require('../middleware/auth');

const readers = [auth, verifiedCheck, roleCheck(['PATIENT', 'DOCTOR'])];

router.get('/wallet/config', readers, (req, res) => {
  const target = req.app.locals.registry?.target;
  res.json({ mode: 'signed', target, catalog: target ? catalog : undefined });
});

router.post('/wallet/reports', auth, verifiedCheck, roleCheck(['DOCTOR']), async (req, res, next) => {
  try {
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
    if (report.summary !== undefined && (!req.app.locals.registry || !encodeSummary(report.summary))) {
      return res.status(400).json({ msg: 'Use the three listed summary categories only.' });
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

// Retired the old unsigned write path. Keep previously stored documents readable.
router.post('/upload', auth, verifiedCheck, (_req, res) => res.sendStatus(410));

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
    const registry = req.app.locals.registry;
    const publication = record.publication;
    let onChain = false;
    if (publication && registry && publication.chainId === registry.target.chainId &&
        publication.contract === registry.target.contract) {
      try {
        const row = await registry.read(publication.publicId);
        const draft = JSON.parse(record.data).summary;
        onChain = !!row && !!encodeSummary(draft) && Object.keys(draft).every(key => row[key] === draft[key]);
        if (onChain && !publication.confirmed) {
          await MockIPFS.updateOne({ _id: record._id, 'publication.publicId': publication.publicId },
            { $set: { 'publication.confirmed': true } });
          publication.confirmed = true;
        }
      } catch { /* Private reports remain readable during an RPC outage. */ }
    }
    res.json({ data: record.data, signatureVerified: !!record.proof, target: registry?.target, publication, onChain });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
