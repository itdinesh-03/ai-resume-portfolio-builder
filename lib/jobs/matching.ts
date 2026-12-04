import type { CareerProfile, JobListing, MatchedJob } from "./types";

const knownSkills = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", "Java", "C#", ".NET",
  "Go", "Rust", "PHP", "Ruby", "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "AWS",
  "Azure", "Google Cloud", "Docker", "Kubernetes", "Terraform", "Linux", "Git", "GraphQL",
  "REST APIs", "HTML", "CSS", "Tailwind CSS", "Figma", "Product design", "UX research",
  "User research", "Agile", "Scrum", "Machine learning", "Data analysis", "Pandas", "TensorFlow",
  "PyTorch", "LangChain", "OpenAI", "Excel", "Power BI", "Tableau", "Salesforce", "Project management",
];

const aliases: Record<string, string[]> = {
  "javascript": ["js", "ecmascript"],
  "typescript": ["ts"],
  "node.js": ["nodejs", "node"],
  "next.js": ["nextjs"],
  "postgresql": ["postgres", "postgresql"],
  "google cloud": ["gcp", "google cloud platform"],
  "amazon web services": ["aws"],
  "rest apis": ["rest api", "restful api", "restful apis"],
  "user research": ["ux research"],
  "product design": ["ux design", "user experience design"],
};

function hasPhrase(text: string, phrase: string): boolean {
  const normalized = text.toLowerCase();
  const terms = [phrase, ...(aliases[phrase.toLowerCase()] ?? [])];
  return terms.some((term) => {
    const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, "i").test(normalized);
  });
}

const normalizedWords = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").trim().split(/\s+/).filter((word) => word.length > 2);

function roleMatches(role: string, title: string): boolean {
  if (hasPhrase(title, role)) return true;
  const terms = normalizedWords(role);
  if (!terms.length) return false;
  const titleWords = new Set(normalizedWords(title));
  return terms.filter((word) => titleWords.has(word)).length / terms.length >= 0.6;
}

function requiredSkills(job: JobListing): string[] {
  const searchable = `${job.title}\n${job.description}`;
  return knownSkills.filter((skill) => hasPhrase(searchable, skill));
}

function experienceRequirement(text: string): number | null {
  const match = text.match(/(\d{1,2})\s*\+?\s*(?:to\s+\d+\s*)?(?:years?|yrs?)\s+(?:of\s+)?(?:relevant\s+)?experience/i);
  return match ? Number(match[1]) : null;
}

export function matchJob(profile: CareerProfile, job: JobListing): MatchedJob {
  const required = requiredSkills(job);
  const matchedSkills = profile.skills.filter((skill) =>
    hasPhrase(`${job.title}\n${job.description}`, skill));
  const missingSkills = required.filter((skill) =>
    !profile.skills.some((candidate) => hasPhrase(candidate, skill) || hasPhrase(skill, candidate)));
  const roles = [...new Set([...profile.preferredRoles, ...profile.jobTitles, profile.headline].filter(Boolean))];
  const relevantPreviousTitles = profile.previousPositions.filter((title) => roleMatches(title, job.title));
  const roleMatch = roles.some((role) => roleMatches(role, job.title));
  const yearsRequired = experienceRequirement(job.description);
  const experienceMatch = yearsRequired === null || profile.yearsExperience === null
    ? null
    : profile.yearsExperience >= yearsRequired;
  const hasLocationPreference = Boolean(profile.location.trim());
  const locationMatch = !hasLocationPreference || job.location.toLowerCase().includes(profile.location.toLowerCase());
  const remoteMatch = profile.workMode === "any" ||
    profile.workMode === "remote" && /\bremote\b/i.test(`${job.location} ${job.description}`) ||
    profile.workMode === "hybrid" && /\bhybrid\b/i.test(`${job.location} ${job.description}`) ||
    profile.workMode === "onsite" && /\b(on[- ]site|in[- ]office)\b/i.test(`${job.location} ${job.description}`);

  let score = 0;
  let availableWeight = 0;
  if (profile.skills.length) {
    score += matchedSkills.length / profile.skills.length * 50;
    availableWeight += 50;
  }
  if (roles.length) {
    score += (roleMatch ? 1 : relevantPreviousTitles.length ? 0.6 : 0) * 25;
    availableWeight += 25;
  }
  if (experienceMatch !== null) {
    score += (experienceMatch ? 1 : 0) * 15;
    availableWeight += 15;
  }
  if (hasLocationPreference) {
    score += (locationMatch ? 1 : 0) * 5;
    availableWeight += 5;
  }
  if (profile.workMode !== "any") {
    score += (remoteMatch ? 1 : 0) * 5;
    availableWeight += 5;
  }
  const compatibility = availableWeight ? Math.round(score / availableWeight * 100) : 0;
  const reasons = [
    matchedSkills.length
      ? `Matches ${matchedSkills.slice(0, 5).join(", ")}`
      : "Review the description for required skills not listed in your profile",
    roleMatch
      ? "The job title aligns with your preferred roles"
      : relevantPreviousTitles.length
        ? `Related to your previous role${relevantPreviousTitles.length > 1 ? "s" : ""}`
        : "The job title does not closely match your preferred or previous roles",
  ];
  if (experienceMatch !== null) {
    reasons.push(experienceMatch
      ? `Your ${profile.yearsExperience} years of experience meets the stated ${yearsRequired}+ years`
      : `The listing asks for ${yearsRequired}+ years; your profile lists ${profile.yearsExperience}`);
  } else if (yearsRequired !== null) {
    reasons.push(`The listing asks for ${yearsRequired}+ years; add your experience duration to compare`);
  } else {
    reasons.push("No explicit years-of-experience requirement was detected");
  }
  const improvementTips = missingSkills.length
    ? [`Build evidence for ${missingSkills.slice(0, 4).join(", ")} before applying`]
    : matchedSkills.length
      ? ["Tailor your resume summary and achievements to this job description"]
      : ["Add relevant skills and achievements to your profile before applying"];

  return {
    ...job,
    compatibility: Math.max(0, Math.min(100, compatibility)),
    matchedSkills,
    missingSkills,
    experienceMatch,
    relevantPreviousTitles,
    reasons,
    improvementTips,
  };
}
