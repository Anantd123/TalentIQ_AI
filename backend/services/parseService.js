// backend/services/parseService.js
const stringSimilarity = require("string-similarity");
const _ = require("lodash");

/**
 * Basic skill list - expand for your domain.
 * You should seed this list from a config / DB in production.
 */
const SKILL_LIST = [
  "javascript","react","node","express","mongodb","sql","python","django","flask","java",
  "c++","c#","aws","azure","docker","kubernetes","tensorflow","pandas","numpy",
  "html","css","tailwind","bootstrap","git","rest","graphql","typescript","next.js","nlp","ml"
];

function normalizeText(t) {
  return (t || "").replace(/\r|\n/g, " ").replace(/\s+/g, " ").toLowerCase();
}

/**
 * Extract skills by fuzzy matching tokens against SKILL_LIST
 */
function extractSkills(text) {
  const t = normalizeText(text);
  const tokens = _.uniq(
    t
      .split(/[^a-z0-9+#\.]+/)
      .filter(Boolean)
      .map(tok => tok.replace(/\.$/, ""))
  );

  const found = new Set();

  // exact match first
  tokens.forEach(tok => {
    SKILL_LIST.forEach(skill => {
      if (tok === skill) found.add(skill);
    });
  });

  // fuzzy match: token vs skill list
  tokens.forEach(tok => {
    const { bestMatch, bestMatchIndex } = stringSimilarity.findBestMatch(tok, SKILL_LIST);
    if (bestMatch.rating >= 0.8) found.add(SKILL_LIST[bestMatchIndex]);
  });

  // also look for multi-word skills like "machine learning"
  const multi = ["machine learning","deep learning","natural language processing","data science"];
  multi.forEach(m => {
    if (t.includes(m)) {
      found.add(m);
    }
  });

  return Array.from(found);
}

/**
 * Extract project-like sentences: lines containing 'project', 'built', 'developed', 'created'
 */
function extractProjects(text) {
  const lines = text.split(/[\.\n\r]/).map(l => l.trim()).filter(Boolean);
  const projKeywords = ["project", "built", "developed", "created", "led", "designed", "implemented"];
  const results = lines.filter(line => projKeywords.some(k => line.toLowerCase().includes(k)));
  return results.slice(0, 10); // cap
}

/**
 * Extract approximate years of experience by finding patterns like 'X years', 'X+ years'
 */
function extractExperienceYears(text) {
  const t = text.toLowerCase();
  const match = t.match(/(\d+)\s*\+?\s*(years|yrs)/);
  if (match) return parseInt(match[1], 10);
  // fallback: look for ranges like '2018 - 2022' and approximate
  const years = t.match(/(19|20)\d{2}/g);
  if (years && years.length >= 2) {
    const nums = years.map(y => parseInt(y, 10)).sort();
    return Math.max(0, nums[nums.length - 1] - nums[0]);
  }
  return 0;
}

/**
 * Public parse function
 */
function parseResumeText(text) {
  const skills = extractSkills(text);
  const projects = extractProjects(text);
  const experienceYears = extractExperienceYears(text);

  return { skills, projects, experienceYears };
}

module.exports = { parseResumeText, extractSkills, extractProjects, extractExperienceYears };
