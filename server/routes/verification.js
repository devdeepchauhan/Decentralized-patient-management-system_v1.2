const express = require('express');
const router = express.Router();
const VerificationRequest = require('../models/VerificationRequest');
const User = require('../models/User');
const { auth, roleCheck } = require('../middleware/auth');

// @route   POST api/verification
// @desc    Submit documents for verification
// @access  Private (Doctor, Nurse)
router.post('/', [auth, roleCheck(['DOCTOR', 'NURSE'])], async (req, res) => {
  try {
    const { documents } = req.body;
    if (!Array.isArray(documents) || !documents.length || documents.length > 10 ||
        documents.some(doc => typeof doc?.title !== 'string' || !doc.title.trim() ||
          typeof doc.url !== 'string' || !/^https:\/\//i.test(doc.url) || !URL.canParse(doc.url))) {
      return res.status(400).json({ msg: 'Provide a title and HTTPS link for each document.' });
    }
    
    // Check if pending request exists
    let existingRequest = await VerificationRequest.findOne({ userId: req.user.id, status: 'Pending' });
    if (existingRequest) {
      return res.status(400).json({ msg: 'You already have a pending verification request.' });
    }

    const newRequest = new VerificationRequest({
      userId: req.user.id,
      role: req.user.role,
      documents
    });

    const request = await newRequest.save();
    res.json(request);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/verification/me
// @desc    Get my request status
// @access  Private (Doctor, Nurse)
router.get('/me', [auth, roleCheck(['DOCTOR', 'NURSE'])], async (req, res) => {
  try {
    const request = await VerificationRequest.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(request);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
