// backend/controllers/dashboardController.js
const Job = require("../models/Job");
const Resume = require("../models/Resume");
const Shortlist = require("../models/Shortlist");
let Interview;
try {
  Interview = require("../models/Interview");
} catch (e) {
  Interview = null;
}

/**
 * GET /api/dashboard/summary
 * Returns a small summary payload:
 *  - jobsCount, resumesCount, shortlistsCount
 *  - upcomingInterviews (next N days) limited to 6
 *  - recentActivity: small list (max 8) with minimal fields
 */
exports.getSummary = async (req, res) => {
  try {
    // parse optional ?days=7 query
    const days = Math.max(1, Math.min(30, Number(req.query.days) || 7));

    // counts
    const [
      jobsCount,
      resumesCount,
      shortlistsCount,
    ] = await Promise.all([
      (typeof Job.countDocuments === "function") ? Job.countDocuments() : 0,
      (typeof Resume.countDocuments === "function") ? Resume.countDocuments() : 0,
      (typeof Shortlist.countDocuments === "function") ? Shortlist.countDocuments() : 0,
    ]);

    // upcoming interviews (server limits to 6)
    let upcomingInterviews = [];
    if (Interview) {
      try {
        const now = new Date();
        const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        upcomingInterviews = await Interview.find({
          interviewDate: { $gte: now, $lte: until },
        })
          .sort({ interviewDate: 1 })
          .limit(6)
          .select("candidateName candidateEmail jobTitle interviewDate meetLink")
          .lean()
          .exec();
      } catch (e) {
        upcomingInterviews = [];
        console.warn("dashboardController: fetch interviews failed", e && e.message);
      }
    }

    // Build recentActivity with server-side queries and limits:
    // - latest resumes (limit 5)
    // - latest shortlists (limit 5)
    // - latest jobs (limit 5)
    // Then merge and sort by createdAt, return up to 8 items.
    const MAX_PER_TYPE = 5;
    const [recentResumes, recentShortlists, recentJobs] = await Promise.all([
      Resume.find({})
        .sort({ createdAt: -1 })
        .limit(MAX_PER_TYPE)
        .select("candidateName createdAt")
        .lean()
        .exec()
        .catch(() => []),
      Shortlist.find({})
        .sort({ createdAt: -1 })
        .limit(MAX_PER_TYPE)
        .select("candidateName resumeId createdAt")
        .lean()
        .exec()
        .catch(() => []),
      Job.find({})
        .sort({ createdAt: -1 })
        .limit(MAX_PER_TYPE)
        .select("title createdAt")
        .lean()
        .exec()
        .catch(() => []),
    ]);

    const recent = [];

    (recentResumes || []).forEach((r) => {
      recent.push({
        type: "resume",
        text: `Resume uploaded: ${r.candidateName || "Unknown"}`,
        ts: r.createdAt ? new Date(r.createdAt).getTime() : 0,
        meta: r.createdAt,
      });
    });

    (recentShortlists || []).forEach((s) => {
      recent.push({
        type: "shortlist",
        text: `Candidate shortlisted: ${s.candidateName || s.resumeId || "Candidate"}`,
        ts: s.createdAt ? new Date(s.createdAt).getTime() : 0,
        meta: s.createdAt,
      });
    });

    (recentJobs || []).forEach((j) => {
      recent.push({
        type: "job",
        text: `Job posted: ${j.title || "Job"}`,
        ts: j.createdAt ? new Date(j.createdAt).getTime() : 0,
        meta: j.createdAt,
      });
    });

    // sort and slice
    recent.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const recentActivity = recent.slice(0, 8);

    return res.json({
      success: true,
      jobsCount,
      resumesCount,
      shortlistsCount,
      upcomingInterviews,
      recentActivity,
    });
  } catch (err) {
    console.error("dashboardController.getSummary error:", err);
    return res.status(500).json({ success: false, message: "Failed to build dashboard summary" });
  }
};
