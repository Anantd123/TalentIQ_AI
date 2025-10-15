// backend/models/Shortlist.js
const mongoose = require("mongoose");

const shortlistSchema = new mongoose.Schema({
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
  resumeId: { type: mongoose.Schema.Types.Mixed },
  candidateName: { type: String },
  email: { type: String },
  filePath: { type: String },
  score: { type: Number, default: 0 },
  skills: [String],
  projects: [String],
}, { timestamps: true });

// Compound unique index to avoid duplicate entries for same job + resume
shortlistSchema.index({ jobId: 1, resumeId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.models.Shortlist || mongoose.model("Shortlist", shortlistSchema);
