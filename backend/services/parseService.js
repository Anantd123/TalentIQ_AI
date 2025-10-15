// backend/services/parseService.js
// Improved deterministic parser with basic stopword removal and better skill/project extraction.

const COMMON_LABELS = [
  "skills", "skill", "experience", "education", "projects", "project",
  "summary", "objective", "contact", "email", "phone", "address", "resume",
];

const STOPWORDS = new Set([
  "and","the","for","with","that","this","from","using","experienced","experience",
  "years","year","in","on","of","a","an","to","is","are","as","by","at","be","have",
  "has","had","worked","work","knowledge","proficient","familiar"
]);

function splitTokens(line) {
  // split on common separators and bullets
  return line.split(/[,;|·••\u2022\-–—]/).map(s => s.trim()).filter(Boolean);
}

function normalizeToken(tok) {
  return String(tok || "").replace(/[^a-zA-Z0-9\+\#\.\s]/g, " ").replace(/\s+/g, " ").trim();
}

function removeStopwordsFromTokens(tokens) {
  return tokens
    .map(t => normalizeToken(t).toLowerCase())
    .map(t => t.split(/\s+/).filter(w => !STOPWORDS.has(w)).join(" "))
    .map(t => t.trim())
    .filter(Boolean)
    .map(t => t.replace(/\s+/g, " ").trim());
}

function extractLines(text) {
  if (!text) return [];
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
}

function extractFirstNameLikeLine(lines) {
  for (let i = 0; i < Math.min(6, lines.length); i++) {
    const l = lines[i];
    const low = l.toLowerCase();
    // skip obvious headers
    if (!/(resume|curriculum|objective|skills|summary|phone|email|contact)/i.test(low)) {
      // choose short lines (likely a name)
      const words = l.split(/\s+/).filter(Boolean);
      if (words.length <= 4 && words.every(w => /^[A-Za-z\.-]+$/.test(w))) {
        return l;
      }
    }
  }
  return lines.length ? lines[0] : "";
}

function parseResumeText(text = "") {
  const lines = extractLines(text);

  // --- Candidate name detection & cleanup ---
  let name;
  // check for explicit 'candidateName: X' pattern
  const firstLine = lines.length ? lines[0] : "";
  const candMatch = firstLine && firstLine.match(/candidateName[:\-\s]+(.+)/i);
  if (candMatch && candMatch[1]) {
    name = candMatch[1].trim();
  } else {
    // try better heuristic
    name = extractFirstNameLikeLine(lines) || firstLine;
  }
  if (name && /^candidateName:/i.test(name)) {
    name = name.replace(/^candidateName[:\s]*/i, "").trim();
  }

  // --- Skills extraction ---
  let skills = [];

  // 1) find 'skills' header
  const skillsHeaderIdx = lines.findIndex(l => /^skills[:\s]*$/i.test(l) || /^skills[:\s]/i.test(l));
  if (skillsHeaderIdx >= 0) {
    // try same-line list first
    const headerLine = lines[skillsHeaderIdx].replace(/^skills[:\s]*/i, "").trim();
    if (headerLine) {
      skills = splitTokens(headerLine);
    } else {
      // look ahead up to 4 lines for skill lists
      let collect = [];
      for (let i = skillsHeaderIdx + 1; i <= Math.min(lines.length - 1, skillsHeaderIdx + 4); i++) {
        const l = lines[i];
        // stop if next header encountered
        if (/^(experience|education|projects|summary|objective)[:\s]*$/i.test(l)) break;
        collect.push(l);
      }
      skills = collect.flatMap(splitTokens);
    }
  } else {
    // 2) fallback: scan for lines that look like a comma-separated skill list (many short tokens)
    for (const l of lines.slice(0, 40)) {
      const parts = splitTokens(l);
      // consider it a skill line if it has >=3 short tokens or contains tech-like tokens
      if (parts.length >= 3 || /node|react|angular|python|java|sql|docker|aws|azure|ml|ai|tensorflow|pytorch/i.test(l)) {
        skills = parts;
        break;
      }
    }
  }

  // 3) normalize & remove common labels/stopwords, dedupe
  let cleaned = removeStopwordsFromTokens(skills)
    .map(t => t.replace(/^[\s\-\:\.]+|[\s\-\:\.]+$/g, ""))
    .filter(Boolean)
    .map(s => s.replace(/\s{2,}/g, " ").trim());

  cleaned = Array.from(new Set(cleaned)); // dedupe

  // filter out noisy tokens like 'skills' or generic words
  cleaned = cleaned.filter(s => !COMMON_LABELS.includes(s.toLowerCase()));

  // final fallback: if still empty, do frequency tokens (but skip stopwords)
  if (cleaned.length === 0) {
    const tokens = text
      .toLowerCase()
      .replace(/[^a-z0-9\+\#\.\s]/g, " ")
      .split(/\s+/)
      .filter(t => t.length > 2 && !STOPWORDS.has(t));
    const freq = {};
    tokens.forEach(t => freq[t] = (freq[t] || 0) + 1);
    cleaned = Object.keys(freq).sort((a,b) => freq[b]-freq[a]).slice(0, 8);
  }

  // --- Projects extraction (improved) ---
  let projects = [];
  const projHeaderIdx = lines.findIndex(l => /^projects[:\s]*$/i.test(l) || l.toLowerCase().includes("project"));
  if (projHeaderIdx >= 0) {
    for (let i = projHeaderIdx; i < Math.min(lines.length, projHeaderIdx + 10); i++) {
      const l = lines[i];
      if (l.length > 30 && !/^(projects|project)[:\s]*$/i.test(l)) {
        projects.push(l.slice(0, 300));
      }
      if (projects.length >= 6) break;
    }
  } else {
    for (const l of lines) {
      if (/project/i.test(l) && l.length > 25) {
        projects.push(l.slice(0,300));
        if (projects.length >= 6) break;
      }
    }
  }

  // --- experience years detection ---
  let experienceYears = 0;
  const matchExp = text.match(/(\d+)\+?\s*(?:years|yrs|year)/i);
  if (matchExp) experienceYears = Number(matchExp[1]);

  return {
    name: name || undefined,
    skills: cleaned,
    projects,
    experienceYears
  };
}

module.exports = { parseResumeText };
