const express = require('express');
const router = express.Router();
const MockIPFS = require('../models/MockIPFS');
const User = require('../models/User');
const { auth, verifiedCheck, roleCheck } = require('../middleware/auth');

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
router.get('/:cid', auth, verifiedCheck, roleCheck(['PATIENT', 'DOCTOR']), async (req, res) => {
  try {
    const record = await MockIPFS.findOne({
      cid: req.params.cid,
      $or: [{ patient: req.user.id }, { doctor: req.user.id }]
    });
    
    if (!record) {
      return res.status(404).json({ msg: 'IPFS Document not found on the mock provider' });
    }

    res.json({ data: record.data });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
