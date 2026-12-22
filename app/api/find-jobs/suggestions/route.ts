import { getCurrentSession } from "@/lib/auth";
import { getSearchSuggestions } from "@/lib/find-jobs/repository";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  try {
    const suggestions = await getSearchSuggestions();
    return Response.json({
      locations: suggestions.locations,
      roles: suggestions.roles,
      salaryAvailable: suggestions.salaryAvailable,
    }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Find Jobs suggestions could not be loaded:", error);
    return Response.json({ error: "Could not load job search suggestions." }, { status: 503 });
  }
}
