const STOP_WORDS = new Set(
  "a about above after all also an and any are as at be been being but by can could do does for from had has have how if in into is it its may more must new no not of on or our out over per should so such than that the their then there these they this those to up us use used using was we were what when where which while who will with within would you your able across including etc strong experience years year work working team teams role roles ability required preferred plus need needs looking seeking join".split(" "),
);

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

export type AtsResult = {
  /** null when no job description was supplied, because a match score needs one. */
  score: number | null;
  matched: string[];
  missing: string[];
  findings: string[];
};

const hasWord = (haystack: string, word: string) =>
  new RegExp(`(^|[^a-z0-9+#])${escapeRegExp(word)}($|[^a-z0-9+#])`).test(haystack);

/** Transparent heuristic: share of job-description keywords found as whole words in the resume. */
export function analyzeResume(resumeText: string, jobText: string): AtsResult {
  const resume = resumeText.toLowerCase();
  const findings: string[] = [];

  if (!/[^\s@]+@[^\s@]+\.[^\s@]+/.test(resumeText)) findings.push("No email address found in the resume text.");
  if (!/\b(experience|employment|work history)\b/i.test(resumeText)) findings.push("No standard 'Experience' section label found.");
  if (!/\beducation\b/i.test(resumeText)) findings.push("No standard 'Education' section label found.");
  if (!/\bskills?\b/i.test(resumeText)) findings.push("No standard 'Skills' section label found.");
  if (!/\d/.test(resumeText)) findings.push("No numbers found. Add measurable outcomes where they are true.");

  const keywords = extractKeywords(jobText);
  if (keywords.length === 0) return { score: null, matched: [], missing: [], findings };

  const matched = keywords.filter((word) => hasWord(resume, word));
  const missing = keywords.filter((word) => !hasWord(resume, word));
  return { score: Math.round((matched.length / keywords.length) * 100), matched, missing, findings };
}
