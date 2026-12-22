import { getCurrentSession } from "@/lib/auth";
import { saveJob, unsaveJob } from "@/lib/find-jobs/repository";

type RouteContext = { params: Promise<{ jobId: string }> };

export async function POST(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  const { jobId } = await context.params;
  if (!jobId || jobId.length > 500) return Response.json({ error: "Invalid job identifier." }, { status: 400 });
  try {
    await saveJob(session.user.id, jobId);
    return Response.json({ saved: true });
  } catch (error) {
    if (error instanceof Error && error.message === "This job is no longer available to save.") {
      return Response.json({ error: error.message }, { status: 404 });
    }
    console.error("Find Jobs save failed:", error);
    return Response.json({ error: "Could not save this job right now." }, { status: 503 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  const { jobId } = await context.params;
  if (!jobId || jobId.length > 500) return Response.json({ error: "Invalid job identifier." }, { status: 400 });
  try {
    await unsaveJob(session.user.id, jobId);
    return Response.json({ saved: false });
  } catch (error) {
    console.error("Find Jobs unsave failed:", error);
    return Response.json({ error: "Could not remove this saved job right now." }, { status: 503 });
  }
}
