// backend/controllers/jobController.js
const Job = require("../models/Job");

// ✅ Create a new job
const createJob = async (req, res) => {
  try {
    const job = new Job({
      title: req.body.title,
      description: req.body.description,
      company: req.body.company || "TalentIQ",
      department: req.body.department,
      location: req.body.location,
      experience: req.body.experience,
      personality: req.body.personality,
      skills: req.body.skills,
      postedBy: req.user ? req.user._id : null,
    });

    await job.save();
    res.status(201).json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get all jobs
const getJobs = async (req, res) => {
  try {
    const jobs = await Job.find().sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get job by ID
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Update job
const updateJob = async (req, res) => {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Delete job
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    res.json({ message: "Job deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Export all functions correctly
module.exports = { createJob, getJobs, getJobById, updateJob, deleteJob };
