const express = require("express");
const { getCandidateById, getAllCandidates } = require("../controllers/candidateController");

const router = express.Router();

router.get("/", getAllCandidates);
router.get("/:id", getCandidateById);

module.exports = router;
