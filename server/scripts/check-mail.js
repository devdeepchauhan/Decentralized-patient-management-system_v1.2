require('dotenv').config();
const { validateConfig, owner } = require('../config');
const sendEmail = require('../utils/sendEmail');

async function check() {
  validateConfig();
  await sendEmail.verify();
  console.log('SMTP connection and authentication succeeded.');
  if (process.argv.includes('--send')) {
    const sent = await sendEmail({
      email: owner().email, subject: 'Vaidya email delivery check',
      html: '<p>Vaidya can send messages to the configured owner address. This is a delivery test, not a sign-in code.</p>'
    });
    if (!sent) throw Error('Send failed');
    console.log('SMTP accepted the test. Check the owner inbox and spam folder.');
  }
}

check().catch(() => {
  console.error('Mail check failed. Check server settings, sender credentials and TLS connectivity.');
  process.exitCode = 1;
});
