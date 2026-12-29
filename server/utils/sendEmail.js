const nodemailer = require('nodemailer');
const validator = require('validator');

let transporter;
function mailer() {
  const port = Number(process.env.SMTP_PORT || 587);
  transporter ||= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port, secure: port === 465, requireTLS: true,
    auth: { user: process.env.SMTP_EMAIL, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000,
    disableFileAccess: true, disableUrlAccess: true
  });
  return transporter;
}

async function sendEmail({ email, subject, html }) {
  if (!validator.isEmail(email)) return false;
  try {
    const result = await mailer().sendMail({
      from: { name: 'Vaidya', address: process.env.FROM_EMAIL || process.env.SMTP_EMAIL },
      to: { address: email }, subject, html
    });
    return result.accepted.length === 1 && !result.rejected.length;
  } catch {
    console.error('SMTP delivery failed. Check the sender settings.');
    return false;
  }
}

sendEmail.verify = () => mailer().verify();
module.exports = sendEmail;
