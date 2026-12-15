import type { ResumeDocument, ResumeEntry } from "./types";

export type Profile = {
  name: string;
  headline: string;
  location: string;
  email: string;
  phone: string;
  website: string;
  linkedin: string;
  github: string;
  photo: string;
  summary: string;
  experience: string;
  projects: string;
  education: string;
  skills: string;
};

export const PROFILE_KEY = "careercraft-profile";

export const defaultProfile: Profile = {
  name: "Alex Morgan",
  headline: "Senior Product Designer",
  location: "San Francisco, CA",
  email: "alex@example.com",
  phone: "",
  website: "",
  linkedin: "",
  github: "",
  photo: "",
  summary:
    "Product designer with 8 years of experience turning complex workflows into clear, measurable customer experiences.",
  experience:
    "Lead Product Designer, Northstar Labs, 2021-Present\nLed cross-functional redesigns across web and mobile.",
  projects: "",
  education: "BFA Interaction Design\nCalifornia College of the Arts",
  skills: "Product strategy, Figma, Design systems, User research, Prototyping",
};

export const PROFILE_STRENGTH_FIELDS: (keyof Profile)[] = [
  "name",
  "headline",
  "email",
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
];

export function calculateProfileStrength(profile: Profile): number {
  const completed = PROFILE_STRENGTH_FIELDS.filter((field) => profile[field].trim()).length;
  return Math.round((completed / PROFILE_STRENGTH_FIELDS.length) * 100);
}

export const isValidProfilePhoto = (value: string) =>
  /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value);

/** Merge untrusted stored data with defaults so older saved profiles keep working. */
export function normalizeProfile(input: unknown): Profile {
  const result: Profile = { ...defaultProfile };
  if (typeof input !== "object" || input === null) return result;
  const record = input as Record<string, unknown>;
  for (const key of Object.keys(defaultProfile) as (keyof Profile)[]) {
    if (typeof record[key] === "string" && (key !== "photo" || isValidProfilePhoto(record[key]))) {
      result[key] = record[key];
    }
  }
  return result;
}

export function parseStoredProfile(raw: string | null): Profile {
  if (!raw) return defaultProfile;
  try {
    return normalizeProfile(JSON.parse(raw));
  } catch {
    return defaultProfile;
  }
}

const stripBullet = (line: string) => line.replace(/^[\s\-•*·]+/, "").trim();

/**
 * Blocks are separated by blank lines. The first line of a block is its
 * heading; the remaining lines are details. A one-line block written as
 * "Heading — detail" is split into heading and detail.
 */
export function parseEntries(text: string): ResumeEntry[] {
  return text
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map(stripBullet).filter(Boolean))
    .filter((lines) => lines.length > 0)
    .map((lines) => {
      const [first, ...rest] = lines;
      if (rest.length === 0) {
        const parts = first.split(/\s[—–]\s/);
        if (parts.length > 1) return { heading: parts[0], lines: [parts.slice(1).join(" — ")] };
      }
      return { heading: first, lines: rest };
    });
}

export function parseSkills(text: string): string[] {
  const normalizedText = text
    .replace(/\r\n?/g, "\n")
    .replace(/\n(?=\s*\()/g, " ");
  const seen = new Set<string>();

  return normalizedText
    .split(/[,\n;]/)
    .map((item) => item.replace(/\s+/g, " ").trim())
    .filter((item) => {
      if (!item) return false;
      const normalizedItem = item.toLowerCase();
      if (seen.has(normalizedItem)) return false;
      seen.add(normalizedItem);
      return true;
    });
}

export function toResumeDocument(profile: Profile, overrides?: Partial<Profile>): ResumeDocument {
  const p = { ...profile, ...overrides };
  return {
    basics: {
      name: p.name.trim(),
      headline: p.headline.trim(),
      contact: [p.location, p.email, p.phone, p.website, p.linkedin, p.github].map((v) => v.trim()).filter(Boolean),
      photo: p.photo,
    },
    summary: p.summary.trim(),
    experience: parseEntries(p.experience),
    projects: parseEntries(p.projects),
    education: parseEntries(p.education),
    skills: parseSkills(p.skills),
  };
}

/** Plain-text rendering, useful for ATS review and keyword matching. */
export function toPlainText(doc: ResumeDocument): string {
  const entries = (title: string, list: ResumeEntry[]) =>
    list.length ? [`\n${title}`, ...list.flatMap((e) => [e.heading, ...e.lines.map((l) => `- ${l}`)])] : [];
  return [
    doc.basics.name,
    doc.basics.headline,
    doc.basics.contact.join(" | "),
    ...(doc.summary ? ["\nSummary", doc.summary] : []),
    ...(doc.skills.length ? ["\nSkills", doc.skills.join(", ")] : []),
    ...entries("Experience", doc.experience),
    ...entries("Projects", doc.projects),
    ...entries("Education", doc.education),
  ]
    .filter((line) => line !== undefined)
    .join("\n")
    .trim();
}

export function fileSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "resume";
}
