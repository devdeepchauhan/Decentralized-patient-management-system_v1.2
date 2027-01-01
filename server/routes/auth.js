const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const { rateLimit } = require('express-rate-limit');
const validator = require('validator');
const User = require('../models/User');
const Challenge = require('../models/OTPVerification');
const Session = require('../models/Session');
const sendEmail = require('../utils/sendEmail');
const { owner, normalizeEmail } = require('../config');
const { auth, roleCheck, verifiedCheck, issueSession, cookieOptions, digest, ownerVersion, publicUser, roles } = require('../middleware/auth');

const attempt = handler => (req, res, next) => handler(req, res).catch(next);
const limit = { windowMs: 15 * 60000, standardHeaders: true, legacyHeaders: false,
  message: { msg: 'Too many attempts. Please try again in 15 minutes.' } };
const byIP = rateLimit({ ...limit, limit: 50 });
const verifyByIP = rateLimit({ ...limit, limit: 50 });
const byEmail = rateLimit({ ...limit, limit: 10, keyGenerator: req => digest(normalizeEmail(req.body?.email)) });
const invalid = res => res.status(401).json({ msg: 'Incorrect email or password.' });
const invalidCode = res => res.status(400).json({ msg: 'Code invalid or expired. Please retry or sign in again.' });
const findAccount = email => User.findOne({ email }).collation({ locale: 'en', strength: 2 });

async function sendChallenge(res, email, fields) {
  const value = crypto.randomBytes(32).toString('hex');
  const challenge = digest(value);
  const otp = crypto.randomInt(100000, 1000000).toString();
  const maxAge = 10 * 60000;
  await Challenge.replaceOne({ _id: email }, {
    _id: email, challenge, codeDigest: digest(challenge + ':' + otp),
    attempts: 0, expiresAt: new Date(Date.now() + maxAge), ...fields
  }, { upsert: true, runValidators: true });

  const sent = await sendEmail({
    email, subject: 'Your Vaidya sign-in code',
    html: '<p>Your Vaidya verification code is <b>' + otp +
      '</b>. It expires in 10 minutes. Do not share it. If you did not request it, ignore this email.</p>'
  });
  if (!sent) {
    await Challenge.deleteOne({ _id: email, challenge });
    return res.status(503).json({ msg: 'Could not send your verification code. Please try again later.' });
  }
  res.cookie('challenge', value, { ...cookieOptions(), maxAge });
  res.json({ requireOtp: true, email });
}

router.post('/register', byIP, byEmail, attempt(async (req, res) => {
  const { name, password, role = 'PATIENT', walletAddress = '' } = req.body;
  const email = normalizeEmail(req.body.email);
  if (!['PATIENT', 'DOCTOR', 'NURSE'].includes(role)) {
    return res.status(403).json({ msg: 'This role cannot be registered here.' });
  }
  if (!validator.isEmail(email) || typeof name !== 'string' || !name.trim() || name.length > 100 ||
      typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password) > 72 ||
      typeof walletAddress !== 'string' || ((role === 'DOCTOR' || walletAddress) &&
      (!/^0x[0-9a-f]{40}$/i.test(walletAddress) || /^0x0{40}$/i.test(walletAddress)))) {
    return res.status(400).json({ msg: 'Check your account details. Use at least 12 password characters and at most 72 bytes.' });
  }
  if (email === owner().email || await findAccount(email)) {
    return res.status(409).json({ msg: 'This email is unavailable. Try signing in.' });
  }
  // Reserve no user account until the mailbox has been verified.
  await sendChallenge(res, email, {
    registration: { name: name.trim(), role, password: await bcrypt.hash(password, 12), walletAddress }
  });
}));

router.post('/login', byIP, byEmail, attempt(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;
  if (!validator.isEmail(email) || typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
    return invalid(res);
  }
  if (email === owner().email) {
    if (!await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH)) return invalid(res);
    return sendChallenge(res, owner().email, { ownerVersion: ownerVersion() });
  }
  const user = await findAccount(email);
  if (!user || normalizeEmail(user.email) !== email || !roles.includes(user.role) ||
      !await bcrypt.compare(password, user.password)) return invalid(res);
  await sendChallenge(res, email, { userId: user.id });
}));

router.post('/verify-otp', verifyByIP, attempt(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { otp } = req.body;
  if (!req.cookies.challenge || typeof otp !== 'string' || !/^\d{6}$/.test(otp)) return invalidCode(res);
  const challenge = digest(req.cookies.challenge);
  const filter = { _id: email, challenge, attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } };
  const pending = await Challenge.findOneAndDelete({ ...filter, codeDigest: digest(challenge + ':' + otp) });
  if (!pending) {
    await Challenge.updateOne(filter, { $inc: { attempts: 1 } });
    return invalidCode(res);
  }
  res.clearCookie('challenge', cookieOptions());
  let user;
  if (email === owner().email) {
    if (pending.ownerVersion !== ownerVersion()) return invalidCode(res);
    user = owner();
  } else if (pending.registration?.password) {
    if (await findAccount(email)) return invalidCode(res);
    const { name, role, password, walletAddress } = pending.registration;
    if (!['DOCTOR', 'PATIENT', 'NURSE'].includes(role)) return invalidCode(res);
    user = await User.create({ name, email, role, password, walletAddress,
      hashId: role === 'PATIENT' ? crypto.randomBytes(12).toString('hex') : undefined });
  } else {
    user = await User.findById(pending.userId);
    if (!user || !roles.includes(user.role) || normalizeEmail(user.email) !== email) return invalidCode(res);
  }
  await issueSession(req, res, user);
  res.json({ user: publicUser(user) });
}));

router.post('/logout', attempt(async (req, res) => {
  if (req.cookies.session) await Session.deleteOne({ _id: digest(req.cookies.session) });
  if (req.cookies.challenge) await Challenge.deleteOne({ challenge: digest(req.cookies.challenge) });
  res.clearCookie('session', cookieOptions());
  res.clearCookie('challenge', cookieOptions());
  res.json({ success: true });
}));

router.get('/user', auth, (req, res) => res.json(req.user));

// @route   GET api/auth/patients/search/:hashId
// @desc    Get patient info by their unique hash
// @access  Private (Doctor)
router.get('/patients/search/:hashId', auth, verifiedCheck, async (req, res) => {
  try {
    if (req.user.role !== 'DOCTOR') {
      return res.status(403).json({ msg: 'Not authorized' });
    }
    const patient = await User.findOne({ hashId: req.params.hashId, role: 'PATIENT' }).select('name email hashId');
    if (!patient) {
      return res.status(404).json({ msg: 'Patient not found' });
    }
    res.json(patient);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/auth/doctors
// @desc    Get list of all doctors for appointments
// @access  Private
router.get('/doctors', auth, async (req, res) => {
  try {
    const doctors = await User.find({ role: 'DOCTOR', isVerified: true }).select('name _id specialty walletAddress');
    res.json(doctors);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/auth/patients
// @desc    Get list of all patients
// @access  Private
router.get('/patients', auth, roleCheck(['ADMIN', 'STAFF']), async (req, res) => {
  try {
    const patients = await User.find({ role: 'PATIENT' }).select('name _id email hashId walletAddress');
    res.json(patients);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
