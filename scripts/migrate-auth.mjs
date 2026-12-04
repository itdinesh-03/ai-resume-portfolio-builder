import nextEnv from "@next/env";
import { getMigrations } from "better-auth/db/migration";
import { betterAuth } from "better-auth";
import { Pool } from "pg";

nextEnv.loadEnvConfig(process.cwd());

  const databaseUrl = process.env.DATABASE_URL;
  const secret = process.env.AUTH_SECRET;
const baseURL =
  process.env.AUTH_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

if (!databaseUrl) {
  throw new Error("Set DATABASE_URL before migrating the authentication schema.");
}
if (!secret || secret.length < 32) {
  throw new Error("Set AUTH_SECRET to a random value at least 32 characters long.");
}

const pool = new Pool({ connectionString: databaseUrl });

try {
  const auth = betterAuth({
    database: pool,
    secret,
    baseURL,
    trustedOrigins: [baseURL],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
  });
  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options);

  if (toBeCreated.length === 0 && toBeAdded.length === 0) {
    console.log("Authentication database schema is up to date.");
  } else {
    await runMigrations();
    console.log("Authentication database schema migration completed.");
  }

  await pool.query(`
    create table if not exists public_portfolios (
      user_id text primary key references "user"(id) on delete cascade,
      username text not null unique,
      config jsonb not null,
      published_at timestamptz not null default now()
    )
  `);
  console.log("Public portfolio database schema is up to date.");
  await pool.query(`
    create table if not exists user_subscriptions (
      user_id text primary key references "user"(id) on delete cascade,
      stripe_customer_id text not null unique,
      stripe_subscription_id text unique,
      status text not null,
      current_period_end timestamptz,
      last_event_created bigint not null default 0,
      updated_at timestamptz not null default now()
    )
  `);
  await pool.query(`
    alter table user_subscriptions
    add column if not exists last_event_created bigint not null default 0
  `);
  console.log("Subscription database schema is up to date.");

  await pool.query(`
    create table if not exists career_profiles (
      user_id text primary key references "user"(id) on delete cascade,
      profile jsonb not null,
      updated_at timestamptz not null default now()
    )
  `);
  await pool.query(`
    create table if not exists job_applications (
      user_id text not null references "user"(id) on delete cascade,
      job_id text not null,
      job jsonb not null,
      status text not null check (
        status in ('interested', 'saved', 'applied', 'interview', 'shortlisted', 'rejected', 'offer_received')
      ),
      notes text not null default '',
      applied_at timestamptz,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      primary key (user_id, job_id)
    )
  `);
  await pool.query(`
    create index if not exists job_applications_user_updated_idx
    on job_applications (user_id, updated_at desc)
  `);
  await pool.query(`
    create table if not exists job_search_cache (
      cache_key text primary key,
      results jsonb not null,
      expires_at timestamptz not null
    )
  `);
  await pool.query(`
    create index if not exists job_search_cache_expires_idx
    on job_search_cache (expires_at)
  `);
  console.log("Job matching database schema is up to date.");
} finally {
  await pool.end();
}
