import { createHash } from "node:crypto";
import { getCurrentSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { matchJob } from "@/lib/adzuna-jobs/matching";
import { JobProviderError, jobSearchProviders } from "@/lib/adzuna-jobs/providers";
import { normalizeCareerProfile, type JobFilters, type WorkMode } from "@/lib/adzuna-jobs/types";

const MAX_BODY_BYTES = 12_000;
const MAX_POST_AGE_DAYS = 15;
const workModes: WorkMode[] = ["any", "remote", "hybrid", "onsite"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function parseFilters(value: unknown): JobFilters | null {
  if (!isRecord(value)) return null;
  const stringValue = (key: string, maxLength: number): string | null => {
    const field = value[key];
    return field === undefined || field === "" ? "" : typeof field === "string" && field.length <= maxLength
      ? field.trim()
      : null;
  };
  const numericValue = (key: string, max: number): number | null | undefined => {
    const field = value[key];
    if (field === undefined || field === "" || field === null) return null;
    const number = typeof field === "number" ? field : typeof field === "string" ? Number(field) : NaN;
    return Number.isFinite(number) && number >= 0 && number <= max ? Math.round(number) : undefined;
  };
  const title = stringValue("title", 200);
  const experienceLevel = stringValue("experienceLevel", 60);
  const location = stringValue("location", 200);
  const employmentType = stringValue("employmentType", 40);
  const company = stringValue("company", 200);
  const source = stringValue("source", 40);
  const rawMode = value.workMode === undefined ? "any" : value.workMode;
  const minSalary = numericValue("minSalary", 10_000_000);
  const maxSalary = numericValue("maxSalary", 10_000_000);
  const postedWithin = numericValue("postedWithin", 365);
  const skills = value.skills === undefined ? [] : value.skills;
  if (
    title === null || experienceLevel === null || location === null || employmentType === null ||
    company === null || source === null || !workModes.includes(rawMode as WorkMode) ||
    minSalary === undefined || maxSalary === undefined || postedWithin === undefined ||
    (minSalary !== null && maxSalary !== null && minSalary > maxSalary) ||
    !Array.isArray(skills) || skills.length > 30 ||
    skills.some((skill) => typeof skill !== "string" || skill.length > 100)
  ) return null;
  return {
    title,
    skills: [...new Set((skills as string[]).map((skill) => skill.trim()).filter(Boolean))],
    experienceLevel,
    minSalary,
    maxSalary,
    location,
    workMode: rawMode as WorkMode,
    employmentType,
    company,
    source,
    postedWithin,
  };
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Search filters are too large." }, { status: 413 });
  }
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Could not read search filters." }, { status: 400 });
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Search filters are too large." }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }
  if (!isRecord(body)) return Response.json({ error: "Search filters are invalid." }, { status: 400 });

  const filters = parseFilters(body.filters);
  const page = body.page === undefined ? 1 : Number(body.page);
  if (!filters || !Number.isInteger(page) || page < 1 || page > 100) {
    return Response.json({ error: "Provide valid filters and a page number between 1 and 100." }, { status: 400 });
  }
  try {
    const storedProfile = await db.query(
      "select profile from career_profiles where user_id = $1",
      [session.user.id],
    );
    if (!storedProfile.rows[0]) {
      return Response.json({ error: "Analyze and save your career profile before searching for jobs." }, { status: 409 });
    }
    const profile = normalizeCareerProfile(storedProfile.rows[0].profile);
    const providerId = filters.source && filters.source !== "all" ? filters.source.toLowerCase() : "adzuna";
    const provider = jobSearchProviders[providerId];
    if (!provider) {
      return Response.json({ error: `Job source "${filters.source}" is not configured.` }, { status: 400 });
    }

    const effectiveFilters = {
      ...filters,
      postedWithin: MAX_POST_AGE_DAYS,
      title: filters.title || profile.preferredRoles[0] || profile.jobTitles[0] || profile.headline,
      skills: filters.skills.length ? filters.skills : profile.skills.slice(0, 8),
      location: filters.location || profile.location,
    };
    const pageSize = 10;
    const cacheKey = createHash("sha256")
      .update(JSON.stringify({ provider: providerId, country: process.env.ADZUNA_COUNTRY ?? "in", filters: effectiveFilters, page }))
      .digest("hex");
    const cached = await db.query(
      "select results from job_search_cache where cache_key = $1 and expires_at > now()",
      [cacheKey],
    );
    let result: { jobs: Awaited<ReturnType<typeof provider.search>>["jobs"]; hasMore: boolean };
    if (cached.rows[0]?.results) {
      result = typeof cached.rows[0].results === "string"
        ? JSON.parse(cached.rows[0].results)
        : cached.rows[0].results;
    } else {
      result = await provider.search(effectiveFilters, page, pageSize);
      await db.query(
        `insert into job_search_cache (cache_key, results, expires_at)
         values ($1, $2::jsonb, now() + interval '15 minutes')
         on conflict (cache_key) do update set results = excluded.results, expires_at = excluded.expires_at`,
        [cacheKey, JSON.stringify(result)],
      );
      await db.query("delete from job_search_cache where expires_at < now()");
    }

    const unique = new Map<string, (typeof result.jobs)[number]>();
    const now = Date.now();
    const oldestAllowedPost = now - MAX_POST_AGE_DAYS * 24 * 60 * 60 * 1000;
    for (const job of result.jobs) {
      const postedAt = job.postedAt ? Date.parse(job.postedAt) : NaN;
      if (!Number.isFinite(postedAt) || postedAt < oldestAllowedPost || postedAt > now) continue;
      const normalizedUrl = job.url.split("?")[0].replace(/\/+$/, "").toLowerCase();
      const key = normalizedUrl || `${job.source}:${job.id}`;
      if (!unique.has(key)) unique.set(key, job);
    }
    const jobs = [...unique.values()]
      .map((job) => matchJob(profile, job))
      .sort((a, b) => b.compatibility - a.compatibility);
    return Response.json(
      { jobs, page, pageSize, hasMore: result.hasMore, source: provider.id },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof JobProviderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Job search failed:", error);
    return Response.json({ error: "Could not search jobs right now. Please try again." }, { status: 503 });
  }
}
