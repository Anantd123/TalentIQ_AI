const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: String,
    company: { type: String, default: "TalentIQ" },

    department: { type: String, required: true },
    location: { type: String, required: true },
    experience: { type: String, required: true },
    personality: { type: String, required: true },

    skills: { type: [String], required: true }, // required skills

    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Job", jobSchema);
