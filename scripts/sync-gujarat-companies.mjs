import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const baseUrl =
  process.env.GUJARAT_COMPANIES_CRON_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";
const secret =
  process.env.CRON_SECRET ??
  process.env.GUJARAT_COMPANIES_CRON_SECRET;

if (!secret || secret.length < 32) {
  throw new Error(
    "Set CRON_SECRET or GUJARAT_COMPANIES_CRON_SECRET to at least 32 characters.",
  );
}

const response = await fetch(
  new URL("/api/cron/gujarat-companies", baseUrl),
  {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(300_000),
  },
);

const payload = await response.json().catch(() => null);
if (!response.ok) {
  throw new Error(
    payload?.error ??
      `Gujarat companies cron failed (HTTP ${response.status}).`,
  );
}
console.log(JSON.stringify(payload));
