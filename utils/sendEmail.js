
const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  return transporter;
};

const sendEmail = async ({ to, subject, html }) => {
  try {
    const emailTransporter = getTransporter();

    if (!emailTransporter) {
      console.log(
        `[Email skipped - no credentials configured] To: ${to} | Subject: ${subject}`
      );
      return;
    }

    await emailTransporter.sendMail({
      from: `"SDMS - Smart Donation System" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });

    console.log(`Email sent to ${to}`);
  } catch (error) {
    console.error('Email sending failed:', error.message);
  }
};

module.exports = sendEmail;
