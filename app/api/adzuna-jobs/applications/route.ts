import { getCurrentSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizeJobListing, type JobStatus } from "@/lib/adzuna-jobs/types";

const statuses: JobStatus[] = [
  "interested", "saved", "applied", "interview", "shortlisted", "rejected", "offer_received",
];
const MAX_BODY_BYTES = 24_000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

async function readBody(request: Request): Promise<unknown | Response> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return Response.json({ error: "Application data is too large." }, { status: 413 });
  }
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return Response.json({ error: "Could not read application data." }, { status: 400 });
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Application data is too large." }, { status: 413 });
  }
  try {
    return JSON.parse(raw);
  } catch {
    return Response.json({ error: "Request must contain valid JSON." }, { status: 400 });
  }
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });

  try {
    const result = await db.query(
      `select job_id, job, status, notes, applied_at, created_at, updated_at
       from job_applications where user_id = $1
       order by updated_at desc limit 100`,
      [session.user.id],
    );
    return Response.json({ applications: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load job applications:", error);
    return Response.json({ error: "Could not load your application tracker." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (!isRecord(body)) return Response.json({ error: "Application data is invalid." }, { status: 400 });

  const job = normalizeJobListing(body.job);
  const status = body.status === undefined ? "saved" : body.status;
  const notes = body.notes === undefined ? "" : body.notes;
  if (!job || !statuses.includes(status as JobStatus) || typeof notes !== "string" || notes.length > 5_000) {
    return Response.json({ error: "Provide a valid job, status, and notes." }, { status: 400 });
  }
  try {
    const result = await db.query(
      `insert into job_applications (user_id, job_id, job, status, notes, applied_at)
       values ($1, $2, $3::jsonb, $4, $5, case when $4 = 'applied' then now() else null end)
       on conflict (user_id, job_id) do update set job = excluded.job, updated_at = now()
       returning job_id, job, status, notes, applied_at, created_at, updated_at`,
      [session.user.id, job.id, JSON.stringify(job), status, notes.trim()],
    );
    return Response.json({ application: result.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Could not save job to application tracker:", error);
    return Response.json({ error: "Could not save this job. Please try again." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (!isRecord(body) || typeof body.jobId !== "string" || body.jobId.length > 300) {
    return Response.json({ error: "Provide a valid application ID." }, { status: 400 });
  }
  const hasStatus = body.status !== undefined;
  const hasNotes = body.notes !== undefined;
  if (
    !hasStatus && !hasNotes ||
    hasStatus && !statuses.includes(body.status as JobStatus) ||
    hasNotes && (typeof body.notes !== "string" || body.notes.length > 5_000)
  ) {
    return Response.json({ error: "Provide a valid status or notes value." }, { status: 400 });
  }
  try {
    const result = await db.query(
      `update job_applications
       set status = case when $3 then $4 else status end,
           notes = case when $5 then $6 else notes end,
           applied_at = case when $3 and $4 = 'applied' then coalesce(applied_at, now()) else applied_at end,
           updated_at = now()
       where user_id = $1 and job_id = $2
       returning job_id, job, status, notes, applied_at, created_at, updated_at`,
      [
        session.user.id,
        body.jobId,
        hasStatus,
        hasStatus ? body.status : null,
        hasNotes,
        hasNotes ? (body.notes as string).trim() : null,
      ],
    );
    if (!result.rows[0]) {
      return Response.json({ error: "Saved job not found." }, { status: 404 });
    }
    return Response.json({ application: result.rows[0] });
  } catch (error) {
    console.error("Could not update job application:", error);
    return Response.json({ error: "Could not update this application." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (!isRecord(body) || typeof body.jobId !== "string" || body.jobId.length > 300) {
    return Response.json({ error: "Provide a valid application ID." }, { status: 400 });
  }
  try {
    const result = await db.query(
      "delete from job_applications where user_id = $1 and job_id = $2 returning job_id",
      [session.user.id, body.jobId],
    );
    if (!result.rowCount) return Response.json({ error: "Saved job not found." }, { status: 404 });
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("Could not remove saved job:", error);
    return Response.json({ error: "Could not remove this saved job." }, { status: 503 });
  }
}
