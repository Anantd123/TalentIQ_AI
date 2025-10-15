// backend/controllers/emailController.js
const nodemailer = require("nodemailer");
const Interview = require("../models/Interview");

// Read env vars
const {
  EMAIL_HOST,
  EMAIL_PORT,
  EMAIL_SECURE,
  EMAIL_USER,
  EMAIL_PASS,
  EMAIL_FROM,
} = process.env;

// build transporter
const transporter = nodemailer.createTransport({
  host: EMAIL_HOST || "smtp.gmail.com",
  port: Number(EMAIL_PORT) || 465,
  secure: (EMAIL_SECURE === "true" || EMAIL_SECURE === true),
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

// verify transporter
transporter.verify((err, success) => {
  if (err) console.warn("Mailer verify failed:", err && err.message);
  else console.log("Mailer verify OK");
});

/**
 * POST /api/email/send
 * body: { recipients: [email1,email2], subject, body, htmlBody, interview? }
 * interview: optional object to persist: { candidateName, candidateEmail, jobId?, jobTitle?, appliedRole?, interviewDate, meetLink, notes? }
 */
exports.sendEmail = async (req, res) => {
  try {
    const { recipients, subject, body, htmlBody, interview } = req.body;
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ success: false, message: "recipients required" });
    }
    const to = recipients.join(",");

    const mailOptions = {
      from: EMAIL_FROM || EMAIL_USER,
      to,
      subject: subject || "Message from TalentIQ",
      text: body || "",
      html: htmlBody || undefined,
    };

    // send
    const info = await transporter.sendMail(mailOptions);

    // optionally persist interview (if interview object provided)
    let interviewSaved = null;
    if (interview && interview.candidateEmail && interview.interviewDate) {
      try {
        interviewSaved = await Interview.create({
          candidateName: interview.candidateName || "",
          candidateEmail: interview.candidateEmail,
          jobId: interview.jobId || null,
          jobTitle: interview.jobTitle || "",
          appliedRole: interview.appliedRole || interview.jobTitle || "",
          interviewDate: new Date(interview.interviewDate),
          meetLink: interview.meetLink || "",
          notes: interview.notes || "",
        });
      } catch (e) {
        console.warn("Failed to persist interview after sending email:", e && e.message);
      }
    }

    return res.json({ success: true, info, interviewSaved });
  } catch (err) {
    console.error("sendEmail error:", err);
    return res.status(500).json({ success: false, message: "Failed to send email" });
  }
};
