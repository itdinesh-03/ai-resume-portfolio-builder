import { parseEntries, parseSkills, type Profile } from "@/lib/resume/profile";

export type WorkMode = "any" | "remote" | "hybrid" | "onsite";
export type JobStatus =
  | "interested"
  | "saved"
  | "applied"
  | "interview"
  | "shortlisted"
  | "rejected"
  | "offer_received";

export type CareerProfile = {
  headline: string;
  skills: string[];
  softSkills: string[];
  jobTitles: string[];
  yearsExperience: number | null;
  previousPositions: string[];
  education: string[];
  projects: string[];
  certifications: string[];
  preferredRoles: string[];
  location: string;
  workMode: WorkMode;
  employmentTypes: string[];
  minSalary: number | null;
  maxSalary: number | null;
};

export type JobFilters = {
  title: string;
  skills: string[];
  experienceLevel: string;
  minSalary: number | null;
  maxSalary: number | null;
  location: string;
  workMode: WorkMode;
  employmentType: string;
  company: string;
  source: string;
  postedWithin: number | null;
};

export type JobListing = {
  id: string;
  source: string;
  title: string;
  company: string;
  location: string;
  description: string;
  url: string;
  postedAt: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  employmentType: string;
};

export type MatchedJob = JobListing & {
  compatibility: number;
  matchedSkills: string[];
  missingSkills: string[];
  experienceMatch: boolean | null;
  relevantPreviousTitles: string[];
  reasons: string[];
  improvementTips: string[];
};

const emptyCareerProfile: CareerProfile = {
  headline: "",
  skills: [],
  softSkills: [],
  jobTitles: [],
  yearsExperience: null,
  previousPositions: [],
  education: [],
  projects: [],
  certifications: [],
  preferredRoles: [],
  location: "",
  workMode: "any",
  employmentTypes: [],
  minSalary: null,
  maxSalary: null,
};

const validModes: WorkMode[] = ["any", "remote", "hybrid", "onsite"];

function cleanList(value: unknown, maxItems = 40): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 160))
    .filter(Boolean))].slice(0, maxItems);
}

function cleanNumber(value: unknown, max: number): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max
    ? Math.round(value)
    : null;
}

export function normalizeCareerProfile(value: unknown): CareerProfile {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return { ...emptyCareerProfile };
  const record = value as Record<string, unknown>;
  const mode = validModes.includes(record.workMode as WorkMode) ? record.workMode as WorkMode : "any";
  return {
    headline: typeof record.headline === "string" ? record.headline.trim().slice(0, 200) : "",
    skills: cleanList(record.skills),
    softSkills: cleanList(record.softSkills),
    jobTitles: cleanList(record.jobTitles),
    yearsExperience: cleanNumber(record.yearsExperience, 80),
    previousPositions: cleanList(record.previousPositions),
    education: cleanList(record.education),
    projects: cleanList(record.projects),
    certifications: cleanList(record.certifications),
    preferredRoles: cleanList(record.preferredRoles, 20),
    location: typeof record.location === "string" ? record.location.trim().slice(0, 200) : "",
    workMode: mode,
    employmentTypes: cleanList(record.employmentTypes, 10),
    minSalary: cleanNumber(record.minSalary, 10_000_000),
    maxSalary: cleanNumber(record.maxSalary, 10_000_000),
  };
}

export function careerProfileFromResume(
  source: Partial<Profile>,
  current?: CareerProfile,
): CareerProfile {
  const profile = { ...emptyCareerProfile, ...current };
  const headline = typeof source.headline === "string" ? source.headline.trim().slice(0, 200) : "";
  const entryHeadings = (value: unknown) =>
    typeof value === "string" ? parseEntries(value).map(({ heading }) => heading).slice(0, 40) : [];
  return normalizeCareerProfile({
    ...profile,
    headline: headline || profile.headline,
    skills: typeof source.skills === "string" ? parseSkills(source.skills) : profile.skills,
    jobTitles: profile.jobTitles.length ? profile.jobTitles : headline ? [headline] : [],
    previousPositions: entryHeadings(source.experience).length
      ? entryHeadings(source.experience)
      : profile.previousPositions,
    education: entryHeadings(source.education).length ? entryHeadings(source.education) : profile.education,
    projects: entryHeadings(source.projects).length ? entryHeadings(source.projects) : profile.projects,
    preferredRoles: profile.preferredRoles.length ? profile.preferredRoles : headline ? [headline] : [],
    location: typeof source.location === "string" && source.location.trim()
      ? source.location.trim()
      : profile.location,
  });
}

export function normalizeJobListing(value: unknown): JobListing | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.source !== "string" ||
    typeof record.title !== "string" ||
    typeof record.url !== "string"
  ) return null;
  let url: URL;
  try {
    url = new URL(record.url);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const text = (input: unknown, max = 500) => typeof input === "string" ? input.trim().slice(0, max) : "";
  return {
    id: record.id.slice(0, 300),
    source: text(record.source, 80),
    title: text(record.title, 300),
    company: text(record.company, 200),
    location: text(record.location, 200),
    description: text(record.description, 12_000),
    url: url.toString(),
    postedAt: typeof record.postedAt === "string" ? record.postedAt.slice(0, 80) : null,
    salaryMin: cleanNumber(record.salaryMin, 10_000_000),
    salaryMax: cleanNumber(record.salaryMax, 10_000_000),
    employmentType: text(record.employmentType, 100),
  };
}

export function parseListField(value: string): string[] {
  return [...new Set(value.split(/[,\n;]/).map((part) => part.trim()).filter(Boolean))].slice(0, 40);
}
