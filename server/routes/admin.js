const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Hospital = require('../models/Hospital');
const VerificationRequest = require('../models/VerificationRequest');
const { auth, roleCheck } = require('../middleware/auth');

// @route   GET api/admin/stats
// @desc    Get basic platform stats
// @access  Private (Admin)
router.get('/stats', [auth, roleCheck(['ADMIN'])], async (req, res) => {
  try {
    const doctorsCount = await User.countDocuments({ role: 'DOCTOR' });
    const nursesCount = await User.countDocuments({ role: 'NURSE' });
    const patientsCount = await User.countDocuments({ role: 'PATIENT' });
    const hospitalsCount = await Hospital.countDocuments();
    const pendingVerifications = await VerificationRequest.countDocuments({ status: 'Pending' });

    res.json({ doctorsCount, nursesCount, patientsCount, hospitalsCount, pendingVerifications });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/admin/verification
// @desc    Get all verification requests
// @access  Private (Admin)
router.get('/verification', [auth, roleCheck(['ADMIN'])], async (req, res) => {
  try {
    const requests = await VerificationRequest.find().populate('userId', 'name email role').sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/admin/verification/:id
// @desc    Approve/Reject verification
// @access  Private (Admin)
router.put('/verification/:id', [auth, roleCheck(['ADMIN'])], async (req, res) => {
  try {
    const { status } = req.body; // 'Verified' or 'Rejected'
    let request = await VerificationRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ msg: 'Request not found' });

    request.status = status;
    await request.save();

    if (status === 'Verified') {
      await User.findByIdAndUpdate(request.userId, { $set: { isVerified: true } });
    }

    res.json(request);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/admin/users
// @desc    Get all users
// @access  Private (Admin)
router.get('/users', [auth, roleCheck(['ADMIN'])], async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/admin/users/:id
// @desc    Delete user
// @access  Private (Admin)
router.delete('/users/:id', [auth, roleCheck(['ADMIN'])], async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ msg: 'User deleted' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
