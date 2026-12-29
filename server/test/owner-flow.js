// Run against the bundled web app and a disposable database. No external mail.
const { chromium, webkit } = require('../../client/node_modules/playwright');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const assert = require('node:assert/strict');
const { createApp } = require('../app');

async function credentials() {
  if (!process.argv.includes('--local-owner')) {
    const password = 'Synthetic owner password';
    process.env.ADMIN_EMAIL = 'owner@example.invalid';
    process.env.ADMIN_NAME = 'Test Owner';
    process.env.ADMIN_PASSWORD_HASH = await bcrypt.hash(password, 5);
    return password;
  }

  const config = require('dotenv').parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', '.env')));
  for (const key of ['ADMIN_EMAIL', 'ADMIN_NAME', 'ADMIN_PASSWORD_HASH']) process.env[key] = config[key];
  const input = process.stdin;
  if (!input.isTTY) throw Error('Use a terminal for hidden input.');
  const terminal = require('node:readline/promises').createInterface({
    input, terminal: true, output: new (require('node:stream').Writable)({ write(_c, _e, done) { done(); } })
  });
  try {
    console.log('Enter local owner password (hidden)');
    return await terminal.question('');
  } finally {
    terminal.close();
    input.pause();
    input.unref?.();
  }
}

async function run() {
  const password = await credentials();
  process.env.AUTH_SECRET = require('node:crypto').randomBytes(48).toString('hex');
  process.env.NODE_ENV = 'test';
  delete process.env.APP_ORIGIN;
  let message;
  require('nodemailer').createTransport = () => ({
    async sendMail(mail) {
      message = mail;
      return { accepted: [mail.to.address], rejected: [] };
    }
  });
  const db = await MongoMemoryServer.create();
  let server;
  try {
    await mongoose.connect(db.getUri());
    server = await new Promise(resolve => {
      const instance = createApp().listen(0, '127.0.0.1', () => resolve(instance));
    });
    const base = 'http://127.0.0.1:' + server.address().port;
    assert.equal((await fetch(base + '/healthz')).status, 200);
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch();
      try {
        const page = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
        page.setDefaultTimeout(8000);
        await page.goto(base + '/dashboard/admin');
        await page.waitForURL('**/login');
        await page.getByPlaceholder('Email address').fill(process.env.ADMIN_EMAIL);
        await page.getByPlaceholder('Password').fill(password);
        await page.locator('button[type=submit]').tap();
        await page.getByLabel('Verification code').waitFor();
        assert.ok(message.to.address === process.env.ADMIN_EMAIL);
        await page.getByLabel('Verification code').fill(message.html.match(/<b>(\d{6})<\/b>/)[1]);
        message = undefined;
        await page.getByText('Verify & Continue').tap();
        await page.getByRole('heading', { name: 'Admin Portal' }).waitFor();
        await page.reload();
        await page.getByText('Signed in as ' + process.env.ADMIN_NAME, { exact: false }).waitFor();
        assert.equal(await page.evaluate(() => localStorage.getItem('token')), null);
        await page.getByRole('button', { name: 'Log out' }).tap();
        await page.waitForURL('**/login');
        await page.goto(base + '/dashboard/admin');
        await page.waitForURL('**/login');
        console.log(engine.name() + ' owner sign-in, recipient, refresh, logout and protected route passed');
      } finally {
        await browser.close();
      }
    }
  } finally {
    server?.close();
    await mongoose.disconnect();
    await db.stop();
  }
}

run().catch(error => { console.error('Owner integration check failed:', error.name, error.stack?.match(/owner-flow.js:\d+/)?.[0]); process.exitCode = 1; });
