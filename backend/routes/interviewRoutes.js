// backend/routes/interviewRoutes.js
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/interviewController");

// Create interview (POST) — also used if you want to create without sending email
router.post("/", ctrl.createInterview);

// Upcoming interviews
router.get("/upcoming", ctrl.getUpcoming);

// Delete interview
router.delete("/:id", ctrl.deleteInterview);

// optional: get all interviews (admin)
router.get("/", async (req, res) => {
  try {
    const Interview = require("../models/Interview");
    const items = await Interview.find().sort({ interviewDate: -1 }).limit(500).lean();
    res.json(items);
  } catch (err) {
    console.error("list interviews error:", err);
    res.status(500).json({ message: "Failed to list interviews" });
  }
});

module.exports = router;
