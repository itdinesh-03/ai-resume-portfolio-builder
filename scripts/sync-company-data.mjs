import nextEnv from "@next/env";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import { Pool } from "pg";

nextEnv.loadEnvConfig(process.cwd());

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Set DATABASE_URL before syncing company data.");

const jsonPath = new URL("../company-data/company-data.json", import.meta.url);
const companies = JSON.parse(await fs.readFile(jsonPath, "utf8"));
if (!Array.isArray(companies)) throw new Error("company-data.json must contain an array.");

const cityCoordinates = {
  Ahmedabad: [23.0225, 72.5714],
  Gandhinagar: [23.2156, 72.6369],
  Surat: [21.1702, 72.8311],
  Vadodara: [22.3072, 73.1812],
  Rajkot: [22.3039, 70.8022],
  Bhavnagar: [21.7645, 72.1519],
  Jamnagar: [22.4707, 70.0577],
  Anand: [22.5645, 72.9289],
};

function stableId(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  const hash = createHash("sha256").update(name).digest("hex").slice(0, 12);
  return `json/${slug}-${hash}`;
}

const pool = new Pool({ connectionString: databaseUrl });
let added = 0;
let updated = 0;

try {
  await pool.query(`
    alter table find_jobs_companies
      alter column latitude drop not null
  `).catch(() => {});
  await pool.query(`
    alter table find_jobs_companies
      alter column longitude drop not null
  `).catch(() => {});

  await pool.query("begin");
  for (const company of companies) {
    if (!company?.name || typeof company.name !== "string") continue;

    const name = company.name.trim();
    const city = typeof company.city === "string" ? company.city.trim() : null;
    const address = typeof company.address === "string" ? company.address.trim() : null;
    const website = typeof company.website === "string" && company.website.trim()
      ? company.website.trim()
      : null;
    const [latitude, longitude] = cityCoordinates[city] ?? [null, null];
    const sourceId = stableId(name);

    const existingJson = await pool.query(
      `select id
       from find_jobs_companies
       where source = 'json' and source_id = $1`,
      [sourceId],
    );

    if (existingJson.rowCount) {
      await pool.query(
        `update find_jobs_companies
         set name = $2,
             city = $3,
             category = 'it',
             address = $4,
             website = $5,
             latitude = $6,
             longitude = $7,
             is_hidden = false,
             last_seen_at = now()
         where source = 'json' and source_id = $1`,
        [sourceId, name, city, address, website, latitude, longitude],
      );
      updated += 1;
      continue;
    }

    const existingName = await pool.query(
      `select id
       from find_jobs_companies
       where lower(trim(name)) = lower(trim($1))
       order by id
       limit 1`,
      [name],
    );

    if (existingName.rowCount) {
      await pool.query(
        `update find_jobs_companies
         set source = 'json',
             source_id = $2,
             name = $3,
             city = $4,
             category = 'it',
             address = $5,
             website = $6,
             latitude = $7,
             longitude = $8,
             is_hidden = false,
             last_seen_at = now()
         where id = $1`,
        [
          existingName.rows[0].id,
          sourceId,
          name,
          city,
          address,
          website,
          latitude,
          longitude,
        ],
      );
      updated += 1;
      continue;
    }

    await pool.query(
      `insert into find_jobs_companies (
         source, source_id, name, city, category, address, website,
         latitude, longitude, last_seen_at
       ) values ($1, $2, $3, $4, 'it', $5, $6, $7, $8, now())`,
      ["json", sourceId, name, city, address, website, latitude, longitude],
    );
    added += 1;
  }
  await pool.query("commit");

  const result = await pool.query(
    `select count(*)::text as total
     from find_jobs_companies
     where source = 'json'`,
  );
  console.log(JSON.stringify({
    processed: companies.length,
    added,
    updated,
    jsonRows: Number(result.rows[0].total),
  }));
} catch (error) {
  await pool.query("rollback").catch(() => {});
  throw error;
} finally {
  await pool.end();
}
