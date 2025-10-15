// backend/controllers/resumeController.js
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const Resume = require("../models/Resume");
const parserService = require("../services/parseService");
const matchResumesToJob = require("../services/matchService");

// Helper: read text from uploaded file depending on extension
async function extractTextFromFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  try {
    if (ext === ".pdf") {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      return pdfData.text || "";
    } else if (ext === ".docx") {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value || "";
    } else {
      return fs.readFileSync(filePath, "utf8");
    }
  } catch (err) {
    console.error("Error extracting text:", err);
    return "";
  }
}

function extractFirstNonEmptyLine(text = "") {
  return (text || "").split(/\r?\n/).map(l => l.trim()).find(Boolean) || "";
}

// helper: extract first email-like token from text (simple regex)
function extractEmailFromText(text = "") {
  if (!text || typeof text !== "string") return undefined;
  const m = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return m ? m[0].toLowerCase() : undefined;
}

// build temporary in-memory resume object (for non-persist flow)
// IMPORTANT: create a robust unique id (timestamp + random hex + original filename hash)
function buildTempResumeObject({ filePath, text, parsed, candidateId, candidateNameProvided, originalFilename, candidateEmailProvided }) {
  const rand = crypto.randomBytes(6).toString("hex");
  const ts = Date.now();
  // include sanitized filename to improve uniqueness/readability (avoid spaces)
  const namePart = (originalFilename || "file").replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_\-\.]/g, "");
  const uniqueBase = `temp_${ts}_${rand}_${namePart}`;
  return {
    // not persisted; use a unique string id
    _id: uniqueBase,
    resumeId: uniqueBase,
    candidateName: candidateNameProvided || parsed.name || extractFirstNonEmptyLine(text) || "Unknown Candidate",
    email: candidateEmailProvided || parsed.email || undefined,
    filePath,
    text,
    skills: parsed.skills || [],
    projects: parsed.projects || [],
    experienceYears: parsed.experienceYears || 0,
    candidate: candidateId ? { _id: candidateId } : undefined,
    originalFilename,
  };
}

function shouldPersistForRequest(req) {
  const globalNoPersist = String(process.env.NO_PERSIST_UPLOADS || "").toLowerCase() === "true";
  const persistField = (req.body && (req.body.persist !== undefined)) ? String(req.body.persist).toLowerCase() : undefined;
  if (persistField === "false") return false;
  if (persistField === "true") return true;
  return !globalNoPersist;
}

// Single resume upload
exports.uploadResume = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });

    const filePath = req.file.path;
    const originalFilename = req.file.originalname;
    const text = await extractTextFromFile(filePath);
    const parsed = parserService.parseResumeText(text || "");

    // prefer client-provided candidateName, else parsed name, else first non-empty line
    const candidateNameToSave =
      (req.body.candidateName && String(req.body.candidateName).trim()) ||
      parsed.name ||
      extractFirstNonEmptyLine(text) ||
      undefined;

    // prefer req.body.email -> parsed.email -> regex-from-text
    const candidateEmailToSave =
      (req.body.email && String(req.body.email).trim()) ||
      parsed.email ||
      extractEmailFromText(text) ||
      undefined;

    const persist = shouldPersistForRequest(req);

    if (persist) {
      // Persist to DB (existing behavior)
      const resumeDoc = await Resume.create({
        candidate: req.body.candidate || undefined,
        candidateName: candidateNameToSave,
        // NOTE: if your Resume schema doesn't have 'email' declared, mongoose will ignore unknown fields.
        // If you want it persisted in schema add the 'email' field to backend/models/Resume.js
        email: candidateEmailToSave,
        filePath,
        text,
        skills: parsed.skills || [],
        projects: parsed.projects || [],
        experienceYears: parsed.experienceYears || undefined,
        parsedAt: new Date(),
      });

      // populate candidate if present
      const saved = await Resume.findById(resumeDoc._id).populate("candidate", "name email");
      console.log("Saved resume:", saved._id, "name:", candidateNameToSave, "email:", candidateEmailToSave);
      return res.status(201).json({ success: true, message: "Uploaded & parsed (persisted)", resume: saved });
    } else {
      // Do NOT persist: return parsed object (and optionally run in-memory shortlisting if jobId provided)
      const tempResume = buildTempResumeObject({
        filePath,
        text,
        parsed,
        candidateId: req.body.candidate || undefined,
        candidateNameProvided: candidateNameToSave,
        originalFilename,
        candidateEmailProvided: (req.body.email && String(req.body.email).trim()) || undefined,
      });

      // ensure temp object's .email is set from parsed or regex if not provided above
      if (!tempResume.email) {
        tempResume.email = candidateEmailToSave || undefined;
      }

      // If jobId provided, run in-memory shortlisting and return scores
      if (req.body && req.body.jobId) {
        try {
          const Job = require("../models/Job");
          const job = await Job.findById(req.body.jobId);
          if (!job) {
            return res.status(200).json({ success: true, message: "Uploaded & parsed (not persisted). Job not found for shortlisting.", parsed: tempResume });
          }

          // normalize job.skills to array of strings
          const requiredSkills = Array.isArray(job.skills)
            ? job.skills.map(s => (typeof s === "string" ? s : (s.name || s.skill || s.title || ""))).filter(Boolean)
            : [];

          // matchResumesToJob expects an array of resume-like objects; pass the temp resume shaped object
          const scored = await matchResumesToJob([{
            _id: tempResume._id,
            resumeId: tempResume.resumeId,
            candidateName: tempResume.candidateName,
            email: tempResume.email,
            filePath: tempResume.filePath,
            skills: tempResume.skills,
            projects: tempResume.projects,
            text: tempResume.text,
            candidate: tempResume.candidate,
          }], requiredSkills);

          return res.status(200).json({
            success: true,
            message: "Uploaded & parsed (not persisted). Shortlisting performed in-memory.",
            parsed: tempResume,
            shortlisting: scored,
          });
        } catch (err) {
          console.error("In-memory shortlisting failed:", err);
          return res.status(200).json({ success: true, message: "Uploaded & parsed (not persisted). Shortlisting failed.", parsed: tempResume });
        }
      }

      // No jobId => just return parsed temp resume
      return res.status(200).json({ success: true, message: "Uploaded & parsed (not persisted)", parsed: tempResume });
    }
  } catch (err) {
    console.error("Resume upload error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

// Bulk uploads...
exports.uploadBulkResumes = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: "No files uploaded" });
    }

    const persist = shouldPersistForRequest(req);
    const savedResumes = [];
    const tempResumes = [];

    for (const file of req.files) {
      const filePath = file.path;
      const originalFilename = file.originalname;
      const text = await extractTextFromFile(filePath);
      const parsed = parserService.parseResumeText(text || "");

      const candidateNameToSave =
        (req.body.candidateName && String(req.body.candidateName).trim()) ||
        parsed.name ||
        extractFirstNonEmptyLine(text) ||
        undefined;

      const candidateEmailToSave =
        (req.body.email && String(req.body.email).trim()) ||
        parsed.email ||
        extractEmailFromText(text) ||
        undefined;

      if (persist) {
        const resumeDoc = await Resume.create({
          candidate: req.body.candidate || undefined,
          candidateName: candidateNameToSave,
          email: candidateEmailToSave,
          filePath,
          text,
          skills: parsed.skills || [],
          projects: parsed.projects || [],
          experienceYears: parsed.experienceYears || undefined,
          parsedAt: new Date(),
        });
        savedResumes.push(resumeDoc);
      } else {
        const temp = buildTempResumeObject({
          filePath,
          text,
          parsed,
          candidateId: req.body.candidate || undefined,
          candidateNameProvided: candidateNameToSave,
          originalFilename,
          candidateEmailProvided: (req.body.email && String(req.body.email).trim()) || undefined,
        });
        // ensure temp.email is set
        if (!temp.email) temp.email = candidateEmailToSave || undefined;
        tempResumes.push(temp);
      }
    }

    if (persist) {
      // populate candidate info for respond
      const populated = await Resume.find({ _id: { $in: savedResumes.map(r => r._id) } }).populate("candidate", "name email");
      return res.status(201).json({ success: true, message: `${populated.length} resumes uploaded`, resumes: populated });
    } else {
      // If jobId provided, try running an in-memory shortlisting using the uploaded temp resumes
      if (req.body && req.body.jobId) {
        try {
          const Job = require("../models/Job");
          const job = await Job.findById(req.body.jobId);
          if (!job) {
            return res.status(200).json({ success: true, message: "Uploaded & parsed (not persisted). Job not found for shortlisting.", parsed: tempResumes });
          }

          const requiredSkills = Array.isArray(job.skills)
            ? job.skills.map(s => (typeof s === "string" ? s : (s.name || s.skill || s.title || ""))).filter(Boolean)
            : [];

          const shaped = tempResumes.map(t => ({
            _id: t._id,
            resumeId: t.resumeId,
            candidateName: t.candidateName,
            email: t.email,
            filePath: t.filePath,
            skills: t.skills,
            projects: t.projects,
            text: t.text,
            candidate: t.candidate,
          }));

          const scored = await matchResumesToJob(shaped, requiredSkills);
          return res.status(200).json({
            success: true,
            message: "Uploaded & parsed (not persisted). Shortlisting performed in-memory.",
            parsed: tempResumes,
            shortlisting: scored,
          });
        } catch (err) {
          console.error("Bulk in-memory shortlisting failed:", err);
          return res.status(200).json({ success: true, message: "Uploaded & parsed (not persisted). Shortlisting failed.", parsed: tempResumes });
        }
      }

      // No jobId => simply return parsed temp resumes
      return res.status(200).json({ success: true, message: `${tempResumes.length} resumes uploaded (not persisted)`, parsed: tempResumes });
    }
  } catch (err) {
    console.error("Bulk upload error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

exports.getResumes = async (req, res) => {
  try {
    const resumes = await Resume.find().populate("candidate", "name email").sort({ createdAt: -1 });
    return res.json({ success: true, resumes });
  } catch (err) {
    console.error("Get resumes error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};

exports.deleteResume = async (req, res) => {
  try {
    const id = req.params.id;
    const r = await Resume.findByIdAndDelete(id);
    if (!r) return res.status(404).json({ success: false, message: "Resume not found" });
    return res.json({ success: true, message: "Deleted" });
  } catch (err) {
    console.error("Delete resume error:", err);
    return res.status(500).json({ success: false, message: err.message || "Server error" });
  }
};
