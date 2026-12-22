import { listSources, syncSource } from "@/lib/find-jobs/repository";

export async function POST(request: Request) {
  const configuredSecret = process.env.FIND_JOBS_SYNC_SECRET;
  if (!configuredSecret || configuredSecret.length < 32) {
    return Response.json({ error: "Find Jobs sync is not configured." }, { status: 503 });
  }
  const providedSecret = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!providedSecret || providedSecret !== configuredSecret) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const results: { sourceId: number; synced: boolean; fetched?: number }[] = [];
  for (const source of await listSources()) {
    if (!source.isEnabled) continue;
    try {
      const result = await syncSource(source.id);
      results.push({ sourceId: source.id, synced: true, fetched: result.fetched });
    } catch (error) {
      console.error(`Scheduled Find Jobs sync failed for source ${source.id}:`, error);
      results.push({ sourceId: source.id, synced: false });
    }
  }
  const failures = results.filter(({ synced }) => !synced).length;
  return Response.json(
    { sourcesAttempted: results.length, sourcesWithErrors: failures, results },
    { status: failures ? 207 : 200, headers: { "Cache-Control": "no-store" } },
  );
}
