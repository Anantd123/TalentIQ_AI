// backend/controllers/matchController.js
const mongoose = require("mongoose");
const Resume = require("../models/Resume");
const Job = require("../models/Job");
const Shortlist = require("../models/Shortlist");
const matchResumesToJob = require("../services/matchService");

// Helper: convert jobIdRaw into mongoose ObjectId (constructed with `new`) or fallback string
function normalizeJobId(jobIdRaw) {
  if (jobIdRaw === undefined || jobIdRaw === null) return null;
  const asString = String(jobIdRaw);
  if (mongoose.Types.ObjectId.isValid(asString)) {
    return new mongoose.Types.ObjectId(asString);
  }
  return asString;
}

// POST /api/match/run
async function runShortlisting(req, res) {
  try {
    const jobIdRaw = (req.body && req.body.jobId) || req.params.jobId || req.query.jobId;
    if (!jobIdRaw) return res.status(400).json({ success: false, message: "jobId is required in request body or query" });

    const jobObjectIdOrString = normalizeJobId(jobIdRaw);
    const job = await Job.findById(jobObjectIdOrString);
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    const resumes = await Resume.find().populate("candidate", "name email");
    if (!Array.isArray(resumes)) {
      return res.status(500).json({ success: false, message: "Failed to load resumes" });
    }

    const requiredSkills = Array.isArray(job.skills)
      ? job.skills.map(s => (typeof s === "string" ? s : (s.name || s.skill || s.title || ""))).filter(Boolean)
      : [];

    const scored = await matchResumesToJob(resumes, requiredSkills, { dedupeByResumeId: true });
    if (!Array.isArray(scored)) {
      return res.status(500).json({ success: false, message: "Matching service returned invalid data" });
    }

    const scoredSorted = scored.map(s => ({ ...s, score: Number(s.score || 0) }))
                             .sort((a, b) => (b.score || 0) - (a.score || 0));

    const MAX_SAVE = Number(process.env.MATCH_SAVE_LIMIT || 100);
    const toSave = scoredSorted.slice(0, MAX_SAVE).map((t, idx) => {
      const resumeId = (t.resumeId || (t.resume && (t.resume._id || t.resume.id)) || `temp_${Date.now()}_${idx}`).toString();
      return {
        jobId: jobObjectIdOrString,
        resumeId,
        candidateName: t.candidateName || (t.resume && t.resume.candidate && t.resume.candidate.name) || undefined,
        email: t.email || (t.resume && t.resume.candidate && t.resume.candidate.email) || undefined,
        filePath: t.filePath || (t.resume && t.resume.filePath) || undefined,
        score: Number(t.score || 0),
        skills: Array.isArray(t.skills) ? t.skills : (t.resume && Array.isArray(t.resume.skills) ? t.resume.skills : []),
        projects: Array.isArray(t.projects) ? t.projects : (t.resume && Array.isArray(t.resume.projects) ? t.resume.projects : []),
      };
    });

    // bulk upsert to avoid duplicate-key errors
    const bulkOps = toSave.map(doc => ({
      updateOne: {
        filter: { jobId: doc.jobId, resumeId: doc.resumeId },
        update: { $set: doc },
        upsert: true
      }
    }));

    try {
      if (bulkOps.length > 0) {
        await Shortlist.bulkWrite(bulkOps, { ordered: false });
      }
    } catch (persistErr) {
      console.warn("Shortlist persist bulkWrite warning:", persistErr && persistErr.message ? persistErr.message : persistErr);
    }

    console.log(`runShortlisting: job=${String(jobObjectIdOrString)} requiredSkills=${requiredSkills.length} resumes=${resumes.length} shortlisted=${scoredSorted.length}`);

    return res.json({ success: true, shortlisted: scoredSorted });
  } catch (err) {
    console.error("runShortlisting top-level error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
}

// GET /api/match/:jobId
async function getShortlistForJob(req, res) {
  try {
    const jobIdRaw = req.params.jobId || req.query.jobId;
    if (!jobIdRaw) return res.status(400).json({ success: false, message: "jobId required" });

    const queryJobId = normalizeJobId(jobIdRaw) || jobIdRaw;
    const items = await Shortlist.find({ jobId: queryJobId }).sort({ score: -1 });
    return res.json({ success: true, shortlisted: items });
  } catch (err) {
    console.error("getShortlistForJob error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
}

// DELETE /api/match/:jobId/:resumeId  (supports /item/:resumeId if routes use that)
async function removeShortlistItemForJob(req, res) {
  try {
    const jobIdRaw = req.params.jobId || req.body.jobId || req.query.jobId;
    const resumeId = req.params.resumeId || req.body.resumeId || req.query.resumeId;
    if (!jobIdRaw || !resumeId) return res.status(400).json({ success: false, message: "jobId and resumeId required" });

    const queryJobId = normalizeJobId(jobIdRaw) || jobIdRaw;
    await Shortlist.deleteOne({ jobId: queryJobId, resumeId });
    const items = await Shortlist.find({ jobId: queryJobId }).sort({ score: -1 });
    return res.json({ success: true, shortlisted: items });
  } catch (err) {
    console.error("removeShortlistItemForJob error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/match
async function getAllShortlists(req, res) {
  try {
    const items = await Shortlist.find().sort({ jobId: 1, score: -1 });
    return res.json({ success: true, shortlisted: items });
  } catch (err) {
    console.error("getAllShortlists error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = {
  runShortlisting,
  getShortlistForJob,
  removeShortlistItemForJob,
  getAllShortlists
};
