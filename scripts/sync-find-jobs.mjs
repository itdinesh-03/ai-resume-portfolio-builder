import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const baseUrl = process.env.FIND_JOBS_SYNC_URL ?? process.env.NEXT_PUBLIC_APP_URL;
const secret = process.env.FIND_JOBS_SYNC_SECRET;
if (!baseUrl || !secret || secret.length < 32) {
  throw new Error("Set FIND_JOBS_SYNC_URL and a FIND_JOBS_SYNC_SECRET of at least 32 characters.");
}

const endpoint = new URL("/api/find-jobs/sync", baseUrl);
const response = await fetch(endpoint, {
  method: "POST",
  headers: { Authorization: `Bearer ${secret}` },
  signal: AbortSignal.timeout(120_000),
});
let payload;
try {
  payload = await response.json();
} catch {
  throw new Error(`Find Jobs sync endpoint returned invalid JSON (HTTP ${response.status}).`);
}
if (!response.ok) {
  throw new Error(
    typeof payload?.error === "string"
      ? payload.error
      : `Find Jobs sync failed (HTTP ${response.status}).`,
  );
}
console.log(JSON.stringify(payload));
if (typeof payload?.sourcesWithErrors === "number" && payload.sourcesWithErrors > 0) {
  process.exitCode = 1;
}
