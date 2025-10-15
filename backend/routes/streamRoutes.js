// backend/routes/streamRoutes.js
const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");

// Try to require models in a safe way (don't crash if a model file is missing)
let Job, Resume, Shortlist, Interview;
try { Job = require("../models/Job"); } catch (e) { Job = null; console.warn("Job model not found:", e.message); }
try { Resume = require("../models/Resume"); } catch (e) { Resume = null; console.warn("Resume model not found:", e.message); }
try { Shortlist = require("../models/Shortlist"); } catch (e) { Shortlist = null; console.warn("Shortlist model not found:", e.message); }

// Interview may not exist in your project; that's OK
try { Interview = require("../models/Interview"); } catch (e) { Interview = null; /* silent fallback */ }

// Helper to safely count documents (returns 0 if model missing or error)
async function safeCount(model) {
  if (!model) return 0;
  try {
    // prefer countDocuments() when available
    if (typeof model.countDocuments === "function") {
      return await model.countDocuments();
    }
    // fallback to estimatedDocumentCount
    if (typeof model.estimatedDocumentCount === "function") {
      return await model.estimatedDocumentCount();
    }
    return 0;
  } catch (err) {
    console.warn("safeCount error:", err && err.message);
    return 0;
  }
}

// Helper to fetch upcoming interviews if model exists
async function fetchUpcomingInterviews(days = 7) {
  if (!Interview) return [];
  try {
    const now = new Date();
    const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    // adjust field name if your Interview schema differs
    const docs = await Interview.find({ interviewDate: { $gte: now, $lte: until } })
      .limit(20)
      .lean()
      .exec();
    return docs || [];
  } catch (err) {
    console.warn("fetchUpcomingInterviews error:", err && err.message);
    return [];
  }
}

// SSE endpoint: GET /api/stream
router.get("/", async (req, res) => {
  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  // some proxies require this
  res.flushHeaders && res.flushHeaders();

  let stopped = false;
  req.on("close", () => { stopped = true; });

  // single send function
  async function sendStats() {
    try {
      const [jobsCount, resumesCount, shortlistsCount, interviews] = await Promise.all([
        safeCount(Job),
        safeCount(Resume),
        safeCount(Shortlist),
        fetchUpcomingInterviews(7)
      ]);
      const payload = { jobsCount, resumesCount, shortlistsCount, interviews };
      // write SSE event
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch (err) {
      console.error("SSE sendStats unexpected error:", err && err.stack ? err.stack : err);
    }
  }

  // send immediately
  await sendStats();

  // send every 5 seconds, stop when client disconnects
  const interval = setInterval(async () => {
    if (stopped) {
      clearInterval(interval);
      return;
    }
    await sendStats();
  }, 5000);
});

module.exports = router;
