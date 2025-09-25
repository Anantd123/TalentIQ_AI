// backend/services/matchService.js
function calculateMatch(resumeSkills, jobSkills) {
  if (!resumeSkills || !jobSkills) return 0;

  const normalizedResume = resumeSkills.map(s => s.toLowerCase());
  const normalizedJob = jobSkills.map(s => s.toLowerCase());

  const matched = normalizedResume.filter(skill => normalizedJob.includes(skill));
  const score = (matched.length / normalizedJob.length) * 100;

  return Math.round(score);
}

async function matchResumesToJob(resumes, jobSkills) {
  return resumes.map(resume => {
    const score = calculateMatch(resume.skills || [], jobSkills || []);
    const suggestion = score >= 70 ? "✅ Call for Interview" : "❌ Reject";

    return {
      name: resume.candidate?.name || "Unknown Candidate",
      score,
      suggestion,
    };
  }).sort((a, b) => b.score - a.score).slice(0, 5); // top 5
}

module.exports = matchResumesToJob;
