// Outgoing mail for admin MFA codes. Works without config too — when SMTP
// is not set up the caller falls back to printing the code in the terminal.
let nodemailer = null;
try {
  nodemailer = require('nodemailer');
} catch {
  nodemailer = null;
}

let transporter = null;

function configured() {
  return !!(nodemailer && process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

async function sendMfaCode(to, code) {
  if (!to || !configured()) return { sent: false };
  try {
    if (!transporter) {
      transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: Number(process.env.EMAIL_PORT || 587),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
      });
    }
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject: 'Your Abuja Hunt admin sign-in code',
      text: `Your Abuja Hunt admin sign-in code is: ${code}\n\nIt expires in 10 minutes. If you did not try to sign in, change your admin password immediately.`,
      html: `<p>Your Abuja Hunt admin sign-in code is:</p><p style="font-size:32px;font-weight:800;letter-spacing:8px;">${code}</p><p>It expires in 10 minutes. If you did not try to sign in, change your admin password immediately.</p>`,
    });
    return { sent: true };
  } catch (err) {
    console.warn('[mail] send failed:', err.message);
    return { sent: false };
  }
}

module.exports = { sendMfaCode };
