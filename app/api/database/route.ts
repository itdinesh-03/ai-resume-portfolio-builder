import { db } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  if (!(await getCurrentSession())) {
    return Response.json({ connected: false, error: "Authentication required." }, { status: 401 });
  }

  try {
    const result = await db.query(
      "select current_database() as database, current_user as username, now() as server_time",
    );

    return Response.json({
      connected: true,
      database: result.rows[0].database,
      username: result.rows[0].username,
      serverTime: result.rows[0].server_time,
    });
  } catch (error) {
    console.error("PostgreSQL connection failed:", error);
    return Response.json(
      { connected: false, error: "Could not connect to PostgreSQL." },
      { status: 503 },
    );
  }
}
