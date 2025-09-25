const fs = require("fs");
const pdf = require("pdf-parse");

async function parseResume(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdf(dataBuffer);

  const text = data.text.toLowerCase();

  // Example skill list
  const skillsList = ["react", "node", "python", "java", "mongodb", "sql", "aws", "docker"];

  const matchedSkills = skillsList.filter(skill => text.includes(skill));

  return {
    rawText: text,
    skills: matchedSkills,
  };
}

module.exports = parseResume;
