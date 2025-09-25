// backend/routes/matchRoutes.js
const express = require("express");
const { runShortlisting } = require("../controllers/matchController");

const router = express.Router();

// New route to run AI shortlisting
router.post("/run", runShortlisting);

module.exports = router;
