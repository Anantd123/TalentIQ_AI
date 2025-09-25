// backend/controllers/resumeController.js
const fs = require("fs");
const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const Resume = require("../models/Resume");
const parserService = require("../services/parseService");

// Helper: extract text safely
const extractText = async (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  let text = "";

  try {
    if (ext === ".pdf") {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      text = pdfData.text || "";
    } else if (ext === ".docx") {
      const result = await mammoth.extractRawText({ path: filePath });
      text = result.value || "";
    } else if (ext === ".doc") {
      console.warn("⚠️ DOC format not fully supported. Skipping text extraction.");
      text = "";
    } else {
      text = fs.readFileSync(filePath, "utf8");
    }
  } catch (err) {
    console.error(`⚠️ Failed to parse file ${filePath}:`, err.message);
    text = ""; // fallback to empty
  }

  return text;
};

// ✅ Single resume upload
exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });
    if (!req.body.candidate) return res.status(400).json({ success: false, message: "Candidate ID required" });

    const filePath = req.file.path;
    const text = await extractText(filePath);

    const parsed = parserService.parseResumeText(text);

    const resume = await Resume.create({
      candidate: req.body.candidate,
      filePath,
      text,
      skills: parsed.skills,
      projects: parsed.projects,
      experienceYears: parsed.experienceYears,
      parsedAt: new Date(),
    });

    const saved = await Resume.findById(resume._id).populate("candidate", "name email");
    res.status(201).json({ success: true, message: "Uploaded & parsed", resume: saved });
  } catch (err) {
    console.error("❌ Resume upload error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Bulk upload resumes
exports.uploadBulkResumes = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "No files uploaded" });
    }
    if (!req.body.candidate) {
      return res.status(400).json({ success: false, message: "Candidate ID required" });
    }

    const resumes = [];
    for (const file of req.files) {
      const filePath = file.path;
      const text = await extractText(filePath);

      const parsed = parserService.parseResumeText(text);

      const resume = await Resume.create({
        candidate: req.body.candidate,
        filePath,
        text,
        skills: parsed.skills,
        projects: parsed.projects,
        experienceYears: parsed.experienceYears,
        parsedAt: new Date(),
      });

      resumes.push(resume);
    }

    res.status(201).json({ success: true, message: "Bulk upload complete", resumes });
  } catch (err) {
    console.error("❌ Bulk upload error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Get all resumes
exports.getResumes = async (req, res) => {
  try {
    const resumes = await Resume.find().populate("candidate", "name email").sort({ createdAt: -1 });
    res.json({ success: true, resumes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Delete resume
exports.deleteResume = async (req, res) => {
  try {
    const r = await Resume.findByIdAndDelete(req.params.id);
    if (!r) return res.status(404).json({ success: false, message: "Not found" });

    // Optional: Delete file from disk
    try {
      if (fs.existsSync(r.filePath)) {
        fs.unlinkSync(r.filePath);
        console.log(`🗑️ Deleted file: ${r.filePath}`);
      }
    } catch (unlinkErr) {
      console.warn("⚠️ Could not delete file:", unlinkErr.message);
    }

    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
