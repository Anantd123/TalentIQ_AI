const express = require("express");
const Job = require("../models/Job");
const Candidate = require("../models/Candidate");
const Resume = require("../models/Resume");
const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const jobs = await Job.countDocuments();
    const candidates = await Candidate.countDocuments();
    const resumes = await Resume.countDocuments();
    const matches = 12; // Placeholder until we compute matches
    res.json({ jobs, candidates, resumes, matches });
  } catch (error) {
    res.status(500).json({ message: "Error fetching dashboard stats" });
  }
});

module.exports = router;
