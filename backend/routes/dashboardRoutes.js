// backend/routes/dashboardRoutes.js
const express = require("express");
const router = express.Router();
const dashboardCtrl = require("../controllers/dashboardController");

// GET /api/dashboard/summary?days=7
router.get("/summary", dashboardCtrl.getSummary);

module.exports = router;
