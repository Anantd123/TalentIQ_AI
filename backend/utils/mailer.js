// backend/utils/mailer.js
const nodemailer = require("nodemailer");

let _transporter = null;

function createTransporter() {
  const host = process.env.EMAIL_HOST;
  const port = Number(process.env.EMAIL_PORT || 465);
  const secure = String(process.env.EMAIL_SECURE || "true").toLowerCase() === "true";
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!host || !user || !pass) {
    console.warn("Mailer not fully configured. Check EMAIL_HOST/EMAIL_USER/EMAIL_PASS in .env");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

function getTransporter() {
  if (_transporter) return _transporter;
  _transporter = createTransporter();

  // verify transporter once and log issues
  _transporter.verify().then(() => {
    console.log("✅ Mailer verify OK");
  }).catch((err) => {
    console.warn("⚠️ Mailer verify failed:", err && err.message ? err.message : err);
  });

  return _transporter;
}

module.exports = { getTransporter };
