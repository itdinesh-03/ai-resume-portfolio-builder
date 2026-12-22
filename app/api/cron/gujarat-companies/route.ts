import { db } from "@/lib/db";
import { discoverCareers } from "@/lib/find-jobs/careers";
import { importGujaratIt } from "@/lib/find-jobs/import-gujarat";

export const maxDuration = 300;

const KEY = "IN-GJ-IT";

export async function GET(request: Request) {
  const configuredSecret =
    process.env.CRON_SECRET ??
    process.env.GUJARAT_COMPANIES_CRON_SECRET;
  if (!configuredSecret || configuredSecret.length < 32) {
    return Response.json(
      { error: "Gujarat companies cron is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const authorization = request.headers.get("authorization");
  const providedSecret = authorization?.replace(/^Bearer\s+/i, "");
  if (!providedSecret || providedSecret !== configuredSecret) {
    return Response.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  await db.query(
    `insert into find_jobs_import (key) values ($1)
     on conflict (key) do nothing`,
    [KEY],
  );

  const claim = await db.query(
    `update find_jobs_import
     set status = 'running', started_at = now(), error = null
     where key = $1 and (
       status = 'idle'
         or (status = 'done' and ended_at < now() - interval '55 minutes')
       or (status = 'failed' and ended_at < now() - interval '10 minutes')
       or (status = 'running' and started_at < now() - interval '5 minutes')
     )`,
    [KEY],
  );

  if (claim.rowCount !== 1) {
    const status = await db.query(
      `select status, ended_at, error
       from find_jobs_import
       where key = $1`,
      [KEY],
    );
    await discoverCareers(5);
    return Response.json(
      { ok: true, imported: false, ...status.rows[0] },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const imported = await importGujaratIt();
    await db.query(
      `update find_jobs_import
       set status = 'done', ended_at = now(), error = null
       where key = $1`,
      [KEY],
    );
    const careersFound = await discoverCareers(5);
    return Response.json(
      { ok: true, imported: true, companiesSeen: imported, careersFound },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Scheduled Gujarat company import failed:", error);
    await db.query(
      `update find_jobs_import
       set status = 'failed', ended_at = now(), error = $2
       where key = $1`,
      [KEY, message.slice(0, 500)],
    );
    return Response.json(
      { ok: false, imported: false, error: "Gujarat company import failed." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
