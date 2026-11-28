import { getCurrentSession } from "@/lib/auth";
import {
  AiProviderError,
  generateResumeRewrite,
  type ResumeRewriteField,
} from "@/lib/ai/provider";

export const maxDuration = 60;

const MAX_REQUEST_BYTES = 80_000;
const MAX_TEXT_LENGTH = 12_000;
const MAX_CONTEXT_LENGTH = 12_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isRewriteField = (value: unknown): value is ResumeRewriteField =>
  value === "summary" || value === "experience" || value === "projects";

const exceedsByteLimit = (value: string, limit: number) =>
  new TextEncoder().encode(value).byteLength > limit;

export async function POST(request: Request) {
  if (!(await getCurrentSession())) {
    return Response.json({ error: "Authentication required." }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Request is too large." }, { status: 413 });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json({ error: "Could not read the request body." }, { status: 400 });
  }
  if (exceedsByteLimit(rawBody, MAX_REQUEST_BYTES)) {
    return Response.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }

  if (!isRecord(body) || !isRewriteField(body.field) || typeof body.text !== "string") {
    return Response.json({ error: "Provide a supported resume section and its text." }, { status: 400 });
  }
  if (!body.text.trim()) {
    return Response.json({ error: "Add resume text before requesting a rewrite." }, { status: 400 });
  }
  if (body.text.length > MAX_TEXT_LENGTH || exceedsByteLimit(body.text, MAX_TEXT_LENGTH)) {
    return Response.json({ error: "Resume section must be no longer than 12,000 characters." }, { status: 413 });
  }

  const targetRole = body.targetRole ?? "";
  const jobDescription = body.jobDescription ?? "";
  if (typeof targetRole !== "string" || typeof jobDescription !== "string") {
    return Response.json({ error: "Role context and job description must be text." }, { status: 400 });
  }
  if (
    targetRole.length > 200 ||
    jobDescription.length > MAX_CONTEXT_LENGTH ||
    exceedsByteLimit(jobDescription, MAX_CONTEXT_LENGTH)
  ) {
    return Response.json({ error: "Role context or job description is invalid or too long." }, { status: 413 });
  }

  try {
    const suggestion = await generateResumeRewrite({
      field: body.field,
      text: body.text,
      targetRole,
      jobDescription,
    });
    return Response.json({ suggestion }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AiProviderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("AI resume rewrite failed:", error);
    return Response.json({ error: "AI rewrite failed unexpectedly. Please try again." }, { status: 502 });
  }
}
