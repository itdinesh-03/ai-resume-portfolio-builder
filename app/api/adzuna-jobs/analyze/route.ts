import { getCurrentSession } from "@/lib/auth";
import { AiProviderError, generateCareerProfile } from "@/lib/ai/provider";
import { normalizeCareerProfile } from "@/lib/adzuna-jobs/types";

export const maxDuration = 60;
const MAX_TEXT_LENGTH = 24_000;
const MAX_REQUEST_BYTES = 100_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Resume content is too large." }, { status: 413 });
  }
  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Could not read resume content." }, { status: 400 });
  }
  if (new TextEncoder().encode(rawBody).byteLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Resume content is too large." }, { status: 413 });
  }
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.resumeText !== "string" || !body.resumeText.trim()) {
    return Response.json({ error: "Provide resume text to analyze." }, { status: 400 });
  }
  if (
    body.resumeText.length > MAX_TEXT_LENGTH ||
    new TextEncoder().encode(body.resumeText).byteLength > MAX_TEXT_LENGTH
  ) {
    return Response.json({ error: "Resume content must be no longer than 24,000 characters." }, { status: 413 });
  }

  try {
    const output = await generateCareerProfile(body.resumeText);
    const jsonStart = output.indexOf("{");
    const jsonEnd = output.lastIndexOf("}");
    if (jsonStart === -1 || jsonEnd <= jsonStart) {
      return Response.json({ error: "AI analysis returned an invalid profile. Please try again." }, { status: 502 });
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(output.slice(jsonStart, jsonEnd + 1));
    } catch {
      return Response.json({ error: "AI analysis returned an invalid profile. Please try again." }, { status: 502 });
    }
    if (!isRecord(parsed)) {
      return Response.json({ error: "AI analysis returned an invalid profile. Please try again." }, { status: 502 });
    }
    const arrayFields = [
      "skills", "softSkills", "jobTitles", "previousPositions",
      "education", "projects", "certifications", "preferredRoles",
    ];
    if (
      typeof parsed.headline !== "string" ||
      typeof parsed.location !== "string" ||
      arrayFields.some((field) =>
        !Array.isArray(parsed[field]) || (parsed[field] as unknown[]).some((item) => typeof item !== "string")) ||
      parsed.yearsExperience !== null &&
        (typeof parsed.yearsExperience !== "number" || !Number.isFinite(parsed.yearsExperience))
    ) {
      return Response.json({ error: "AI analysis returned an invalid profile. Please try again." }, { status: 502 });
    }
    const profile = normalizeCareerProfile({
      ...parsed,
      preferredRoles: Array.isArray(parsed.preferredRoles) && parsed.preferredRoles.length
        ? parsed.preferredRoles
        : parsed.headline ? [parsed.headline] : [],
      workMode: "any",
    });
    return Response.json({ profile }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AiProviderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("AI career profile analysis failed:", error);
    return Response.json({ error: "Career profile analysis failed unexpectedly." }, { status: 502 });
  }
}
