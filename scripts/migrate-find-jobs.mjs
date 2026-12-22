import nextEnv from "@next/env";
import { Pool } from "pg";

nextEnv.loadEnvConfig(process.cwd());

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("Set DATABASE_URL before creating the Find Jobs schema.");
}

const pool = new Pool({ connectionString: databaseUrl });

try {
  await pool.query(`
    create table if not exists find_jobs_sources (
      id serial primary key,
      company_name text not null,
      domain text not null unique,
      careers_url text not null,
      provider text not null check (provider in ('greenhouse', 'lever', 'ashby')),
      board_id text not null,
      is_enabled boolean not null default false,
      last_synced_at timestamptz,
      last_successful_sync_at timestamptz,
      last_error text,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `);
  await pool.query(`
    create table if not exists find_jobs_listings (
      id text primary key,
      source_id integer not null references find_jobs_sources(id) on delete cascade,
      external_job_id text not null,
      title text not null,
      company_name text not null,
      location_text text,
      workplace_type text not null check (workplace_type in ('remote', 'hybrid', 'onsite', 'unknown')),
      employment_type text,
      skills jsonb not null default '[]'::jsonb check (jsonb_typeof(skills) = 'array'),
      salary_min numeric,
      salary_max numeric,
      salary_currency text,
      salary_period text,
      experience_min_years numeric,
      experience_max_years numeric,
      posted_at timestamptz,
      original_url text not null,
      canonical_url text not null,
      description text,
      status text not null default 'active' check (status in ('active', 'possibly_expired', 'expired')),
      missed_syncs integer not null default 0,
      first_seen_at timestamptz not null default now(),
      last_seen_at timestamptz not null default now(),
      last_checked_at timestamptz not null default now(),
      unique (source_id, external_job_id)
    )
  `);
  await pool.query(`
    create index if not exists find_jobs_listings_active_checked_idx
    on find_jobs_listings (status, last_checked_at desc)
  `);
  await pool.query(`
    create index if not exists find_jobs_listings_canonical_url_idx
    on find_jobs_listings (canonical_url)
  `);
  await pool.query(`
    create index if not exists find_jobs_listings_posted_idx
    on find_jobs_listings (posted_at desc)
  `);
  await pool.query(`
    create table if not exists find_jobs_saved (
      id text primary key,
      user_id text not null references "user"(id) on delete cascade,
      job_id text not null,
      job_data jsonb not null,
      saved_at timestamptz not null default now(),
      unique (user_id, job_id)
    )
  `);
  await pool.query(`
    create index if not exists find_jobs_saved_user_saved_idx
    on find_jobs_saved (user_id, saved_at desc)
  `);
  await pool.query(`
    create table if not exists find_jobs_companies (
      id serial primary key,
      source text not null,
      source_id text not null,
      name text not null,
      city text,
      category text,
      address text,
      phone text,
      website text,
      career_url text,
      career_checked_at timestamptz,
      latitude double precision not null,
      longitude double precision not null,
      is_hidden boolean not null default false,
      last_seen_at timestamptz not null default now(),
      unique (source, source_id)
    )
  `);
  await pool.query(`
    create index if not exists find_jobs_companies_city_idx
    on find_jobs_companies (city)
  `);
  await pool.query(`
    alter table find_jobs_companies
      alter column latitude drop not null
  `);
  await pool.query(`
    alter table find_jobs_companies
      alter column longitude drop not null
  `);
  await pool.query(`
    create table if not exists find_jobs_import (
      key text primary key,
      status text not null default 'idle'
        check (status in ('idle', 'running', 'done', 'failed')),
      started_at timestamptz,
      ended_at timestamptz,
      error text
    )
  `);
  console.log("Find Jobs database schema is up to date.");
} finally {
  await pool.end();
}
