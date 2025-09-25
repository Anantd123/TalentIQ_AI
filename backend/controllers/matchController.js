// backend/controllers/matchController.js
const Resume = require("../models/Resume");
const matchResumesToJob = require("../services/matchService");

exports.runShortlisting = async (req, res) => {
  try {
    // get all resumes from DB
    const resumes = await Resume.find().populate("candidate", "name email");

    // for now, required skills are hardcoded
    // later, you can fetch from Job collection
    const requiredSkills = ["JavaScript", "React", "Node.js"];

    // run match service
    const shortlisted = await matchResumesToJob(resumes, requiredSkills);

    res.json({ success: true, shortlisted });
  } catch (err) {
    console.error("❌ Shortlisting error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
