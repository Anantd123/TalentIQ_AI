// backend/routes/emailRoutes.js
const express = require("express");
const router = express.Router();
const emailCtrl = require("../controllers/emailController");

// POST /api/email/send
router.post("/send", emailCtrl.sendEmail);

module.exports = router;
