// backend/services/matchService.js
const MAX_PROJECT_SNIPPETS = 5;

const normalizeText = (t) => (typeof t === "string" ? t.replace(/\r/g, "\n") : "");
function extractFirstLine(text) {
  if (!text) return null;
  const lines = normalizeText(text).split(/\n+/).map(s => s.trim()).filter(Boolean);
  return lines.length ? lines[0] : null;
}
function normalizeSkill(s) {
  return String(s || "").toLowerCase().trim();
}
function cleanProject(p) {
  if (!p) return null;
  let s = String(p).trim();
  s = s.replace(/^[\-\u2022\•\*]\s*/g, "").replace(/\s{2,}/g, " ");
  if (s.length > 140) s = s.slice(0, 137) + "...";
  return s;
}

function toPlain(obj) {
  if (!obj) return {};
  return (obj._doc && typeof obj._doc === "object") ? obj._doc : obj;
}

function idToString(v) {
  if (!v && v !== 0) return null;
  return (typeof v === "string") ? v : (v && (v.toString && typeof v.toString === "function") ? v.toString() : String(v));
}

/**
 * matchResumesToJob
 * @param {Array} resumes - array of resume-like objects (may be mongoose docs)
 * @param {Array<string>} requiredSkills - array of skill strings (case-insensitive)
 * @param {Object} options - optional flags: { dedupeByResumeId: true }
 *
 * Returns: array of normalized scored objects:
 * { resumeId, candidateName, email, filePath, skills, projects, matchedCount, requiredCount, score, raw }
 */
module.exports = async function matchResumesToJob(resumes = [], requiredSkills = [], options = {}) {
  try {
    if (!Array.isArray(resumes)) resumes = [];
    if (!Array.isArray(requiredSkills)) requiredSkills = [];

    const reqSet = new Set(requiredSkills.map(s => normalizeSkill(s)).filter(Boolean));
    const scored = [];
    const seenResumeIds = new Set();

    const shouldDedupeByResumeId = options.dedupeByResumeId !== false; // default true

    for (const r of resumes) {
      const plain = toPlain(r);

      // try many places for id
      const resumeIdRaw = plain.resumeId || plain._id || plain.id || (plain.resume && (plain.resume._id || plain.resume.id));
      const resumeId = idToString(resumeIdRaw);

      // optional server-side dedupe: skip if same resumeId and dedupe requested
      if (shouldDedupeByResumeId && resumeId && seenResumeIds.has(resumeId)) {
        continue;
      }
      if (resumeId) seenResumeIds.add(resumeId);

      // Consolidate text and fields
      const rawText = normalizeText(plain.text || plain.rawText || (plain.resume && plain.resume.text) || "");
      let candidateName = (plain.candidateName || (plain.resume && plain.resume.candidate && plain.resume.candidate.name) || plain.name || "").toString().trim();
      if (!candidateName) candidateName = extractFirstLine(rawText) || "Unknown Candidate";
      candidateName = candidateName.replace(/^candidateName:\s*/i, "").trim();

      const email = (plain.email || (plain.resume && plain.resume.email) || (plain.candidate && plain.candidate.email) || "").toString().trim();

      // skills
      const skillsArr = Array.isArray(plain.skills) ? plain.skills : (plain.resume && Array.isArray(plain.resume.skills) ? plain.resume.skills : []);
      const normalizedResumeSkills = skillsArr.map(normalizeSkill).filter(Boolean);
      const uniqueSkills = Array.from(new Set(normalizedResumeSkills));

      // projects
      const projectsArr = Array.isArray(plain.projects) ? plain.projects : (plain.resume && Array.isArray(plain.resume.projects) ? plain.resume.projects : []);
      const cleanedProjects = projectsArr
        .map(cleanProject)
        .filter(Boolean)
        .filter((v, i, a) => a.indexOf(v) === i)
        .slice(0, MAX_PROJECT_SNIPPETS);

      // matched count
      let matchedCount = 0;
      for (const s of uniqueSkills) if (reqSet.has(s)) matchedCount++;

      // scoring
      let score = 0;
      if (reqSet.size > 0) {
        score = (matchedCount / reqSet.size) * 100;
      } else {
        // heuristic: each unique skill / 10, capped at 100
        score = Math.min(100, (uniqueSkills.length / 10) * 100);
      }
      score = Math.round(score * 10) / 10;

      scored.push({
        resume: plain,
        resumeId,
        candidateName,
        email,
        filePath: plain.filePath || (plain.resume && plain.resume.filePath) || "",
        rawText: rawText ? rawText.slice(0, 800) : "",
        skills: uniqueSkills,
        projects: cleanedProjects,
        matchedCount,
        requiredCount: reqSet.size,
        score,
      });
    }

    // sort primarily by score desc, then matchedCount desc
    scored.sort((a, b) => {
      const sDiff = (b.score || 0) - (a.score || 0);
      if (sDiff !== 0) return sDiff;
      return (b.matchedCount || 0) - (a.matchedCount || 0);
    });

    return scored;
  } catch (err) {
    console.error("matchService error:", err);
    return [];
  }
};
