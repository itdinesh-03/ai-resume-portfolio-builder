import { getCurrentSession } from "@/lib/auth";
import { searchJobs } from "@/lib/find-jobs/repository";
import type { SearchFilters } from "@/lib/find-jobs/types";

const MAX_LIMIT = 50;
const allowedWorkplaces = ["", "remote", "hybrid", "onsite"];
const allowedSorts: SearchFilters["sort"][] = ["newest", "relevance", "company"];
const allowedExperience = ["", "fresher", "1-3", "3-5", "5+"];

function parseNumber(value: string | null, max: number): number | null | undefined {
  if (value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= max ? Math.round(parsed) : undefined;
}

function parseFilters(params: URLSearchParams): SearchFilters | null {
  const roles = params.getAll("role").flatMap((role) => role.split(/[,\n;]/).map((item) => item.trim()).filter(Boolean));
  const location = params.get("location") ?? "";
  const experience = params.get("experience") ?? "";
  const employmentType = params.get("employmentType") ?? "";
  const workplaceType = params.get("workplaceType") ?? "";
  const sort = params.get("sort") ?? "newest";
  const rawCursor = parseNumber(params.get("cursor"), 1_000_000);
  const rawLimit = parseNumber(params.get("limit"), MAX_LIMIT);
  const postedWithin = parseNumber(params.get("postedWithin"), 365);
  const minSalary = parseNumber(params.get("minSalary"), 10_000_000);
  const maxSalary = parseNumber(params.get("maxSalary"), 10_000_000);
  const technologies = params.getAll("technology");
  if (
    roles.length > 20 || roles.some((role) => role.length > 200) ||
    location.length > 200 || employmentType.length > 80 ||
    !allowedExperience.includes(experience) || !allowedWorkplaces.includes(workplaceType) ||
    !allowedSorts.includes(sort as SearchFilters["sort"]) ||
    rawCursor === undefined || rawLimit === undefined || rawLimit === 0 ||
    postedWithin === undefined || minSalary === undefined || maxSalary === undefined ||
    (minSalary !== null && maxSalary !== null && minSalary > maxSalary) ||
    technologies.length > 20 ||
    technologies.some((technology) => technology.length > 80 || !technology.trim())
  ) return null;

  return {
    roles: [...new Set(roles)],
    location: location.trim(),
    experience,
    employmentType: employmentType.trim(),
    workplaceType,
    sort: sort as SearchFilters["sort"],
    cursor: rawCursor ?? 0,
    limit: rawLimit ?? 20,
    postedWithin,
    minSalary,
    maxSalary,
    technologies: [...new Set(technologies.map((technology) => technology.trim()))],
  };
}

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  const filters = parseFilters(new URL(request.url).searchParams);
  if (!filters) return Response.json({ error: "Provide valid job search filters." }, { status: 400 });

  try {
    const result = await searchJobs(filters, session.user.id);
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Find Jobs search failed:", error);
    return Response.json({ error: "Could not search jobs right now. Please try again." }, { status: 503 });
  }
}
