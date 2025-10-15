// backend/models/Interview.js
const mongoose = require("mongoose");

const InterviewSchema = new mongoose.Schema({
  candidateName: { type: String, default: "" },
  candidateEmail: { type: String, required: true, index: true },
  jobId: { type: mongoose.Schema.Types.ObjectId, ref: "Job", default: null },
  jobTitle: { type: String, default: "" },
  appliedRole: { type: String, default: "" }, // optional applied role
  interviewDate: { type: Date, required: true, index: true },
  meetLink: { type: String, default: "" },
  notes: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.models.Interview || mongoose.model("Interview", InterviewSchema);
