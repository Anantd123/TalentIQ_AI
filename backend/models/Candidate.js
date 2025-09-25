const mongoose = require("mongoose");

const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  skills: [String],
  experience: String,
  resumeUrl: String,
}, { timestamps: true });

module.exports = mongoose.model("Candidate", candidateSchema);
