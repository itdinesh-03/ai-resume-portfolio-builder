import "server-only";

import { db } from "@/lib/db";
import { isValidProfilePhoto } from "@/lib/resume/profile";
import { isTemplateKey } from "@/lib/resume/templates";
import type {
  PortfolioConfig,
  PortfolioVisibility,
  PublishedPortfolio,
  PublicProfile,
  PublicResume,
} from "./types";

const MAX_STORED_RESUMES = 20;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readString = (
  record: Record<string, unknown>,
  key: string,
  maxLength: number,
): string | null => {
  const value = record[key];
  return typeof value === "string" && value.length <= maxLength ? value : null;
};

function readPublicProfile(value: unknown): PublicProfile | null {
  if (!isRecord(value)) return null;
  const name = readString(value, "name", 200);
  const headline = readString(value, "headline", 200);
  const summary = readString(value, "summary", 12_000);
  const experience = readString(value, "experience", 20_000);
  const projects = readString(value, "projects", 20_000);
  const education = readString(value, "education", 20_000);
  const skills = readString(value, "skills", 5_000);
  const location = readString(value, "location", 200);
  const email = readString(value, "email", 320);
  const phone = readString(value, "phone", 100);
  const website = readString(value, "website", 500);
  const linkedin = readString(value, "linkedin", 500);
  const github = readString(value, "github", 500);

  if (
    name === null || !name.trim() ||
    headline === null ||
    summary === null ||
    experience === null ||
    projects === null ||
    education === null ||
    skills === null ||
    location === null ||
    email === null ||
    phone === null ||
    website === null ||
    linkedin === null ||
    github === null
  ) {
    return null;
  }

  return {
    name,
    headline,
    summary,
    experience,
    projects,
    education,
    skills,
    location,
    email,
    phone,
    website,
    linkedin,
    github,
  };
}

function readPublicResume(value: unknown, fallback: PublicProfile): PublicResume | null {
  if (!isRecord(value) || !isRecord(value.profile)) return null;
  const id = readString(value, "id", 200);
  const title = readString(value, "title", 200);
  const targetRole = readString(value, "targetRole", 200);
  const template = value.template === undefined ? "modern" : value.template;
  const name = value.profile.name === undefined ? fallback.name : readString(value.profile, "name", 200);
  const headline = value.profile.headline === undefined ? fallback.headline : readString(value.profile, "headline", 200);
  const summary = value.profile.summary === undefined ? fallback.summary : readString(value.profile, "summary", 12_000);
  const experience = value.profile.experience === undefined ? fallback.experience : readString(value.profile, "experience", 20_000);
  const projects = value.profile.projects === undefined ? fallback.projects : readString(value.profile, "projects", 20_000);
  const education = value.profile.education === undefined ? fallback.education : readString(value.profile, "education", 20_000);
  const skills = value.profile.skills === undefined ? fallback.skills : readString(value.profile, "skills", 5_000);
  const location = value.profile.location === undefined ? fallback.location : readString(value.profile, "location", 200);
  const email = value.profile.email === undefined ? fallback.email : readString(value.profile, "email", 320);
  const phone = value.profile.phone === undefined ? fallback.phone : readString(value.profile, "phone", 100);
  const website = value.profile.website === undefined ? fallback.website : readString(value.profile, "website", 500);
  const linkedin = value.profile.linkedin === undefined ? fallback.linkedin : readString(value.profile, "linkedin", 500);
  const github = value.profile.github === undefined ? fallback.github : readString(value.profile, "github", 500);
  const photo = value.profile.photo === undefined ? "" : readString(value.profile, "photo", 2_800_000);

  if (
    id === null || !id.trim() ||
    title === null ||
    targetRole === null ||
    !isTemplateKey(template) ||
    name === null ||
    headline === null ||
    summary === null ||
    experience === null ||
    projects === null ||
    education === null ||
    skills === null ||
    location === null ||
    email === null ||
    phone === null ||
    website === null ||
    linkedin === null ||
    github === null ||
    photo === null ||
    (photo !== "" && !isValidProfilePhoto(photo))
  ) {
    return null;
  }

  return {
    id,
    title,
    targetRole,
    template,
    profile: {
      name,
      headline,
      summary,
      experience,
      projects,
      education,
      skills,
      location,
      email,
      phone,
      website,
      linkedin,
      github,
      photo,
    },
  };
}

export function normalizePortfolioConfig(value: unknown): PortfolioConfig | null {
  if (!isRecord(value) || !Array.isArray(value.resumes) || !isRecord(value.visibility)) {
    return null;
  }
  if (value.resumes.length > MAX_STORED_RESUMES) return null;

  const profile = readPublicProfile(value.profile);
  if (!profile) return null;

  const about = value.visibility.about;
  const experience = value.visibility.experience;
  const skills = value.visibility.skills;
  const projects = value.visibility.projects;
  const contact = value.visibility.contact;
  if (
    typeof about !== "boolean" ||
    typeof experience !== "boolean" ||
    typeof skills !== "boolean" ||
    typeof projects !== "boolean" ||
    typeof contact !== "boolean"
  ) return null;
  const visibility: PortfolioVisibility = { about, experience, skills, projects, contact };

  const resumes: PublicResume[] = [];
  const resumeIds = new Set<string>();
  for (const valueResume of value.resumes) {
    const resume = readPublicResume(valueResume, profile);
    if (!resume || resumeIds.has(resume.id)) return null;
    resumeIds.add(resume.id);
    resumes.push(resume);
  }

  return { profile, resumes: resumes.slice(0, 1), visibility };
}

type PortfolioRow = {
  username: string;
  published_at: Date | string;
  config: unknown;
};

function toPublishedPortfolio(row: PortfolioRow): PublishedPortfolio {
  const config = normalizePortfolioConfig(row.config);
  if (!config) throw new Error("Stored public portfolio data is invalid.");
  const publishedAt =
    row.published_at instanceof Date ? row.published_at.toISOString() : row.published_at;
  if (Number.isNaN(Date.parse(publishedAt))) {
    throw new Error("Stored public portfolio timestamp is invalid.");
  }
  return { username: row.username, publishedAt, config };
}

function createUsername(name: string, userId: string): string {
  const nameSlug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = userId.toLowerCase().replace(/[^a-z0-9]/g, "").slice(-12);
  return `${nameSlug || "portfolio"}-${suffix || "user"}`;
}

export async function getOwnedPortfolio(userId: string): Promise<PublishedPortfolio | null> {
  const result = await db.query<PortfolioRow>(
    "select username, published_at, config from public_portfolios where user_id = $1",
    [userId],
  );
  return result.rows[0] ? toPublishedPortfolio(result.rows[0]) : null;
}

export async function publishPortfolio(
  userId: string,
  config: PortfolioConfig,
): Promise<PublishedPortfolio> {
  const username = createUsername(config.profile.name, userId);
  const result = await db.query<PortfolioRow>(
    `insert into public_portfolios (user_id, username, config, published_at)
     values ($1, $2, $3::jsonb, now())
     on conflict (user_id) do update
     set config = excluded.config, published_at = now()
     returning username, published_at, config`,
    [userId, username, JSON.stringify(config)],
  );
  const row = result.rows[0];
  if (!row) throw new Error("Published portfolio was not saved.");
  return toPublishedPortfolio(row);
}

export async function getPublishedPortfolio(username: string): Promise<PublishedPortfolio | null> {
  const result = await db.query<PortfolioRow>(
    "select username, published_at, config from public_portfolios where username = $1",
    [username],
  );
  return result.rows[0] ? toPublishedPortfolio(result.rows[0]) : null;
}
