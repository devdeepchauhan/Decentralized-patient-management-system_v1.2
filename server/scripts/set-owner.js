const { randomBytes } = require('node:crypto');
const validator = require('validator');
const bcrypt = require('bcryptjs');
const updateSettings = require('./private-settings');

const renderOwner = process.argv.includes('--render');
if (process.argv.slice(2).some(arg => arg !== '--render')) {
  console.error('Use set-owner.js with --render for hosting or without arguments for local setup.');
  process.exit(1);
}
if (renderOwner) console.log('Preparing a separate Render login. Use a new password and keep the generated file private.');

updateSettings(async (config, ask) => {
  const email = config.ADMIN_EMAIL || (await ask('Owner email')).trim().toLowerCase();
  const name = config.ADMIN_NAME || (await ask('Owner name')).trim();
  if (!validator.isEmail(email) || !/^[\p{L} .'-]{1,80}$/u.test(name)) throw Error('Check name and email.');
  const password = await ask('New website password');
  if (password.length < 12 || Buffer.byteLength(password) > 72) throw Error('Use 12 or more characters, up to 72 bytes.');
  if (password !== await ask('Repeat password')) throw Error('Passwords differ.');
  return {
    ADMIN_EMAIL: email, ADMIN_NAME: name, ADMIN_PASSWORD_HASH: await bcrypt.hash(password, 12),
    AUTH_SECRET: config.AUTH_SECRET || randomBytes(48).toString('hex')
  };
}, { renderOwner }).catch(error => { console.error(error.message); process.exitCode = 1; });
