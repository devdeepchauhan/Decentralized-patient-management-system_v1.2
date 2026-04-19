const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // In a real app, use real SMTP credentials. For now, use a simulated or Ethereal test account
  // Or just mock it if real credentials are not present in .env
  
  // NOTE: For local testing without valid SMTP credentials, 
  // we will just log the email content to console so the user can 'verify' it.
  
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: process.env.SMTP_PORT || 587,
    auth: {
      user: process.env.SMTP_EMAIL || 'test@ethereal.email',
      pass: process.env.SMTP_PASSWORD || 'password123',
    },
  });

  const message = {
    from: `${process.env.FROM_NAME || 'DPMS'} <${process.env.FROM_EMAIL || 'noreply@dpms.com'}>`,
    to: options.email,
    subject: options.subject,
    html: options.html
  };

  try {
    if (process.env.NODE_ENV !== 'production' && !process.env.SMTP_EMAIL) {
      console.log('--- SIMULATED EMAIL ---');
      console.log('To:', options.email);
      console.log('Subject:', options.subject);
      console.log('Content:', options.html);
      console.log('-----------------------');
      return true;
    } else {
      await transporter.sendMail(message);
      return true;
    }
  } catch (error) {
    console.error('Email send failed', error);
    return false;
  }
};

module.exports = sendEmail;
