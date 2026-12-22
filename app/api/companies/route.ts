import { db } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });

  const raw = new URL(request.url).searchParams.get("location") ?? "";
  const city = raw.split(",")[0].trim();
  const all = !city || city.toLowerCase() === "gujarat";

  try {
    const [items, job] = await Promise.all([
      db.query(
        `select id, name, city, category, address, website, career_url
         from find_jobs_companies
         where is_hidden = false
           ${all ? "" : "and lower(city) = lower($1)"}
         order by name asc
         limit 200`,
        all ? [] : [city],
      ),
      db.query(
        `select status
         from find_jobs_import
         where key = 'IN-GJ-IT'`,
      ),
    ]);

    const status = job.rows[0]?.status as string | undefined;
    return Response.json({
      items: items.rows,
      failed: status === "failed",
      working: status === "running",
    }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Gujarat company list could not be loaded:", error);
    return Response.json({ error: "Could not load companies right now." }, { status: 503 });
  }
}
