# Auto-find Gujarat IT Companies on the "Find Jobs" Page

**Stack:** Next.js 15.1+ (App Router) · API routes · PostgreSQL + Prisma

## 1. What happens

1. The user clicks **Search Jobs**.
2. The first time, the server starts a background import of Gujarat IT companies. The job search is not blocked.
3. A company list appears on the same page and fills in as data arrives.
4. The **Location** field filters it (empty or "Gujarat" = all; "Surat" = Surat only).
5. In the background, each company website is checked for a careers link.
6. Later searches read from the database. The import repeats only after 7 days.

Only this page changes. Data comes from OpenStreetMap, which will **not** contain every IT company in Gujarat.

## 2. Schema (`prisma/schema.prisma`)

```prisma
model Company {
  id              Int       @id @default(autoincrement())
  source          String
  sourceId        String
  name            String
  city            String?
  category        String?
  address         String?
  phone           String?
  website         String?
  careerUrl       String?
  careerCheckedAt DateTime?
  latitude        Float
  longitude       Float
  isHidden        Boolean   @default(false)
  lastSeenAt      DateTime  @default(now())

  @@unique([source, sourceId])
  @@index([city])
}

model ImportJob {
  key       String    @id        // "IN-GJ-IT"
  status    String    @default("idle") // idle | running | done | failed
  startedAt DateTime?
  endedAt   DateTime?
  error     String?
}
```

If you already ran the earlier migration, keep the `Location` model and the `locations` field.

```bash
npx prisma migrate dev --name gujarat_it_companies
npx prisma generate
```

`.env`:

```bash
OVERPASS_URL="https://overpass-api.de/api/interpreter"
APP_USER_AGENT="mylocations/1.0 (https://your-domain.com; you@your-domain.com)"
```

## 3. Import (`lib/import-gujarat.ts`)

```ts
import { prisma } from "@/lib/prisma";

const CITIES: [string, number, number][] = [
  ["Ahmedabad", 23.0225, 72.5714], ["Gandhinagar", 23.2156, 72.6369],
  ["Vadodara", 22.3072, 73.1812], ["Surat", 21.1702, 72.8311],
  ["Rajkot", 22.3039, 70.8022], ["Bhavnagar", 21.7645, 72.1519],
  ["Jamnagar", 22.4707, 70.0577], ["Anand", 22.5645, 72.9289],
];

// Nearest listed city within about 30 km
function cityFor(lat: number, lon: number) {
  let best: string | null = null;
  let bestKm = 30;
  for (const [name, a, b] of CITIES) {
    const km = Math.hypot((lat - a) * 111, (lon - b) * 102);
    if (km < bestKm) { best = name; bestKm = km; }
  }
  return best;
}

export async function importGujaratIt() {
  const query = `
    [out:json][timeout:40];
    area["ISO3166-2"="IN-GJ"]->.gj;
    (
      nwr(area.gj)["office"="it"]["name"];
      nwr(area.gj)["office"="company"]["name"~"software|infotech|technolog|infosys|infoway",i];
    );
    out center;`;

  const res = await fetch(process.env.OVERPASS_URL!, {
    method: "POST",
    headers: { "User-Agent": process.env.APP_USER_AGENT! },
    body: new URLSearchParams({ data: query }),
    cache: "no-store",
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`Overpass error ${res.status}`);
  const json = await res.json();
  if (json.remark) throw new Error(json.remark);

  for (const el of json.elements) {
    const t = el.tags ?? {};
    const latitude = el.lat ?? el.center?.lat;
    const longitude = el.lon ?? el.center?.lon;
    if (!t.name || latitude == null || longitude == null) continue;

    const rawSite: string | undefined = t.website ?? t["contact:website"];
    const data = {
      name: t.name,
      city: cityFor(latitude, longitude) ?? t["addr:city"] ?? null,
      category: t.office ?? null,
      address: [t["addr:street"], t["addr:city"], t["addr:postcode"]].filter(Boolean).join(", ") || null,
      phone: t.phone ?? t["contact:phone"] ?? null,
      website: rawSite ? (rawSite.startsWith("http") ? rawSite : `https://${rawSite}`) : null,
      latitude,
      longitude,
      lastSeenAt: new Date(),
    };
    const key = { source: "osm", sourceId: `${el.type}/${el.id}` };
    await prisma.company.upsert({
      where: { source_sourceId: key },
      create: { ...key, ...data },
      update: data,
    });
  }
}
```

## 4. Find careers pages (`lib/careers.ts`)

```ts
import { lookup } from "node:dns/promises";
import { isIPv4 } from "node:net";
import { prisma } from "@/lib/prisma";

// Website values are public data, so block internal addresses
async function isPublic(url: URL) {
  if (!["http:", "https:"].includes(url.protocol)) return false;
  const { address } = await lookup(url.hostname);
  return isIPv4(address) &&
    !/^(0|10|127)\.|^169\.254\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(address);
}

async function findCareerUrl(website: string) {
  let url = new URL(website);
  for (let hop = 0; hop < 3; hop++) {
    if (!(await isPublic(url))) return null;
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "User-Agent": process.env.APP_USER_AGENT! },
      signal: AbortSignal.timeout(8000),
    });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) { url = new URL(next, url); continue; }
    if (!res.ok) return null;

    const html = await res.text();
    const match = html.match(/href=["']([^"']*(career|jobs|join-us|work-with-us)[^"']*)["']/i);
    if (!match) return null;
    const found = new URL(match[1], url);
    return ["http:", "https:"].includes(found.protocol) ? found.href : null;
  }
  return null;
}

export async function discoverCareers(limit = 5) {
  const batch = await prisma.company.findMany({
    where: { website: { not: null }, careerCheckedAt: null },
    take: limit,
  });

  await Promise.all(batch.map(async (c) => {
    // Claim the row so two requests do not check the same site
    const claim = await prisma.company.updateMany({
      where: { id: c.id, careerCheckedAt: null },
      data: { careerCheckedAt: new Date() },
    });
    if (!claim.count) return;
    const careerUrl = await findCareerUrl(c.website!).catch(() => null);
    if (careerUrl) await prisma.company.update({ where: { id: c.id }, data: { careerUrl } });
    // To feed your job search, create a career source here using your existing model
  }));
}
```

## 5. API routes

`app/api/companies/ensure/route.ts` starts the background work:

```ts
import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { importGujaratIt } from "@/lib/import-gujarat";
import { discoverCareers } from "@/lib/careers";

export const maxDuration = 60;
const KEY = "IN-GJ-IT";

export async function POST() {
  await prisma.importJob.createMany({ data: [{ key: KEY }], skipDuplicates: true });

  const ago = (ms: number) => new Date(Date.now() - ms);
  // Only one request can win this update
  const claim = await prisma.importJob.updateMany({
    where: {
      key: KEY,
      OR: [
        { status: "idle" },
        { status: "done", endedAt: { lt: ago(7 * 86_400_000) } },
        { status: "failed", endedAt: { lt: ago(10 * 60_000) } },
        { status: "running", startedAt: { lt: ago(5 * 60_000) } },
      ],
    },
    data: { status: "running", startedAt: new Date(), error: null },
  });

  after(async () => {
    if (!claim.count) return discoverCareers();
    try {
      await importGujaratIt();
      await prisma.importJob.update({ where: { key: KEY }, data: { status: "done", endedAt: new Date() } });
    } catch (e) {
      console.error(e);
      await prisma.importJob.update({
        where: { key: KEY },
        data: { status: "failed", endedAt: new Date(), error: String(e) },
      });
    }
  });

  return NextResponse.json({ ok: true }, { status: 202 });
}
```

`app/api/companies/route.ts` reads the list:

```ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("location") ?? "";
  const city = raw.split(",")[0].trim();
  const all = !city || city.toLowerCase() === "gujarat";

  const [items, job, pending] = await Promise.all([
    prisma.company.findMany({
      where: {
        isHidden: false,
        ...(all ? {} : { city: { equals: city, mode: "insensitive" as const } }),
      },
      orderBy: { name: "asc" },
      take: 200,
    }),
    prisma.importJob.findUnique({ where: { key: "IN-GJ-IT" } }),
    prisma.company.count({ where: { website: { not: null }, careerCheckedAt: null } }),
  ]);

  return NextResponse.json({
    items,
    failed: job?.status === "failed",
    working: job?.status === "running" || pending > 0,
  });
}
```

## 6. Page component (`components/CompanyPanel.tsx`)

```tsx
"use client";
import { useEffect, useState } from "react";

type Company = {
  id: number; name: string; city: string | null;
  website: string | null; careerUrl: string | null;
};
type Data = { items: Company[]; working: boolean; failed: boolean };

export function CompanyPanel({ location, searchCount }: { location: string; searchCount: number }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!searchCount) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick(n: number) {
      try {
        await fetch("/api/companies/ensure", { method: "POST" });
        const res = await fetch(`/api/companies?location=${encodeURIComponent(location)}`);
        if (!res.ok) throw new Error();
        const next: Data = await res.json();
        if (stopped) return;
        setData(next);
        setError(false);
        if (next.working && n < 40) timer = setTimeout(() => tick(n + 1), 5000);
      } catch {
        if (!stopped) setError(true);
      }
    }
    tick(0);
    return () => { stopped = true; clearTimeout(timer); };
  }, [location, searchCount]);

  if (!searchCount) return null;

  return (
    <section>
      <h2>IT companies in {location || "Gujarat"}</h2>
      {(error || data?.failed) && <p>Could not update companies. Try again later.</p>}
      {(!data || data.working) && !error && <p>Finding companies…</p>}
      {data && !data.working && data.items.length === 0 && <p>No companies found for this location.</p>}
      <ul>
        {data?.items.map((c) => (
          <li key={c.id}>
            <strong>{c.name}</strong> {c.city && `· ${c.city}`}{" "}
            {c.website?.startsWith("http") ? (
              <a href={c.website} target="_blank" rel="noopener noreferrer">Website</a>
            ) : "Website not listed"}{" "}
            {c.careerUrl && <a href={c.careerUrl} target="_blank" rel="noopener noreferrer">Careers</a>}
          </li>
        ))}
      </ul>
      <small>Data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></small>
    </section>
  );
}
```

## 7. Connect it to your page

Add to your existing "Find Jobs" page (it must be a client component):

```tsx
const [searched, setSearched] = useState({ location: "", count: 0 });

// inside your existing Search Jobs handler
setSearched((s) => ({ location, count: s.count + 1 }));

// below the search results block
<CompanyPanel location={searched.location} searchCount={searched.count} />
```

`location` is the value of your Location input.

## 8. Test checklist

- [ ] First search shows "Finding companies…", then a list
- [ ] Two quick searches start only one import
- [ ] "Surat" shows only Surat; empty shows all (first 200)
- [ ] A failed import shows a message and can retry after 10 minutes
- [ ] Job search still works while the import runs

## 9. Limits

- `after()` still runs inside your host's function time limit. For larger imports, use a worker or cron job.
- Career detection reads only the homepage, so links added by JavaScript are missed. Check each site's terms before collecting job data.
- The address check reduces, but does not remove, the risk of fetching internal addresses. Run this where internal services are not reachable.
- The public Overpass server is shared; keep the 7-day interval.
