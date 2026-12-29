const updateSettings = require('./private-settings');
const sendEmail = require('../utils/sendEmail');
const validator = require('validator');

updateSettings(async (config, ask) => {
  const email = (await ask('Gmail sender address, or press Enter to use the owner address')).trim() || config.ADMIN_EMAIL;
  if (!email || !validator.isEmail(email)) throw Error('A valid Gmail sender is required.');
  const password = (await ask('Google app password for the sender')).replaceAll(' ', '');
  if (!/^[a-zA-Z0-9]{16}$/.test(password)) throw Error('Expected a 16-character Google app password.');
  const settings = {
    SMTP_HOST: 'smtp.gmail.com', SMTP_PORT: '587',
    SMTP_EMAIL: email, SMTP_PASSWORD: password, FROM_EMAIL: email
  };
  Object.assign(process.env, settings);
  await sendEmail.verify().catch(() => {
    throw Error('Gmail authentication failed. Check the app password and outbound port 587. No changes saved.');
  });
  return settings;
}).catch(error => { console.error(error.message); process.exitCode = 1; });
