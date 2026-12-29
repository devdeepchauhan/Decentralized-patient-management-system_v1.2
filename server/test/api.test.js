const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const OTP = require('../models/OTPVerification');
const Session = require('../models/Session');
const { createApp } = require('../app');
const { validateConfig } = require('../config');
const { digest } = require('../middleware/auth');
const { Wallet, id } = require('ethers');
const { reportMessage } = require('../utils/reportMessage.mjs');
const MockIPFS = require('../models/MockIPFS');

const password = 'Synthetic account password';
const owner = { email: 'owner@example.invalid', password: 'Synthetic owner password' };
const messages = [];
let rejectDelivery = false;
require('nodemailer').createTransport = () => ({
  async sendMail(message) {
    if (rejectDelivery) return { accepted: [], rejected: [message.to.address] };
    messages.push(message);
    return { accepted: [message.to.address], rejected: [] };
  }
});

let db, server, base, patient, doctor, staff, stranger, nurse;
before(async () => {
  db = await MongoMemoryServer.create();
  Object.assign(process.env, {
    NODE_ENV: 'production', APP_ORIGIN: 'https://test.example.invalid',
    MONGO_URI: db.getUri(), AUTH_SECRET: 'isolated-test-key-only-for-testing-123',
    ADMIN_PASSWORD_HASH: await bcrypt.hash(owner.password, 5),
    ADMIN_EMAIL: owner.email, ADMIN_NAME: 'Test Owner',
    SMTP_HOST: 'smtp.example.invalid', SMTP_EMAIL: 'mail@example.invalid', SMTP_PASSWORD: 'fixture',
    SMTP_PORT: '587', FROM_EMAIL: 'mail@example.invalid'
  });
  delete process.env.SEPOLIA_MEDICAL_RECORDS_ADDRESS;
  validateConfig();
  await mongoose.connect(db.getUri());
  server = await new Promise(resolve => {
    const instance = createApp().listen(0, '127.0.0.1', () => resolve(instance));
  });
  base = 'http://127.0.0.1:' + server.address().port + '/api';
  async function fixture(role, name) {
    const email = name + '@example.invalid';
    const user = await User.create({ role, name, email, password: await bcrypt.hash(password, 5),
      hashId: name, isVerified: true });
    const actor = await login({ email, password });
    assert.equal(actor.user.role, role);
    return { ...actor, id: user.id };
  }
  patient = await fixture('PATIENT', 'sample');
  doctor = await fixture('DOCTOR', 'provider');
  nurse = await fixture('NURSE', 'nurse');
  staff = await fixture('STAFF', 'staff');
  stranger = await fixture('PATIENT', 'another');
});

after(async () => {
  server?.close();
  await mongoose.disconnect();
  await db?.stop();
});

async function call(path, status, actor, body, method = body ? 'POST' : 'GET') {
  const response = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', 'x-vaidya-client': 'web', cookie: actor?.cookie || '' },
    body: JSON.stringify(body)
  });
  assert.equal(response.status, status, method + ' ' + path + ' HTTP ' + response.status);
  const cookies = response.headers.getSetCookie();
  const cookie = cookies.find(value => /^(session|challenge)=[0-9a-f]{64};/.test(value));
  if (cookie) {
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    assert.match(cookie, /SameSite=Lax/);
  }
  const result = response.headers.get('content-type')?.includes('application/json') ? await response.json() : {};
  assert.equal(result.token, undefined);
  return { ...result, cookie: cookie?.split(';')[0], ...(Array.isArray(result) ? { rows: result } : {}) };
}

async function begin(details, path = '/auth/login') {
  const count = messages.length;
  const pending = await call(path, 200, null, details);
  assert.equal(messages.length, count + 1);
  const mail = messages.at(-1);
  assert.equal(mail.to.address, details.email.trim().toLowerCase());
  assert.ok(pending.requireOtp);
  assert.ok(pending.cookie.startsWith('challenge='));
  const otp = mail.html.match(/<b>(\d{6})<\/b>/)[1];
  return { ...pending, otp };
}

const verify = (p, status = 200) => call('/auth/verify-otp', status, p, { email: p.email, otp: p.otp });
async function login(details) { return verify(await begin(details)); }

test('registration creates an account only after OTP and a second login requires a new code', async () => {
  const details = { name: 'Test', email: 'new@example.invalid', password };
  await call('/auth/user', 401);
  const pending = await begin(details, '/auth/register');
  assert.equal(await User.exists({ email: details.email }), null);
  assert.equal((await verify(pending)).user.role, 'PATIENT');
  await verify(pending, 400);
  await call('/auth/register', 409, null, details);
  const actor = await login(details);
  assert.equal((await call('/auth/user', 200, actor)).role, 'PATIENT');
  await call('/auth/login', 401, null, { ...details, password: 'bad' });
});

test('only the configured owner gets admin access and the code goes to the canonical mailbox', async () => {
  const legacy = { name: 'Legacy', email: 'old@example.invalid', password: await bcrypt.hash(password, 5), role: 'ADMIN' };
  await User.create(legacy);
  await call('/auth/login', 401, null, { email: legacy.email, password });
  await call('/auth/register', 409, null, { ...owner, name: 'Reserved' });
  const count = messages.length;
  await call('/auth/login', 401, null, { email: owner.email, password: 'incorrect' });
  assert.equal(messages.length, count);
  const p = await begin({ email: ' OWNER@EXAMPLE.INVALID ', password: owner.password });
  await call('/admin/stats', 401, p);
  await verify({ ...p, cookie: undefined }, 400);
  const actor = await verify(p);
  assert.equal(actor.user.role, 'ADMIN');
  assert.equal(actor.user.name, 'Test Owner');
  assert.equal((await call('/auth/user', 200, actor)).email, owner.email);
  await call('/admin/stats', 200, actor);
  await call('/admin/users', 200, actor);
  await call('/admin/verification', 200, actor);
  await verify(p, 400);
  await call('/auth/logout', 200, actor, {});
  await call('/admin/stats', 401, actor);
});

test('owner sessions expire and are invalidated by owner config changes', async () => {
  const actor = await login(owner);
  process.env.ADMIN_EMAIL = 'other@example.invalid';
  try { await call('/admin/stats', 401, actor); }
  finally { process.env.ADMIN_EMAIL = owner.email; }
  await Session.updateOne({ _id: digest(actor.cookie.split('=')[1]) }, { expiresAt: new Date(0) });
  await call('/admin/stats', 401, actor);
});

test('superseded, expired and exhausted codes fail', async () => {
  const old = await begin(owner);
  const expired = await begin(owner);
  await verify(old, 400);
  await OTP.updateOne({ _id: owner.email }, { expiresAt: new Date(0) });
  await verify(expired, 400);
  const p = await begin(owner);
  for (let i = 0; i < 5; i++) await verify({ ...p, otp: '000000' }, 400);
  await verify(p, 400);
});

test('a code can create only one session, including simultaneous submissions', async () => {
  const p = await begin({ email: 'another@example.invalid', password });
  const results = await Promise.all([verify(p), verify(p)].map(promise => promise.then(() => 200, err => err.actual)));
  assert.deepEqual(results.sort(), [200, 400]);
});

test('delivery failure leaves no usable challenge or registered user', async () => {
  rejectDelivery = true;
  try {
    await call('/auth/login', 503, null, owner);
    assert.equal(await OTP.exists({ _id: owner.email }), null);
    const details = { name: 'New', email: 'failed@example.invalid', password };
    await call('/auth/register', 503, null, details);
    assert.equal(await User.exists({ email: details.email }), null);
  } finally { rejectDelivery = false; }
});

test('other roles and changed or deleted users cannot access admin APIs', async () => {
  for (const actor of [patient, staff, nurse, doctor]) await call('/admin/stats', 403, actor);
  await User.updateOne({ _id: stranger.id }, { role: 'ADMIN' });
  await call('/admin/users', 401, stranger);
  await User.updateOne({ _id: stranger.id }, { role: 'PATIENT' });
  const temp = await verify(await begin({ name: 'Temp', email: 'temp@example.invalid', password }, '/auth/register'));
  await User.deleteOne({ _id: temp.user.id });
  await call('/auth/user', 401, temp);
});

test('missing mail config and cross-site writes fail closed', async () => {
  const stored = process.env.SMTP_PASSWORD;
  delete process.env.SMTP_PASSWORD;
  try { assert.throws(validateConfig, /SMTP_PASSWORD/); }
  finally { process.env.SMTP_PASSWORD = stored; }
  const response = await fetch(base + '/auth/logout', { method: 'POST', headers: {
    origin: 'https://other.invalid', 'x-vaidya-client': 'web', cookie: patient.cookie
  } });
  assert.equal(response.status, 403);
});

test('privileged roles are provisioned separately', async () => {
  for (const role of ['ADMIN', 'STAFF']) {
    await call('/auth/register', 403, null, { name: 'Test', email: 'test@example.invalid', role, password });
  }
  await call('/auth/patients', 403, patient);
  await call('/hospitals', 403, patient, {});
});

test('booking uses the signed-in patient and preserves local time as an instant', async () => {
  const date = new Date(Date.now() + 86400000).toISOString();
  const visit = await call('/appointments', 200, patient, { patientId: stranger.id, doctorId: doctor.id, date });
  assert.equal(visit.date, date);
  assert.equal(visit.patientId._id, patient.id);
  assert.ok((await call('/appointments', 200, doctor)).rows.some(row => row._id === visit._id));
  assert.equal((await call('/appointments', 200, stranger)).rows.length, 0);
  await call('/appointments', 400, patient, { doctorId: doctor.id, date: '2000-01-01' });
});

test('staff can schedule for a patient, unverified doctors cannot see visits', async () => {
  const visit = await call('/appointments', 200, staff, {
    doctorId: doctor.id, patientId: patient.id, date: new Date(Date.now() + 172800000).toISOString()
  });
  assert.equal(visit.patientId._id, patient.id);
  await User.findByIdAndUpdate(doctor.id, { isVerified: false });
  try {
    await call('/appointments', 403, doctor);
    await call('/appointments', 400, patient, { doctorId: doctor.id, date: visit.date });
    await call('/ipfs/upload', 403, doctor, {});
  } finally {
    await User.findByIdAndUpdate(doctor.id, { isVerified: true });
  }
});

test('only the author and intended patient can retrieve the sample document', async () => {
  const data = JSON.stringify({ diagnosis: 'Sample visit' });
  await call('/ipfs/upload', 200, doctor, { cid: 'sample-doc', data, patientHashId: 'sample' });
  for (const actor of [patient, doctor]) assert.equal((await call('/ipfs/sample-doc', 200, actor)).data, data);
  await call('/ipfs/sample-doc', 404, stranger);
  await call('/ipfs/sample-doc', 403, staff);
});

test('doctor and nurse registration require professional approval before clinical access', async () => {
  const admin = await login(owner);
  for (const role of ['NURSE', 'DOCTOR']) {
    const details = { name: 'Professional', password, role, email: role.toLowerCase() + 'new@example.invalid' };
    if (role === 'DOCTOR') details.walletAddress = '0x' + 'a'.repeat(40);
    const actor = await verify(await begin(details, '/auth/register'));
    assert.equal(actor.user.isVerified, false);
    await call('/appointments', 403, actor);
    const request = await call('/verification', 200, actor, {
      documents: [{ title: 'License', url: 'https://example.invalid/license' }]
    });
    await call('/admin/verification/' + request._id, 403, actor, { status: 'Verified' }, 'PUT');
    await call('/admin/verification/' + request._id, 200, admin, { status: 'Verified' }, 'PUT');
    assert.equal((await call('/auth/user', 200, actor)).isVerified, true);
    await call('/appointments', 200, actor);
  }
});

test('hosted reports require an approved doctor and a signature bound to this report and patient', async () => {
  const wallet = Wallet.createRandom();
  const wrongWallet = Wallet.createRandom();
  const data = JSON.stringify({ diagnosis: 'Fictional diagnosis', prescription: 'Test notes' });
  const body = { patientHashId: 'sample', cid: 'DOC-' + 'a'.repeat(32), data };
  const msg = reportMessage(id, { ...body, origin: process.env.APP_ORIGIN, doctorId: doctor.id });
  assert.ok(!msg.includes('Fictional diagnosis'));
  body.signature = await wallet.signMessage(msg);
  await User.findByIdAndUpdate(doctor.id, { walletAddress: wallet.address });
  const endpoint = '/ipfs/wallet/reports';
  try {
    assert.equal((await call('/ipfs/wallet/config', 200, patient)).mode, 'signed');
    await call(endpoint, 401);
    await call(endpoint, 403, staff);
    await call(endpoint, 403, patient, body);
    await call(endpoint, 403, doctor, { ...body, signature: await wrongWallet.signMessage(msg) });
    await call(endpoint, 403, doctor, { ...body, patientHashId: 'another' });
    await call(endpoint, 403, doctor, { ...body, data: data + ' ' });
    await call(endpoint, 403, doctor, { ...body, cid: 'DOC-' + 'b'.repeat(32) });
    await User.findByIdAndUpdate(doctor.id, { isVerified: false });
    await call(endpoint, 403, doctor, body);
    await User.findByIdAndUpdate(doctor.id, { isVerified: true });
    await call(endpoint, 201, doctor, body);
    await call(endpoint, 409, doctor, body);
    assert.equal((await call(endpoint, 200, patient)).rows[0].cid, body.cid);
    assert.equal((await call(endpoint + '?patientHashId=sample', 200, stranger)).rows.length, 0);
    assert.equal((await call(endpoint + '?patientHashId=sample', 200, doctor)).rows.length, 1);
    assert.equal((await call(endpoint + '?patientHashId=another', 200, doctor)).rows.length, 0);
    await call('/ipfs/' + body.cid, 404, stranger);
    assert.equal((await call('/ipfs/' + body.cid, 200, patient)).signatureVerified, true);
    await MockIPFS.updateOne({ cid: body.cid }, { data: 'changed' });
    await call('/ipfs/' + body.cid, 409, patient);
    process.env.SEPOLIA_MEDICAL_RECORDS_ADDRESS = 'invalid';
    await call('/ipfs/wallet/config', 503, patient);
    process.env.SEPOLIA_MEDICAL_RECORDS_ADDRESS = wallet.address;
    const config = await call('/ipfs/wallet/config', 200, patient);
    assert.equal(config.chainId, 11155111);
    assert.equal(config.MedicalRecords, wallet.address);
    await call(endpoint, 409, doctor, body);
  } finally {
    delete process.env.SEPOLIA_MEDICAL_RECORDS_ADDRESS;
    await User.findByIdAndUpdate(doctor.id, { $set: { isVerified: true }, $unset: { walletAddress: 1 } });
  }
});

test('each email has a login attempt limit', async () => {
  const details = { email: 'limited@example.invalid', password: 'incorrect' };
  for (let i = 0; i < 10; i++) await call('/auth/login', 401, null, details);
  await call('/auth/login', 429, null, details);
});
