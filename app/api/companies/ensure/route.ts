import { after } from "next/server";
import { db } from "@/lib/db";
import { importGujaratIt } from "@/lib/find-jobs/import-gujarat";
import { discoverCareers } from "@/lib/find-jobs/careers";
import { getCurrentSession } from "@/lib/auth";

export const maxDuration = 60;

const KEY = "IN-GJ-IT";

export async function POST() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });

  await db.query(
    `insert into find_jobs_import (key) values ($1)
     on conflict (key) do nothing`,
    [KEY],
  );

  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);
  const claim = await db.query(
    `update find_jobs_import
     set status = 'running', started_at = now(), error = null
     where key = $1 and (
       status = 'idle'
       or (status = 'done' and ended_at < $2)
       or (status = 'failed' and ended_at < $3)
       or (status = 'running' and started_at < $4)
     )`,
    [KEY, ago(55), ago(10), ago(5)],
  );

  after(async () => {
    if (claim.rowCount !== 1) {
      await discoverCareers();
      return;
    }
    try {
      await importGujaratIt();
      await db.query(
        `update find_jobs_import
         set status = 'done', ended_at = now(), error = null
         where key = $1`,
        [KEY],
      );
      await discoverCareers(5);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("Gujarat company import failed:", error);
      await db.query(
        `update find_jobs_import
         set status = 'failed', ended_at = now(), error = $2
         where key = $1`,
        [KEY, message.slice(0, 500)],
      );
    }
  });

  return Response.json({ ok: true }, { status: 202 });
}
