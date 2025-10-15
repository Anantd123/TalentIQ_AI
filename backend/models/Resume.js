// backend/models/Resume.js
const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema({
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  candidateName: { type: String },
  email: { type: String }, // <--- added: parsed candidate email (if available)
  filePath: { type: String, required: true },
  text: String,
  skills: [String],
  projects: [String],
  experienceYears: Number,
  parsedAt: Date,
}, { timestamps: true });

module.exports = mongoose.models.Resume || mongoose.model("Resume", resumeSchema);
