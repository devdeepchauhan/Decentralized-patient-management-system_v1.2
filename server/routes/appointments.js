const express = require('express');
const router = express.Router();
const { escape } = require('validator');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');
const { auth, roleCheck, verifiedCheck } = require('../middleware/auth');

// @route   POST api/appointments
// @desc    Create an appointment
// @access  Private (Patient or staff)
router.post('/', [auth, roleCheck(['PATIENT', 'STAFF'])], async (req, res) => {
  try {
    const { doctorId, date, notes } = req.body;
    const patientId = req.user.role === 'STAFF' ? req.body.patientId : req.user.id;
    if (![doctorId, patientId].every(id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)) ||
        typeof date !== 'string' || !(Date.parse(date) > Date.now())) {
      return res.status(400).json({ msg: 'Select a doctor, patient and future appointment time.' });
    }
    const [doctor, patient] = await Promise.all([
      User.exists({ _id: doctorId, role: 'DOCTOR', isVerified: true }),
      User.exists({ _id: patientId, role: 'PATIENT' })
    ]);
    if (!doctor || !patient) return res.status(400).json({ msg: 'Doctor or patient unavailable.' });

    const newAppointment = new Appointment({
      patientId,
      doctorId,
      date,
      notes
    });

    const appointment = await newAppointment.save();
    
    // Populate for immediate return & email
    await appointment.populate('patientId', 'name email hashId');
    await appointment.populate('doctorId', 'name email');

    // Simulate Reminder Email
    await sendEmail({
      email: appointment.patientId.email,
      subject: 'Appointment Confirmation & Reminder',
      html: `<p>Dear ${escape(appointment.patientId.name)},</p><p>Your appointment with Dr. ${escape(appointment.doctorId.name)} is scheduled for <b>${new Date(date).toLocaleString()}</b>.</p>`
    });

    res.json(appointment);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/appointments
// @desc    Get all appointments
// @access  Private
router.get('/', auth, verifiedCheck, async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'DOCTOR') {
      query.doctorId = req.user.id;
    } else if (req.user.role === 'PATIENT') {
      query.patientId = req.user.id;
    } // ADMIN, STAFF, NURSE can see all queries or filter by hospital inside via query params

    const appointments = await Appointment.find(query)
      .populate('patientId', 'name email hashId')
      .populate('doctorId', 'name email')
      .sort({ date: 1 });
      
    res.json(appointments);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/appointments/:id/status
// @desc    Update appointment status
// @access  Private (Doctor, Admin)
router.put('/:id/status', auth, verifiedCheck, async (req, res) => {
  try {
    if (!['DOCTOR', 'ADMIN', 'STAFF', 'NURSE'].includes(req.user.role)) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const { status } = req.body;
    let appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ msg: 'Appointment not found' });

    // Assuming doctor can only update their own appointments
    if (req.user.role === 'DOCTOR' && appointment.doctorId.toString() !== req.user.id) {
       return res.status(403).json({ msg: 'Not authorized for this appointment' });
    }

    appointment.status = status;
    await appointment.save();

    await appointment.populate('patientId', 'name email hashId');
    await appointment.populate('doctorId', 'name email');

    res.json(appointment);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/appointments/:id/vitals
// @desc    Update appointment vitals (appended to notes)
// @access  Private (Nurse, Doctor, Staff, Admin)
router.put('/:id/vitals', auth, verifiedCheck, async (req, res) => {
  try {
    if (!['DOCTOR', 'ADMIN', 'STAFF', 'NURSE'].includes(req.user.role)) {
      return res.status(403).json({ msg: 'Not authorized' });
    }

    const { vitals } = req.body;
    let appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ msg: 'Appointment not found' });

    if (req.user.role === 'DOCTOR' && String(appointment.doctorId) !== req.user.id) {
      return res.status(403).json({ msg: 'Not authorized for this appointment' });
    }
    appointment.notes = (appointment.notes ? appointment.notes + '\n\n' : '') + `[VITALS]: ${vitals}`;
    await appointment.save();

    await appointment.populate('patientId', 'name email hashId');
    await appointment.populate('doctorId', 'name email');

    res.json(appointment);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
