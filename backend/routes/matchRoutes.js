// backend/routes/matchRoutes.js
const express = require("express");
const router = express.Router();

const matchController = require("../controllers/matchController");

// POST /api/match/run
router.post("/run", matchController.runShortlisting);

// GET /api/match/:jobId
router.get("/:jobId", matchController.getShortlistForJob);

// DELETE /api/match/:jobId/:resumeId  (preferred)
router.delete("/:jobId/:resumeId", matchController.removeShortlistItemForJob);

// also support older route variant if your UI uses it
router.delete("/:jobId/item/:resumeId", matchController.removeShortlistItemForJob);

// GET /api/match
router.get("/", matchController.getAllShortlists);

module.exports = router;
