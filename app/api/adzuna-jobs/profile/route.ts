import { getCurrentSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  careerProfileFromResume,
  normalizeCareerProfile,
  type CareerProfile,
} from "@/lib/adzuna-jobs/types";

const MAX_BODY_BYTES = 100_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function readResumeProfile(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) return null;
  const result: Record<string, string> = {};
  for (const key of ["headline", "location", "experience", "projects", "education", "skills"] as const) {
    if (value[key] !== undefined && typeof value[key] !== "string") return null;
    if (typeof value[key] === "string") result[key] = value[key].slice(0, 20_000);
  }
  return result;
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });

  try {
    const result = await db.query(
      "select profile, updated_at from career_profiles where user_id = $1",
      [session.user.id],
    );
    return Response.json({
      profile: result.rows[0] ? normalizeCareerProfile(result.rows[0].profile) : null,
      updatedAt: result.rows[0]?.updated_at ?? null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load career matching profile:", error);
    return Response.json({ error: "Could not load your job-search profile." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Profile data is too large." }, { status: 413 });
  }
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Could not read the profile data." }, { status: 400 });
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Profile data is too large." }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }
  if (!isRecord(body)) return Response.json({ error: "Profile data is invalid." }, { status: 400 });

  const sourceResume = body.sourceResume === undefined ? null : readResumeProfile(body.sourceResume);
  if (body.sourceResume !== undefined && !sourceResume) {
    return Response.json({ error: "Resume profile fields must be text." }, { status: 400 });
  }
  if (body.profile === undefined && sourceResume === null) {
    return Response.json({ error: "Provide a matching profile or resume profile." }, { status: 400 });
  }

  try {
    let profile: CareerProfile;
    if (body.profile !== undefined) {
      profile = normalizeCareerProfile(body.profile);
    } else {
      const current = await db.query(
        "select profile from career_profiles where user_id = $1",
        [session.user.id],
      );
      profile = careerProfileFromResume(sourceResume ?? {}, current.rows[0]?.profile
        ? normalizeCareerProfile(current.rows[0].profile)
        : undefined);
    }
    if (profile.minSalary !== null && profile.maxSalary !== null && profile.minSalary > profile.maxSalary) {
      return Response.json({ error: "Minimum salary cannot exceed maximum salary." }, { status: 400 });
    }

    const result = await db.query(
      `insert into career_profiles (user_id, profile, updated_at)
       values ($1, $2::jsonb, now())
       on conflict (user_id) do update set profile = excluded.profile, updated_at = now()
       returning updated_at`,
      [session.user.id, JSON.stringify(profile)],
    );
    return Response.json(
      { profile, updatedAt: result.rows[0].updated_at },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not save career matching profile:", error);
    return Response.json({ error: "Could not save your job-search profile." }, { status: 503 });
  }
}
