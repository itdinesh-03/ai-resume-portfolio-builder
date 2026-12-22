import "server-only";

import { lookup } from "node:dns/promises";
import { isIPv4 } from "node:net";
import { db } from "@/lib/db";

function isPublicAddress(address: string): boolean {
  return isIPv4(address) &&
    !/^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(address);
}

async function isPublicUrl(url: URL): Promise<boolean> {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  try {
    const { address } = await lookup(url.hostname);
    return isPublicAddress(address);
  } catch {
    return false;
  }
}

async function findCareerUrl(website: string): Promise<string | null> {
  let url = new URL(website);
  for (let hop = 0; hop < 3; hop += 1) {
    if (!(await isPublicUrl(url))) return null;
    const response = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": process.env.APP_USER_AGENT ?? "CareerCraft/1.0" },
      signal: AbortSignal.timeout(8_000),
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    if (!response.ok) return null;
    const html = await response.text();
    const match = html.match(/href=["']([^"']*(career|jobs|join-us|work-with-us)[^"']*)["']/i);
    if (!match) return null;
    const found = new URL(match[1], url);
    return found.protocol === "http:" || found.protocol === "https:" ? found.href : null;
  }
  return null;
}

export async function discoverCareers(limit = 5): Promise<number> {
  const batch = await db.query<{ id: number; website: string }>(
    `select id, website
     from find_jobs_companies
     where website is not null and career_checked_at is null
     order by id
     limit $1`,
    [Math.min(Math.max(limit, 1), 20)],
  );

  let discovered = 0;
  await Promise.all(batch.rows.map(async (company) => {
    const claim = await db.query(
      `update find_jobs_companies
       set career_checked_at = now()
       where id = $1 and career_checked_at is null`,
      [company.id],
    );
    if (claim.rowCount !== 1) return;
    const careerUrl = await findCareerUrl(company.website).catch(() => null);
    if (careerUrl) {
      await db.query(
        "update find_jobs_companies set career_url = $2 where id = $1",
        [company.id, careerUrl],
      );
      discovered += 1;
    }
  }));
  return discovered;
}
