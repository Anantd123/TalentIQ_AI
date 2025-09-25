// backend/models/Resume.js
const mongoose = require("mongoose");

const resumeSchema = new mongoose.Schema(
  {
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    filePath: { type: String, required: true },

    // extracted fields:
    text: { type: String },      // full extracted resume text
    skills: [{ type: String }],  // normalized skills array
    projects: [{ type: String }],// short project descriptions
    experienceYears: { type: Number, default: 0 }, // approximate years
    parsedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Resume", resumeSchema);
