// Integration test. No real accounts, private settings, public writes or outbound mail.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const assert = require('node:assert/strict');
const path = require('node:path');
const { Wallet, getBytes, id, randomBytes, hexlify } = require('ethers');
const { chromium, webkit } = require('../../client/node_modules/playwright');
const { reportRegistry } = require('../utils/reportChain');
const { reportMessage } = require('../utils/reportMessage.mjs');
const { createApp } = require('../app');
const { issueSession } = require('../middleware/auth');
const User = require('../models/User');
const Reports = require('../models/MockIPFS');

module.exports = async function testPublication(provider, contract, relay) {
  const registry = reportRegistry({
    provider, chainId: 31337, address: await contract.getAddress(), signer: () => relay
  });
  const doctor = Wallet.createRandom();
  const patientWallet = Wallet.createRandom();
  const publicFields = { diagnosis: 'Seasonal allergies', prescription: 'Antihistamine', treatment: 'Observation' };
  const db = await MongoMemoryServer.create();
  let server;
  const browsers = [];
  try {
    await mongoose.connect(db.getUri());
    Object.assign(process.env, { NODE_ENV: 'test', AUTH_SECRET: hexlify(randomBytes(32)), ADMIN_EMAIL: 'owner@example.invalid' });
    server = await new Promise(resolve => {
      const s = createApp({ registry }).listen(0, '127.0.0.1', () => resolve(s));
    });
    const origin = 'http://127.0.0.1:' + server.address().port;
    process.env.APP_ORIGIN = origin;
    async function actor(name, role, walletAddress) {
      const user = await User.create({ name, email: name + '@example.invalid', walletAddress, role,
        password: 'fixture', isVerified: true, hashId: name + '-private' });
      let token;
      await issueSession({ cookies: {} }, { cookie: (_, value) => { token = value; } }, user);
      return { user, token };
    }
    const doc = await actor('TestDoctor', 'DOCTOR', doctor.address);
    const patient = await actor('TestPatient', 'PATIENT', patientWallet.address);
    const stranger = await actor('OtherPatient', 'PATIENT');
    async function api(path, status, actor, body) {
      const r = await fetch(origin + '/api/' + path, { method: body ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json', 'x-vaidya-client': 'web', origin,
          cookie: actor ? 'session=' + actor.token : '' }, body: JSON.stringify(body) });
      assert.equal(r.status, status, 'HTTP ' + r.status + ' on ' + path + ', wanted ' + status);
      if (r.headers.get('content-type')?.includes('application/json')) return r.json();
    }
    async function page(engine, actor) {
      const browser = await engine.launch();
      browsers.push(browser);
      const tab = await browser.newPage({ viewport: { width: 360, height: 790 }, isMobile: true, hasTouch: true });
      tab.setDefaultTimeout(8500);
      if (actor) await tab.context().addCookies([{ name: 'session', value: actor.token,
        domain: '127.0.0.1', path: '/api', httpOnly: true, sameSite: 'Lax' }]);
      return tab;
    }
    const initial = await api('reports', 200);
    assert.equal(initial.total, 0);
    const dpage = await page(chromium, doc);
    await dpage.exposeFunction('fixtureSignature', hex => doctor.signMessage(getBytes(hex)));
    await dpage.addInitScript(address => {
      window.ethereum = { request: async ({ method, params }) => {
        if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [address];
        if (method === 'eth_chainId') return '0x1';
        if (method === 'personal_sign') return window.fixtureSignature(params[0]);
        throw Error('Invalid provider call ' + method);
      }};
    }, doctor.address);
    await dpage.goto(origin + '/dashboard/doctor');
    await dpage.getByText('Connect Wallet', { exact: true }).tap();
    await dpage.getByPlaceholder('Patient Hash ID', { exact: true }).fill(patient.user.hashId);
    await dpage.getByRole('button', { name: 'Search', exact: true }).tap();
    await dpage.getByText('Patient ID verified.').waitFor();
    await dpage.getByPlaceholder('Enter diagnosis details').fill('Seasonal allergies · fictional case');
    await dpage.getByPlaceholder('Enter prescription').fill('Private note for TestPatient · review at next visit');
    await dpage.getByLabel('Propose a public summary').check();
    for (const [field, label] of Object.entries(publicFields)) await dpage.getByLabel('Public ' + field).selectOption({ label });
    const saved = dpage.waitForResponse(r => r.url().endsWith('/wallet/reports') && r.request().method() === 'POST');
    await dpage.getByText('Sign and save report').tap();
    assert.equal((await saved).status(), 201);
    const report = await Reports.findOne().lean();
    const { cid } = report;
    assert.equal((await api('reports', 200)).total, 0);
    assert.ok(!report.publication);
    console.log('Doctor signed privately. No automatic publication.');

    const details = { cid, patientHashId: patient.user.hashId, data: JSON.stringify({
      diagnosis: 'Private', prescription: 'Private', summary: { ...publicFields, name: 'TestPatient' } }) };
    const signature = await doctor.signMessage(reportMessage(id, { ...details, doctorId: doc.user.id, origin }));
    await api('ipfs/wallet/reports', 400, doc, { ...details, signature });
    const request = { cid, summary: publicFields, consent: true, ...registry.target };
    await api('reports/publish', 401, null, request);
    await api('reports/publish', 403, doc, request);
    await api('reports/publish', 404, stranger, request);
    await api('reports/publish', 400, patient, { ...request, consent: false });
    await api('reports/publish', 409, patient, { ...request, summary: { ...publicFields, treatment: 'Referral' } });
    await User.updateOne({ _id: doc.user.id }, { isVerified: false });
    await api('reports/publish', 403, patient, request);
    await User.updateOne({ _id: doc.user.id }, { isVerified: true });
    assert.equal((await api('reports', 200)).total, 0);
    console.log('Rejected identifiers, missing consent, changed summary, unauthorized accounts and revoked author.');

    const ppage = await page(webkit, patient);
    if (process.env.VAIDYA_CAPTURE_DEMO === '1') await ppage.setViewportSize({ width: 520, height: 1040 });
    await ppage.goto(origin + '/dashboard/patient');
    await ppage.getByText('View private reports').tap();
    await ppage.getByText('View signed report').tap();
    const publish = ppage.getByRole('button', { name: 'Publish on Local Hardhat' });
    await publish.waitFor();
    assert.equal(await publish.isDisabled(), true);
    if (process.env.VAIDYA_CAPTURE_DEMO === '1') {
      await ppage.getByRole('dialog').screenshot({ path: path.resolve(__dirname, '../../docs/patient-review.png') });
    }
    await ppage.getByLabel(/I agree to publish/).check();
    const sent = ppage.waitForResponse(r => r.url().endsWith('/reports/publish'));
    await publish.tap();
    const receipt = await sent;
    assert.equal(receipt.status(), 202);
    const { publicId, txHash } = await receipt.json();
    await ppage.getByText('Verified on Local Hardhat').waitFor();
    const seen = await api('reports/' + publicId, 200);
    assert.deepEqual(seen.report, { id: publicId, ...publicFields });
    assert.deepEqual((await api('reports', 200)).reports, [seen.report]);
    assert.equal((await api('reports/publish', 200, patient, request)).publicId, publicId);
    const tx = await provider.getTransaction(txHash);
    assert.equal(tx.from, relay.address);
    assert.equal(tx.data, contract.interface.encodeFunctionData('publish', [publicId, 0, 1, 0]));
    assert.equal((await contract.latest(0, 10))[0], 1n);
    const disclosure = JSON.stringify(seen).toLowerCase();
    for (const secret of [cid, doc.user.id, patient.user.id, patient.user.hashId, doctor.address,
      patientWallet.address, report.proof.signature, 'private', 'TestPatient', 'TestDoctor']) {
      assert.ok(!disclosure.includes(secret.toLowerCase()));
    }
    console.log('Patient approved. Matched transaction sender, calldata, one immutable entry and public response.');
    const visitor = await page(chromium);
    if (process.env.VAIDYA_CAPTURE_DEMO === '1') await visitor.setViewportSize({ width: 1000, height: 790 });
    await visitor.goto(origin + '/reports');
    await visitor.getByText('Seasonal allergies').waitFor();
    if (process.env.VAIDYA_CAPTURE_DEMO === '1') {
      await visitor.screenshot({ path: path.resolve(__dirname, '../../docs/public-explorer.png'), fullPage: true });
      await visitor.setViewportSize({ width: 360, height: 790 });
    }
    await visitor.getByRole('link', { name: 'Open', exact: true }).tap();
    await visitor.getByText(publicId, { exact: true }).waitFor();
    assert.ok(await visitor.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    console.log('Signed-out visitor opened public summary in production UI.');
  } finally {
    await Promise.all(browsers.map(browser => browser.close()));
    server?.close();
    await mongoose.disconnect();
    await db.stop();
  }
};
