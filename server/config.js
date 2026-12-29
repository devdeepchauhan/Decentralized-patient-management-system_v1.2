const validator = require('validator');

function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function owner() {
  return {
    id: 'owner', role: 'ADMIN', isVerified: true,
    email: normalizeEmail(process.env.ADMIN_EMAIL),
    name: process.env.ADMIN_NAME?.trim()
  };
}

function validateConfig({ local = false } = {}) {
  const env = process.env;
  if (local && env.NODE_ENV === 'production') throw Error('Local MongoDB is disabled in production.');
  const missing = [...(local ? [] : ['MONGO_URI']), 'AUTH_SECRET', 'ADMIN_EMAIL', 'ADMIN_NAME',
    'ADMIN_PASSWORD_HASH', 'SMTP_HOST', 'SMTP_EMAIL', 'SMTP_PASSWORD'].filter(key => !env[key]?.trim());
  if (missing.length) throw Error('Missing server settings: ' + missing.join(', '));
  if (!validator.isEmail(owner().email) || !validator.isEmail(env.FROM_EMAIL || env.SMTP_EMAIL) ||
      !/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(env.ADMIN_PASSWORD_HASH) ||
      env.AUTH_SECRET.length < 32 || !validator.isPort(env.SMTP_PORT || '587')) {
    throw Error('Check owner, SMTP and authentication settings.');
  }
  if (env.NODE_ENV === 'production') {
    if (!env.APP_ORIGIN || !env.APP_ORIGIN.startsWith('https://') || new URL(env.APP_ORIGIN).origin !== env.APP_ORIGIN) {
      throw Error('Set APP_ORIGIN to the HTTPS origin without a trailing slash.');
    }
  }
}

module.exports = { normalizeEmail, owner, validateConfig };
