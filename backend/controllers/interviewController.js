// backend/controllers/interviewController.js
const Interview = require("../models/Interview");

/**
 * Create interview (used by POST /api/interviews)
 */
exports.createInterview = async (req, res) => {
  try {
    const {
      candidateName,
      candidateEmail,
      jobId = null,
      jobTitle = "",
      appliedRole = "",
      interviewDate,
      meetLink = "",
      notes = ""
    } = req.body;

    if (!candidateEmail || !interviewDate) {
      return res.status(400).json({ message: "candidateEmail and interviewDate are required" });
    }

    const iv = await Interview.create({
      candidateName,
      candidateEmail,
      jobId,
      jobTitle,
      appliedRole,
      interviewDate: new Date(interviewDate),
      meetLink,
      notes
    });

    return res.status(201).json({ interview: iv });
  } catch (err) {
    console.error("createInterview error:", err);
    return res.status(500).json({ message: "Failed to create interview" });
  }
};

/**
 * Get upcoming interviews within next `days` days (default 7)
 * GET /api/interviews/upcoming?days=7
 */
exports.getUpcoming = async (req, res) => {
  try {
    const days = Number(req.query.days || 7);
    const now = new Date();
    const until = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const interviews = await Interview.find({
      interviewDate: { $gte: now, $lte: until }
    }).sort({ interviewDate: 1 }).limit(100).lean();

    return res.json({ interviews });
  } catch (err) {
    console.error("getUpcoming error:", err);
    return res.status(500).json({ message: "Failed to fetch upcoming interviews" });
  }
};

/**
 * Delete interview by id
 * DELETE /api/interviews/:id
 */
exports.deleteInterview = async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ message: "Missing id" });

    const removed = await Interview.findByIdAndDelete(id);
    if (!removed) return res.status(404).json({ message: "Interview not found" });

    return res.json({ message: "Interview deleted", interview: removed });
  } catch (err) {
    console.error("deleteInterview error:", err);
    return res.status(500).json({ message: "Failed to delete interview" });
  }
};
