import "server-only";

import { db } from "@/lib/db";

const CITIES: [string, number, number][] = [
  ["Ahmedabad", 23.0225, 72.5714],
  ["Gandhinagar", 23.2156, 72.6369],
  ["Vadodara", 22.3072, 73.1812],
  ["Surat", 21.1702, 72.8311],
  ["Rajkot", 22.3039, 70.8022],
  ["Bhavnagar", 21.7645, 72.1519],
  ["Jamnagar", 22.4707, 70.0577],
  ["Anand", 22.5645, 72.9289],
];

function cityFor(latitude: number, longitude: number): string | null {
  let best: string | null = null;
  let bestKm = 30;
  for (const [name, lat, lon] of CITIES) {
    const km = Math.hypot((latitude - lat) * 111, (longitude - lon) * 102);
    if (km < bestKm) {
      best = name;
      bestKm = km;
    }
  }
  return best;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function importFromNominatim(userAgent: string): Promise<unknown> {
  const elements: unknown[] = [];
  const seenIds = new Set<string>();

  async function search(query: string, fallbackCity: string | null = null) {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "50");

    const response = await fetch(url, {
      headers: {
        "User-Agent": userAgent,
        "Accept": "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    }).catch(() => null);
    if (!response?.ok) return;

    const text = await response.text().catch(() => "");
    let results: unknown = null;
    try {
      results = JSON.parse(text);
    } catch {
      results = null;
    }
    if (!Array.isArray(results)) return;
    for (const result of results) {
      if (!isRecord(result)) continue;
      const name = typeof result.display_name === "string"
        ? result.display_name.split(",")[0].trim()
        : "";
      const latitude = typeof result.lat === "string" ? Number(result.lat) : NaN;
      const longitude = typeof result.lon === "string" ? Number(result.lon) : NaN;
      if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;

      const placeId = typeof result.place_id === "number"
        ? String(result.place_id)
        : `${fallbackCity ?? "GJ"}:${name}`;
      if (seenIds.has(placeId)) continue;
      seenIds.add(placeId);

      elements.push({
        type: "nominatim",
        id: placeId,
        lat: latitude,
        lon: longitude,
        tags: {
          name,
          "addr:city": fallbackCity,
          office: "it",
        },
      });
    }
  }

  for (const [city] of CITIES) {
    for (const query of [
      `IT company ${city}, Gujarat, India`,
      `software company ${city}, Gujarat, India`,
      `technology company ${city}, Gujarat, India`,
    ]) {
      await search(query, city);
      await new Promise((resolve) => setTimeout(resolve, 1100));
    }
    await new Promise((resolve) => setTimeout(resolve, 1100));
  }

  for (const query of [
    "software Gujarat, India",
    "infotech Gujarat, India",
    "IT park Gujarat, India",
  ]) {
    await search(query);
    await new Promise((resolve) => setTimeout(resolve, 1100));
  }
  return { elements };
}

export async function importGujaratIt(): Promise<number> {
  const overpassUrl = process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter";
  const userAgent = process.env.APP_USER_AGENT ?? "CareerCraft/1.0";

  const query = `
    [out:json][timeout:40];
    area["ISO3166-2"="IN-GJ"]->.gj;
    (
      nwr(area.gj)["office"="it"]["name"];
      nwr(area.gj)["office"="company"]["name"~"software|infotech|technolog|infosys|infoway",i];
    );
    out center;`;

  const endpoints = [...new Set([
    overpassUrl,
    "https://overpass.kumi.systems/api/interpreter",
  ])];

  let json: unknown = null;
  for (const endpoint of endpoints) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "User-Agent": userAgent,
          "Accept": "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ data: query }),
        cache: "no-store",
        signal: AbortSignal.timeout(45_000),
      }).catch(() => null);
      if (response?.ok) {
        const text = await response.text().catch(() => "");
        try {
          const candidate: unknown = JSON.parse(text);
          if (isRecord(candidate) && Array.isArray(candidate.elements)) {
            json = candidate;
            break;
          }
        } catch {
          // The public endpoint returned an HTML/XML error page.
        }
      }
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
      }
    }
    if (json !== null) break;
  }

  if (json === null) {
    json = await importFromNominatim(userAgent);
  }
  if (!isRecord(json) || !Array.isArray(json.elements)) {
    throw new Error("Overpass returned invalid data.");
  }
  if (typeof json.remark === "string") throw new Error(json.remark);

  let imported = 0;
  for (const element of json.elements) {
    if (!isRecord(element)) continue;
    const tags = isRecord(element.tags) ? element.tags : {};
    const name = typeof tags.name === "string" ? tags.name.trim() : "";
    const latitude = typeof element.lat === "number"
      ? element.lat
      : isRecord(element.center) && typeof element.center.lat === "number"
        ? element.center.lat
        : null;
    const longitude = typeof element.lon === "number"
      ? element.lon
      : isRecord(element.center) && typeof element.center.lon === "number"
        ? element.center.lon
        : null;
    if (!name || latitude === null || longitude === null) continue;

    const rawWebsite = typeof tags.website === "string"
      ? tags.website
      : typeof tags["contact:website"] === "string"
        ? tags["contact:website"]
        : null;
    const website = rawWebsite
      ? rawWebsite.startsWith("http://") || rawWebsite.startsWith("https://")
        ? rawWebsite
        : `https://${rawWebsite}`
      : null;
    const addrCity = typeof tags["addr:city"] === "string" ? tags["addr:city"] : null;
    const addressParts = [
      typeof tags["addr:street"] === "string" ? tags["addr:street"] : null,
      addrCity,
      typeof tags["addr:postcode"] === "string" ? tags["addr:postcode"] : null,
    ].filter((part): part is string => Boolean(part));

    await db.query(
      `insert into find_jobs_companies (
         source, source_id, name, city, category, address, phone, website,
         latitude, longitude, last_seen_at
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
       on conflict (source, source_id) do update set
         name = excluded.name,
         city = excluded.city,
         category = excluded.category,
         address = excluded.address,
         phone = excluded.phone,
         website = excluded.website,
         latitude = excluded.latitude,
         longitude = excluded.longitude,
         last_seen_at = now()`,
      [
        "osm",
        `${String(element.type ?? "element")}/${String(element.id ?? "")}`,
        name,
        cityFor(latitude, longitude) ?? addrCity,
        typeof tags.office === "string" ? tags.office : null,
        addressParts.join(", ") || null,
        typeof tags.phone === "string"
          ? tags.phone
          : typeof tags["contact:phone"] === "string"
            ? tags["contact:phone"]
            : null,
        website,
        latitude,
        longitude,
      ],
    );
    imported += 1;
  }
  return imported;
}
