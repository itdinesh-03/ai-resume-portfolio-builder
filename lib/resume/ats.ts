const STOP_WORDS = new Set(
  "a about above after all also an and any are as at be been being but by can could do does for from had has have how if in into is it its may more must new no not of on or our out over per should so such than that the their then there these they this those to up us use used using was we were what when where which while who will with within would you your able across including etc strong experience years year work working team teams role roles ability required preferred plus need needs looking seeking join".split(" "),
);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const SYNONYMS: Record<string, string[]> = {
  js: ["javascript", "ecmascript"],
  ts: ["typescript"],
  node: ["nodejs", "node.js"],
  react: ["reactjs", "react.js"],
  k8s: ["kubernetes"],
  aws: ["amazon web services"],
  gcp: ["google cloud platform", "google cloud"],
  ml: ["machine learning"],
  ai: ["artificial intelligence"],
  "ci/cd": ["continuous integration", "continuous deployment", "continuous delivery"],
  db: ["database"],
  postgres: ["postgresql"],
  mongo: ["mongodb"],
  oop: ["object oriented programming", "object-oriented"],
  rest: ["restful", "rest api", "restful api"],
};

const ACTION_VERBS = new Set(
  "achieved architected automated built collaborated configured created decreased delivered deployed designed developed drove enhanced engineered established executed implemented improved increased integrated launched led managed mentored migrated optimized orchestrated reduced refactored resolved scaled shipped spearheaded streamlined transformed".split(" "),
);

const WEAK_PHRASES = [
  "responsible for", "worked on", "helped with", "duties included", "tasked with",
  "assisted in", "involved in", "participated in", "familiar with", "hard worker",
  "team player", "go-getter", "results-driven", "self-motivated", "detail-oriented",
  "think outside the box", "synergy",
];

const RED_FLAG_PHRASES = [
  "curriculum vitae", "references available upon request", "rockstar", "ninja",
  "guru", "wizard", "hard-working", "passionate", "date of birth", "marital status",
];

export type AtsIssue = {
  rule: string;
  severity: "critical" | "high" | "medium" | "low";
  message: string;
  suggestion: string;
};

export type AtsBreakdown = {
  format: number;
  contact: number;
  sections: number;
  keywords: number;
  experience: number;
  bullets: number;
  skills: number;
  length: number;
  spelling: number;
};

export type AtsResult = {
  /** null until a job description is supplied. */
  score: number | null;
  grade: "Excellent" | "Good" | "Needs Work" | "Poor" | null;
  breakdown: AtsBreakdown;
  matched: string[];
  missing: string[];
  findings: string[];
  issues: AtsIssue[];
};

const hasWord = (haystack: string, word: string) =>
  new RegExp(`(^|[^a-z0-9+#])${escapeRegExp(word.toLowerCase())}($|[^a-z0-9+#])`).test(haystack);

const hasPhrase = (text: string, phrase: string) =>
  text.toLowerCase().includes(phrase.toLowerCase());

const sectionHeadingPattern = (headings: string[]) => {
  const flexibleHeading = (heading: string) =>
    [...heading.toLowerCase()]
      .map((character) => {
        if (/[a-z0-9]/.test(character)) return `${character}\\s*`;
        if (/\s/.test(character)) return "\\s+";
        return escapeRegExp(character);
      })
      .join("");

  return new RegExp(
    `(^|[^a-z])(?:${headings.map(flexibleHeading).join("|")})(?=$|[^a-z])`,
    "i",
  );
};

const SECTION_HEADINGS = {
  experience: sectionHeadingPattern([
    "experience",
    "work experience",
    "professional experience",
    "employment history",
    "work history",
  ]),
  education: sectionHeadingPattern([
    "education",
    "academic background",
    "qualifications",
    "academic qualifications",
  ]),
  skills: sectionHeadingPattern([
    "skills",
    "technical skills",
    "core competencies",
    "key skills",
    "skills & tools",
  ]),
  summary: sectionHeadingPattern([
    "summary",
    "professional summary",
    "profile",
    "objective",
    "career objective",
  ]),
  projects: sectionHeadingPattern([
    "projects",
    "personal projects",
    "academic projects",
  ]),
};

export function detectResumeSections(text: string) {
  const normalizedText = text.normalize("NFKC").replace(/[\u200b-\u200d\ufeff]/gi, "");
  return {
    experience: SECTION_HEADINGS.experience.test(normalizedText),
    education: SECTION_HEADINGS.education.test(normalizedText),
    skills: SECTION_HEADINGS.skills.test(normalizedText),
    summary: SECTION_HEADINGS.summary.test(normalizedText),
    projects: SECTION_HEADINGS.projects.test(normalizedText),
  };
}

export function extractKeywords(text: string, limit = 40): string[] {
  const words = text.toLowerCase().match(/[a-z][a-z0-9+#.\-/]*[a-z0-9+#]|[a-z]/g) ?? [];
  const counts = new Map<string, number>();
  for (const word of words) {
    if (word.length < 3 || STOP_WORDS.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

function gradeFor(score: number): AtsResult["grade"] {
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Good";
  if (score >= 60) return "Needs Work";
  return "Poor";
}

/** Transparent heuristic based on the ATS rules in ats-resume-checker-rules.md. */
export function analyzeResume(resumeText: string, jobText: string): AtsResult {
  const resume = resumeText.toLowerCase();
  const originalLines = resumeText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const issues: AtsIssue[] = [];
  const addIssue = (rule: string, severity: AtsIssue["severity"], message: string, suggestion: string) =>
    issues.push({ rule, severity, message, suggestion });

  const breakdown: AtsBreakdown = {
    format: 15,
    contact: 10,
    sections: 15,
    keywords: 0,
    experience: 10,
    bullets: 10,
    skills: 5,
    length: 5,
    spelling: 5,
  };

  // Format / parsability checks available from pasted plain text.
  if (resumeText.trim().length < 200) {
    breakdown.format -= 10;
    addIssue("F2", "critical", "Very little resume text was detected.", "Use text from a text-based PDF or DOCX; avoid scanned or image-only files.");
  }
  if (/�|\u200b/.test(resumeText)) {
    breakdown.format -= 3;
    addIssue("G5", "medium", "Special parsing characters were found.", "Remove replacement characters, zero-width spaces, and unusual symbols.");
  }
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(resumeText)) {
    breakdown.format -= 2;
    addIssue("F13", "medium", "Emoji or decorative Unicode may break parsing.", "Replace icons and emojis with plain text.");
  }

  // Contact information.
  const email = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(resumeText);
  const phone = /(\+?\d{1,3}[\s-]?)?(\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,6}/.test(resumeText);
  const linkedIn = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]+\/?/i.test(resumeText);
  const location = /\b[A-Z][a-z]+(?:[\s,]+[A-Z][a-z]+)*(?:,\s*[A-Z]{2}|,\s*[A-Z][a-z]+(?:\s[A-Z][a-z]+)*)\b/.test(resumeText);
  if (!email) {
    breakdown.contact -= 4;
    addIssue("C2", "critical", "A valid email address was not found.", "Add a professional email address near the top of the resume.");
  }
  if (!phone) {
    breakdown.contact -= 3;
    addIssue("C3", "high", "A phone number was not found.", "Add an international-friendly phone number near the top.");
  }
  if (!linkedIn) {
    breakdown.contact -= 1;
    addIssue("C5", "low", "A LinkedIn URL was not found.", "Add the full LinkedIn profile URL if it is relevant.");
  }
  if (!location) {
    breakdown.contact -= 1;
    addIssue("C4", "low", "A city or location was not detected.", "Add a City, State/Country location; a full street address is not needed.");
  }
  const firstLineWords = (originalLines[0] ?? "").replace(/[^\p{L}\s]/gu, "").trim().split(/\s+/).filter(Boolean);
  if (firstLineWords.length < 2 || firstLineWords.length > 5) {
    breakdown.contact -= 1;
    addIssue("C1", "high", "The name at the top could not be identified.", "Place a two-to-four-word full name on the first line.");
  }
  const unprofessionalEmail = /(?:cooldude|sexy|hotboy|party|cutie)\d*@/i.test(resumeText);
  if (unprofessionalEmail) {
    breakdown.contact -= 1;
    addIssue("C7", "medium", "The email address may be unprofessional.", "Use a name-based email address.");
  }

  // Section structure.
  const headingText = originalLines.join("\n");
  const detectedSections = detectResumeSections(resumeText);
  const { experience, education, skills, summary } = detectedSections;
  if (!experience) {
    breakdown.sections -= 5;
    addIssue("S1", "critical", "No standard Experience section was found.", "Use a clear 'Experience' or 'Work Experience' heading.");
  }
  if (!education) {
    breakdown.sections -= 4;
    addIssue("S1", "critical", "No standard Education section was found.", "Use a clear 'Education' heading.");
  }
  if (!skills) {
    breakdown.sections -= 4;
    addIssue("S1", "critical", "No standard Skills section was found.", "Use a clear 'Skills' or 'Technical Skills' heading.");
  }
  if (!summary) {
    breakdown.sections -= 1;
    addIssue("S1", "low", "No standard Summary or Profile section was found.", "Add a 30-60 word professional summary.");
  }
  if (/\*\*\*?\s*(?:skills|experience|education)\b|\b(?:skills|experience|education)\s*\*\*\*?/i.test(headingText)) {
    breakdown.sections -= 1;
    addIssue("S2", "medium", "Decorative characters were found around a section heading.", "Use plain Title Case or ALL CAPS headings.");
  }

  // Experience and dates.
  const dateRanges = resumeText.match(/(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[a-z]*\.?\s+\d{4}\s*[-–—to]+\s*(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[a-z]*\.?\s+\d{4}|Present|Current|Now)|\d{1,2}\/\d{4}\s*[-–—to]+\s*(?:\d{1,2}\/\d{4}|Present|Current)|\b(?:19|20)\d{2}\s*[-–—to]+\s*(?:(?:19|20)\d{2}|Present|Current)\b/gi) ?? [];
  if (experience && dateRanges.length === 0) {
    breakdown.experience -= 5;
    addIssue("E1", "high", "Role date ranges were not detected.", "Add consistent dates such as 'MMM YYYY - Present' for each role.");
  }
  if (/\b(?:19|20)\d{2}\b/g.test(resumeText)) {
    const years = [...resumeText.matchAll(/\b(?:19|20)\d{2}\b/g)].map((match) => Number(match[0]));
    const reversed = years.some((year, index) => index > 0 && year > years[index - 1]);
    if (reversed) {
      breakdown.experience -= 2;
      addIssue("E5", "medium", "Dates may not be in reverse-chronological order.", "List the latest role first and older roles afterward.");
    }
  }
  if (!/\b(?:present|current|now)\b/i.test(resumeText) && dateRanges.length > 0) {
    breakdown.experience -= 1;
  }

  // Bullets and action/metric quality.
  const bulletLines = originalLines
    .filter((line) => /^[•\-*·]\s*/.test(line))
    .map((line) => line.replace(/^[•\-*·]\s*/, "").trim());
  if (bulletLines.length > 0) {
    let actionCount = 0;
    let metricCount = 0;
    let weakCount = 0;
    let firstPersonCount = 0;
    for (const bullet of bulletLines) {
      const firstWord = bullet.toLowerCase().match(/[a-z][a-z-]*/)?.[0] ?? "";
      if (ACTION_VERBS.has(firstWord)) actionCount++;
      if (/(\d+(?:\.\d+)?\s?(?:%|x|k|K|M|B|\+))|(?:[$₹€£]\s?\d[\d,.]*)|\b\d{2,}\b/.test(bullet)) metricCount++;
      if (WEAK_PHRASES.some((phrase) => bullet.toLowerCase().includes(phrase))) weakCount++;
      if (/\b(?:i|my|me|we|our|us)\b/i.test(bullet)) firstPersonCount++;
    }
    const actionRatio = actionCount / bulletLines.length;
    const metricRatio = metricCount / bulletLines.length;
    const weakRatio = weakCount / bulletLines.length;
    breakdown.bullets = Math.round((4 * actionRatio + 4 * metricRatio + 2 * (1 - weakRatio) - Math.min(2, firstPersonCount)) * 10) / 10;
    if (actionRatio < 0.7) addIssue("B1", "medium", "Many bullets do not start with strong action verbs.", "Start bullets with verbs such as Built, Improved, Led, Automated, or Delivered.");
    if (metricRatio < 0.5) addIssue("B2", "high", "Most bullets lack measurable results.", "Add true metrics such as percentages, revenue, users, uptime, or time saved.");
    if (weakCount > 0) addIssue("B7", "medium", "Weak or filler phrases were found.", "Replace phrases like 'responsible for' and 'worked on' with action-and-result wording.");
    if (firstPersonCount > 0) addIssue("B6", "low", "First-person pronouns were found in bullet text.", "Use concise phrases without I, me, my, we, or our.");
  } else {
    breakdown.bullets = 2;
    addIssue("B1", "high", "No standard bulleted experience entries were detected.", "Use •, -, or * bullet characters with action-and-result statements.");
  }
  breakdown.bullets = Math.max(0, Math.min(10, breakdown.bullets));

  // Skills section and count.
  const skillsMatch = resumeText.match(/(?:skills|technical skills|core competencies|key skills|skills & tools)[^]*?(?=\n[A-Z][A-Z ]{2,}\n|\n(?:experience|education|projects|certifications|awards)\b|$)/i);
  const skillsText = skillsMatch?.[0] ?? "";
  const skillsCount = new Set(skillsText
    .replace(/(?:skills|technical skills|core competencies|key skills|skills & tools)\s*:*/gi, "")
    .split(/[,\n;|]/)
    .map((item) => item.replace(/^[•\-*]\s*/, "").trim())
    .filter((item) => item.length > 1)).size;
  if (!skills) {
    breakdown.skills = 0;
  } else if (skillsCount < 8) {
    breakdown.skills = 3;
    addIssue("SK4", "medium", "Fewer than 8 listed skills were detected.", "List 8-25 relevant hard and role-specific skills.");
  } else if (skillsCount > 25) {
    breakdown.skills = 3;
    addIssue("SK4", "medium", "More than 25 skills may look like keyword stuffing.", "Keep 8-25 highly relevant skills.");
  }
  if (!/[,:|]/.test(skillsText) && skillsCount > 0) {
    breakdown.skills = Math.min(breakdown.skills, 4);
  }

  // Length and summary readability.
  const wordCount = resumeText.match(/\b[\w+#./-]+\b/g)?.length ?? 0;
  if (wordCount < 400) {
    breakdown.length -= 2;
    addIssue("L2", "medium", "The resume is under 400 words.", "Add specific achievements and relevant detail if they are truthful.");
  } else if (wordCount > 1000) {
    breakdown.length -= 2;
    addIssue("L2", "medium", "The resume is over 1000 words.", "Trim older or low-relevance detail, aiming for 400-1000 words.");
  }
  const summaryMatch = resumeText.match(/(?:summary|professional summary|profile|objective)[\s:\n]*([\s\S]{20,600}?)(?=\n\s*(?:experience|work experience|professional experience|employment history|skills|technical skills|education|projects)\b|$)/i);
  if (summaryMatch) {
    const summaryWords = summaryMatch[1].trim().split(/\s+/).length;
    if (summaryWords < 30 || summaryWords > 60) {
      breakdown.length -= 1;
      addIssue("L5", "low", "The summary is outside the suggested 30-60 word range.", "Write 2-4 lines covering role, years of experience, core skills, and one achievement.");
    }
  }

  // Spelling / grammar / consistency heuristics.
  for (const phrase of RED_FLAG_PHRASES) {
    if (hasPhrase(resumeText, phrase)) {
      breakdown.spelling -= 1;
      addIssue("G1", "medium", `A red-flag phrase was found: "${phrase}".`, "Remove clichés, subjective claims, or unnecessary personal terminology.");
    }
  }
  if (/(?:^|\n)[^\n]{180,}(?:\n|$)/.test(resumeText)) {
    breakdown.spelling -= 1;
    addIssue("L7", "medium", "A dense paragraph line may hurt readability.", "Use short bullet points and ample white space.");
  }
  if (/[“”]/.test(resumeText) && !/[“”]/.test(resumeText.replace(/[“”]/g, ""))) {
    // Smart quotes are valid and do not necessarily harm parsing.
  }
  breakdown.format = Math.max(0, Math.min(15, breakdown.format));
  breakdown.contact = Math.max(0, Math.min(10, breakdown.contact));
  breakdown.sections = Math.max(0, Math.min(15, breakdown.sections));
  breakdown.experience = Math.max(0, Math.min(10, breakdown.experience));
  breakdown.skills = Math.max(0, Math.min(5, breakdown.skills));
  breakdown.length = Math.max(0, Math.min(5, breakdown.length));
  breakdown.spelling = Math.max(0, breakdown.spelling);

  const keywordEntries = extractKeywords(jobText, 40).map((word) => {
    const requiredContext = jobText
      .split(/[.!?\n;]/)
      .some((sentence) => /\b(?:required|must have|mandatory)\b/i.test(sentence) && hasWord(sentence.toLowerCase(), word));
    return { word, weight: requiredContext ? 2 : 1 };
  });
  let matched: string[] = [];
  let missing: string[] = [];

  if (jobText.trim()) {
    let weightedMatch = 0;
    let weightedTotal = 0;
    for (const entry of keywordEntries) {
      const aliases = [entry.word, ...(SYNONYMS[entry.word] ?? [])];
      const found = aliases.some((alias) => hasWord(resume, alias));
      weightedTotal += entry.weight;
      if (found) {
        matched.push(entry.word);
        weightedMatch += entry.weight;
      } else {
        missing.push(entry.word);
      }
    }
    breakdown.keywords = Math.round((weightedMatch / Math.max(weightedTotal, 1)) * 25 * 10) / 10;

    // Increase context quality in the report without creating hidden keyword stuffing.
    const experienceContext = /\b(?:experience|work experience|professional experience|employment history|work history)\b[\s\S]*?(?:\b(?:education|skills)\b|$)/i.exec(resumeText)?.[0] ?? resumeText;
    const unmatchedInExperience = matched.filter((word) => !hasWord(experienceContext.toLowerCase(), word));
    if (matched.length > 0 && unmatchedInExperience.length > matched.length * 0.5) {
      addIssue("K3", "medium", "Most matched keywords appear outside the Experience section.", "Place relevant terms naturally in role bullets, not only in the Skills list.");
    }
  }

  const categoryScore = breakdown.format + breakdown.contact + breakdown.sections +
    breakdown.keywords + breakdown.experience + breakdown.bullets + breakdown.skills +
    breakdown.length + breakdown.spelling;
  const keywordScoreIsReady = Boolean(jobText.trim() && keywordEntries.length > 0);
  const score = keywordScoreIsReady ? Math.round(categoryScore) : null;

  if (!jobText.trim()) {
    matched = [];
    missing = [];
  }

  const findings = issues.map((issue) => `${issue.rule}: ${issue.message} ${issue.suggestion}`);
  return {
    score,
    grade: score === null ? null : gradeFor(score),
    breakdown,
    matched,
    missing,
    findings,
    issues,
  };
}
