const express = require("express");
const multer = require("multer");
const path = require("path");
const {
  uploadResume,
  uploadBulkResumes,
  getResumes,
  deleteResume,
} = require("../controllers/resumeController");

const router = express.Router();

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname)),
});

const upload = multer({ storage });

// ✅ Single resume upload
router.post("/", upload.single("resume"), uploadResume);

// ✅ Bulk resumes upload
router.post("/bulk", upload.array("resumes", 10), uploadBulkResumes);

// ✅ Get all resumes
router.get("/", getResumes);

// ✅ Delete resume
router.delete("/:id", deleteResume);

module.exports = router;
