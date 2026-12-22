import "server-only";

import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { fetchSourceJobs } from "./sources";
import type { CareerSource, NormalizedJob, SearchFilters, SearchResponse } from "./types";

type SourceRow = {
  id: number;
  company_name: string;
  domain: string;
  careers_url: string;
  provider: CareerSource["provider"];
  board_id: string;
  is_enabled: boolean;
  last_synced_at: Date | string | null;
  last_successful_sync_at: Date | string | null;
  last_error: string | null;
};

type JobRow = {
  id: string;
  source_id: number;
  external_job_id: string;
  title: string;
  company_name: string;
  location_text: string | null;
  workplace_type: NormalizedJob["workplaceType"];
  employment_type: string | null;
  skills: string[];
  salary_min: number | string | null;
  salary_max: number | string | null;
  salary_currency: string | null;
  salary_period: string | null;
  experience_min_years: number | string | null;
  experience_max_years: number | string | null;
  posted_at: Date | string | null;
  original_url: string;
  description: string | null;
  first_seen_at: Date | string;
  last_checked_at: Date | string;
  status: NormalizedJob["status"];
  is_saved?: boolean;
};

function iso(value: Date | string | null): string | null {
  return value === null ? null : new Date(value).toISOString();
}

export function mapSource(row: SourceRow): CareerSource {
  return {
    id: row.id,
    companyName: row.company_name,
    domain: row.domain,
    careersUrl: row.careers_url,
    provider: row.provider,
    boardId: row.board_id,
    isEnabled: row.is_enabled,
    lastSyncedAt: iso(row.last_synced_at),
    lastSuccessfulSyncAt: iso(row.last_successful_sync_at),
    lastError: row.last_error,
  };
}

export function mapJob(row: JobRow): NormalizedJob {
  return {
    id: row.id,
    sourceId: row.source_id,
    externalJobId: row.external_job_id,
    title: row.title,
    company: row.company_name,
    location: row.location_text,
    workplaceType: row.workplace_type,
    employmentType: row.employment_type,
    skills: Array.isArray(row.skills) ? row.skills : [],
    salaryMin: row.salary_min === null ? null : Number(row.salary_min),
    salaryMax: row.salary_max === null ? null : Number(row.salary_max),
    salaryCurrency: row.salary_currency,
    salaryPeriod: row.salary_period,
    experienceMinYears: row.experience_min_years === null ? null : Number(row.experience_min_years),
    experienceMaxYears: row.experience_max_years === null ? null : Number(row.experience_max_years),
    postedAt: iso(row.posted_at),
    originalUrl: row.original_url,
    description: row.description,
    sourceLabel: "Company careers page",
    firstSeenAt: iso(row.first_seen_at) ?? "",
    lastCheckedAt: iso(row.last_checked_at) ?? "",
    status: row.status,
    isSaved: row.is_saved ?? false,
  };
}

export async function listSources(): Promise<CareerSource[]> {
  const result = await db.query<SourceRow>(
    `select id, company_name, domain, careers_url, provider, board_id,
            is_enabled, last_synced_at, last_successful_sync_at, last_error
     from find_jobs_sources order by company_name`,
  );
  return result.rows.map(mapSource);
}

export async function getSource(id: number): Promise<CareerSource | null> {
  const result = await db.query<SourceRow>(
    `select id, company_name, domain, careers_url, provider, board_id,
            is_enabled, last_synced_at, last_successful_sync_at, last_error
     from find_jobs_sources where id = $1`,
    [id],
  );
  return result.rows[0] ? mapSource(result.rows[0]) : null;
}

export async function syncSource(id: number, verifiedJobs?: NormalizedJob[]) {
  const source = await getSource(id);
  if (!source) throw new Error("Career source was not found.");

  try {
    const jobs = verifiedJobs ?? await fetchSourceJobs(source);
    const client = await db.connect();
    try {
      await client.query("begin");
      for (const job of jobs) {
        await client.query(
          `insert into find_jobs_listings (
             id, source_id, external_job_id, title, company_name, location_text,
             workplace_type, employment_type, skills, salary_min, salary_max,
             salary_currency, salary_period, experience_min_years,
             experience_max_years, posted_at, original_url, canonical_url,
             description, status, missed_syncs, last_seen_at, last_checked_at
           ) values (
             $1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11, $12, $13,
             $14, $15, $16, $17, $18, $19, 'active', 0, now(), now()
           )
           on conflict (source_id, external_job_id) do update set
             title = excluded.title,
             company_name = excluded.company_name,
             location_text = excluded.location_text,
             workplace_type = excluded.workplace_type,
             employment_type = excluded.employment_type,
             skills = excluded.skills,
             salary_min = excluded.salary_min,
             salary_max = excluded.salary_max,
             salary_currency = excluded.salary_currency,
             salary_period = excluded.salary_period,
             experience_min_years = excluded.experience_min_years,
             experience_max_years = excluded.experience_max_years,
             posted_at = excluded.posted_at,
             original_url = excluded.original_url,
             canonical_url = excluded.canonical_url,
             description = excluded.description,
             status = 'active',
             missed_syncs = 0,
             last_seen_at = now(),
             last_checked_at = now()`,
          [
            job.id,
            id,
            job.externalJobId,
            job.title,
            job.company,
            job.location,
            job.workplaceType,
            job.employmentType,
            JSON.stringify(job.skills),
            job.salaryMin,
            job.salaryMax,
            job.salaryCurrency,
            job.salaryPeriod,
            job.experienceMinYears,
            job.experienceMaxYears,
            job.postedAt,
            job.originalUrl,
            canonicalUrl(job.originalUrl),
            job.description,
          ],
        );
      }
      const externalIds = jobs.map(({ externalJobId }) => externalJobId);
      await client.query(
        `update find_jobs_listings
         set missed_syncs = missed_syncs + 1,
             status = case when missed_syncs + 1 >= 3 then 'expired' else 'possibly_expired' end,
             last_checked_at = now()
         where source_id = $1 and not (external_job_id = any($2::text[]))`,
        [id, externalIds],
      );
      await client.query(
        `update find_jobs_sources
         set last_synced_at = now(), last_successful_sync_at = now(), last_error = null
         where id = $1`,
        [id],
      );
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    } finally {
      client.release();
    }
    return { fetched: jobs.length };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Source sync failed.";
    await db.query(
      "update find_jobs_sources set last_synced_at = now(), last_error = $2 where id = $1",
      [id, message.slice(0, 500)],
    );
    throw error;
  }
}

function canonicalUrl(value: string): string {
  const url = new URL(value);
  url.search = "";
  url.hash = "";
  url.pathname = url.pathname.replace(/\/+$/, "");
  return url.toString();
}

type Range = { min: number | null; max: number | null };

export async function searchJobs(
  filters: SearchFilters,
  userId: string,
): Promise<SearchResponse> {
  const experienceRanges: Record<string, Range> = {
    fresher: { min: 0, max: 1 },
    "1-3": { min: 1, max: 3 },
    "3-5": { min: 3, max: 5 },
    "5+": { min: 5, max: null },
  };
  const range = experienceRanges[filters.experience] ?? { min: null, max: null };
  const values = [
    filters.roles,
    filters.technologies,
    filters.location,
    range.min,
    range.max,
    filters.employmentType,
    filters.workplaceType,
    filters.postedWithin,
    filters.minSalary,
    filters.maxSalary,
  ];
  const where = `
    j.status = 'active'
    and (
      cardinality($1::text[]) = 0
      or exists (
        select 1 from unnest($1::text[]) as requested_roles(role_title)
        where j.title ilike '%' || requested_roles.role_title || '%'
      )
    )
    and (cardinality($2::text[]) = 0 or j.skills @> to_jsonb($2::text[]))
    and ($3::text = '' or lower(coalesce(j.location_text, '')) like '%' || lower($3) || '%')
    and (
      ($4::int is null and $5::int is null)
      or (
        (j.experience_min_years is not null or j.experience_max_years is not null)
        and ($4::int is null or j.experience_max_years is null or j.experience_max_years >= $4)
        and ($5::int is null or j.experience_min_years is null or j.experience_min_years <= $5)
      )
    )
    and (
      $6::text = ''
      or regexp_replace(lower(coalesce(j.employment_type, '')), '[^a-z]', '', 'g')
         like '%' || regexp_replace(lower($6), '[^a-z]', '', 'g') || '%'
    )
    and ($7::text = '' or j.workplace_type = $7)
    and ($8::int is null or (j.posted_at is not null and j.posted_at >= now() - make_interval(days => $8)))
    and (
      ($9::numeric is null and $10::numeric is null)
      or (
        (j.salary_min is not null or j.salary_max is not null)
        and ($9::numeric is null or coalesce(j.salary_max, j.salary_min) >= $9)
        and ($10::numeric is null or coalesce(j.salary_min, j.salary_max) <= $10)
      )
    )
  `;
  const sorted = `with matching as (
      select j.*,
             row_number() over (
               partition by j.canonical_url order by j.last_checked_at desc
             ) as duplicate_rank
      from find_jobs_listings j
      join find_jobs_sources s on s.id = j.source_id and s.is_enabled
      where ${where}
    ), visible as (
      select * from matching where duplicate_rank = 1
    )`;

  const [summary, page, freshness, suggestions] = await Promise.all([
    db.query<{ total: string; companies: string }>(
      `${sorted} select count(*)::text as total,
                      count(distinct company_name)::text as companies from visible`,
      values,
    ),
    db.query<JobRow>(
      `${sorted}
       select v.id, v.source_id, v.external_job_id, v.title, v.company_name,
              v.location_text, v.workplace_type, v.employment_type, v.skills,
              v.salary_min, v.salary_max, v.salary_currency, v.salary_period,
              v.experience_min_years, v.experience_max_years, v.posted_at,
              v.original_url, v.description, v.first_seen_at, v.last_checked_at,
              v.status,
              exists (
                select 1 from find_jobs_saved saved
                where saved.user_id = $11 and saved.job_id = v.id
              ) as is_saved
       from visible v
       order by ${
         filters.sort === "company"
           ? "v.company_name asc, v.title asc"
           : filters.sort === "relevance"
             ? `(
                 case when exists (
                   select 1 from unnest($1::text[]) as requested_roles(role_title)
                   where v.title ilike '%' || requested_roles.role_title || '%'
                 ) then 2 else 0 end
                 + (
                   select count(*) from jsonb_array_elements_text(v.skills) as job_skills(skill)
                   where exists (
                     select 1 from unnest($2::text[]) as requested_skills(skill)
                     where lower(job_skills.skill) = lower(requested_skills.skill)
                   )
                 )
               ) desc, v.last_checked_at desc`
             : "v.posted_at desc nulls last, v.last_checked_at desc"
       }
       limit $12 offset $13`,
      [...values, userId, filters.limit, filters.cursor],
    ),
    db.query<{
      sources_checked: string;
      sources_with_errors: string;
      stale_sources: string;
      last_updated_at: Date | string | null;
      salary_available: boolean;
    }>(
      `select count(*) filter (where is_enabled)::text as sources_checked,
              count(*) filter (where is_enabled and last_error is not null)::text as sources_with_errors,
              count(*) filter (
                where is_enabled and (
                  last_successful_sync_at is null or last_successful_sync_at < now() - interval '24 hours'
                )
              )::text as stale_sources,
              max(last_successful_sync_at) as last_updated_at,
              exists (
                select 1 from find_jobs_listings listing
                join find_jobs_sources source on source.id = listing.source_id and source.is_enabled
                where listing.status = 'active'
                  and (listing.salary_min is not null or listing.salary_max is not null)
              ) as salary_available
       from find_jobs_sources`,
    ),
    getSearchSuggestions(),
  ]);

  const total = Number(summary.rows[0]?.total ?? 0);
  const items = page.rows.map((row) => {
    const job = mapJob(row);
    job.matchedSkills = job.skills.filter((skill) =>
      filters.technologies.some((technology) => technology.toLowerCase() === skill.toLowerCase()),
    );
    return job;
  });
  const hasMore = filters.cursor + items.length < total;
  return {
    items,
    nextCursor: hasMore ? String(filters.cursor + items.length) : null,
    total,
    companies: Number(summary.rows[0]?.companies ?? 0),
    sourcesChecked: Number(freshness.rows[0]?.sources_checked ?? 0),
    sourcesWithErrors: Number(freshness.rows[0]?.sources_with_errors ?? 0),
    staleSources: Number(freshness.rows[0]?.stale_sources ?? 0),
    lastUpdatedAt: iso(freshness.rows[0]?.last_updated_at ?? null),
    salaryFilterAvailable: freshness.rows[0]?.salary_available ?? false,
    locationSuggestions: suggestions.locations,
    roleSuggestions: suggestions.roles,
  };
}

export async function listSavedJobs(userId: string): Promise<NormalizedJob[]> {
  const result = await db.query<{ job_data: NormalizedJob; current_status: NormalizedJob["status"] | null }>(
    `select saved.job_data,
            listing.status as current_status
     from find_jobs_saved saved
     left join find_jobs_listings listing on listing.id = saved.job_id
     where saved.user_id = $1
     order by saved.saved_at desc`,
    [userId],
  );
  return result.rows.map(({ job_data, current_status }) => ({
    ...job_data,
    status: current_status ?? "expired",
    isSaved: true,
  }));
}

export async function getSearchSuggestions(): Promise<{ locations: string[]; roles: string[]; salaryAvailable: boolean }> {
  const result = await db.query<{ locations: string[]; roles: string[]; salary_available: boolean }>(
    `select
       coalesce((select array_agg(location_text order by location_text) from (
         select distinct j.location_text from find_jobs_listings j
         join find_jobs_sources s on s.id = j.source_id and s.is_enabled
         where j.status = 'active' and j.location_text is not null
         order by j.location_text limit 100
       ) locations), '{}'::text[]) as locations,
       coalesce((select array_agg(title order by title) from (
         select distinct j.title from find_jobs_listings j
         join find_jobs_sources s on s.id = j.source_id and s.is_enabled
         where j.status = 'active'
         order by j.title limit 100
       ) titles), '{}'::text[]) as roles,
       exists (
         select 1 from find_jobs_listings listing
         join find_jobs_sources source on source.id = listing.source_id and source.is_enabled
         where listing.status = 'active'
           and (listing.salary_min is not null or listing.salary_max is not null)
       ) as salary_available`,
  );
  return {
    locations: result.rows[0]?.locations ?? [],
    roles: result.rows[0]?.roles ?? [],
    salaryAvailable: result.rows[0]?.salary_available ?? false,
  };
}

export async function saveJob(userId: string, jobId: string): Promise<void> {
  const result = await db.query<JobRow>(
    `select j.id, j.source_id, j.external_job_id, j.title, j.company_name,
            j.location_text, j.workplace_type, j.employment_type, j.skills,
            j.salary_min, j.salary_max, j.salary_currency, j.salary_period,
            j.experience_min_years, j.experience_max_years, j.posted_at,
            j.original_url, j.description, j.first_seen_at, j.last_checked_at, j.status
     from find_jobs_listings j
     join find_jobs_sources s on s.id = j.source_id and s.is_enabled
     where j.id = $1 and j.status = 'active'`,
    [jobId],
  );
  const row = result.rows[0];
  if (!row) throw new Error("This job is no longer available to save.");
  const job = mapJob(row);
  await db.query(
    `insert into find_jobs_saved (id, user_id, job_id, job_data)
     values ($1, $2, $3, $4::jsonb)
     on conflict (user_id, job_id) do nothing`,
    [randomUUID(), userId, jobId, JSON.stringify(job)],
  );
}

export async function unsaveJob(userId: string, jobId: string): Promise<void> {
  await db.query("delete from find_jobs_saved where user_id = $1 and job_id = $2", [userId, jobId]);
}
