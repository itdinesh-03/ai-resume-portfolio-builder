import { getCurrentSession } from "@/lib/auth";
import { listSavedJobs } from "@/lib/find-jobs/repository";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  try {
    const jobs = await listSavedJobs(session.user.id);
    return Response.json({ jobs }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Saved Find Jobs could not be loaded:", error);
    return Response.json({ error: "Could not load saved jobs right now." }, { status: 503 });
  }
}
