const express = require('express');
const router = express.Router();
const Hospital = require('../models/Hospital');
const { auth, roleCheck } = require('../middleware/auth');
const User = require('../models/User');

// @route   GET api/hospitals
// @desc    Get all hospitals
// @access  Public
router.get('/', async (req, res) => {
  try {
    const hospitals = await Hospital.find();
    res.json(hospitals);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/hospitals/nearby
// @desc    Get nearby hospitals
// @access  Public
router.get('/nearby', async (req, res) => {
  try {
    const { lng, lat, distance = 50000 } = req.query; // distance in meters

    if (!lng || !lat) {
      return res.status(400).json({ msg: 'Please provide lng and lat' });
    }

    const hospitals = await Hospital.find({
      location: {
        $near: {
          $maxDistance: parseInt(distance),
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          }
        }
      }
    });

    res.json(hospitals);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/hospitals/:id/doctors
// @desc    Get doctors for a hospital
// @access  Public
router.get('/:id/doctors', async (req, res) => {
  try {
    const doctors = await User.find({ role: 'DOCTOR', isVerified: true, hospitalId: req.params.id }).select('name specialty experience');
    res.json(doctors);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/hospitals
// @desc    Add a hospital
// @access  Private (Admin)
router.post('/', auth, roleCheck(['ADMIN']), async (req, res) => {
  try {
    const { name, address, city, lng, lat } = req.body;
    let location = undefined;
    if (lng && lat) {
        location = { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] };
    }
    const newHospital = new Hospital({ name, address, city, location });
    const hospital = await newHospital.save();
    res.json(hospital);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
