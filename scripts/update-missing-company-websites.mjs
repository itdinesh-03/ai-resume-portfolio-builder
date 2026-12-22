import fs from "node:fs/promises";

const JSON_PATH = new URL("../company-data/company-data.json", import.meta.url);
const dryRun = process.argv.includes("--dry-run");
const delayMs = 250;

const commonWords = new Set([
  "ait",
  "global",
  "gujarat",
  "inc",
  "india",
  "infotech",
  "it",
  "lab",
  "labs",
  "limited",
  "llc",
  "llp",
  "private",
  "pvt",
  "service",
  "services",
  "solution",
  "solutions",
  "system",
  "systems",
  "technology",
  "technologies",
  "the",
  "web",
]);

function compact(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function distinctiveWords(name) {
  return [...new Set(
    name
      .replace(/\([^)]*\)/g, " ")
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter((word) => word.length >= 4 && !commonWords.has(word))
      .map(compact) ?? [],
  )];
}

function candidateHosts(name) {
  const words = name
    .replace(/\([^)]*\)/g, " ")
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.filter((word) => word.length >= 4) ?? [];
  const firstWord = words.find((word) => !commonWords.has(word)) ?? "";
  const compactName = compact(name
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(pvt|private|limited|llp|inc|technologies|technology|solutions|solution|infotech|services|service|india|gujarat)\b/gi, " "));
  const brands = [...new Set([compactName, compact(firstWord)].filter((word) => word.length >= 4))];
  const hosts = [];

  for (const brand of brands) {
    for (const suffix of [".com", ".in", ".io", ".co", ".net", ".ai", ".tech", ".info"]) {
      hosts.push(`${brand}${suffix}`);
    }
  }

  return [...new Set(hosts)];
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "CareerCraft company website verifier/1.0" },
    redirect: "follow",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) return null;
  return { url: response.url, text: await response.text() };
}

async function verifyCompany(name, host) {
  const result = await fetchText(`https://${host}`).catch(() => null);
  if (!result) return null;

  const finalUrl = new URL(result.url);
  if (!["http:", "https:"].includes(finalUrl.protocol)) return null;

  const finalHost = finalUrl.hostname.toLowerCase().replace(/^www\./, "");
  const visibleText = result.text
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();

  const words = distinctiveWords(name);
  const primary = words[0];
  const hostCompact = compact(finalHost);
  if (!primary) return null;

  if (!hostCompact.includes(primary)) {
    return null;
  }

  return `${finalUrl.protocol}//${finalHost}/`;
}

async function searchCandidates(name) {
  const query = encodeURIComponent(`"${name}" Ahmedabad Gujarat`);
  const response = await fetch(
    `https://www.bing.com/search?format=rss&q=${query}`,
    {
      headers: { "User-Agent": "CareerCraft company website verifier/1.0" },
      signal: AbortSignal.timeout(15_000),
    },
  ).catch(() => null);
  if (!response?.ok) return [];

  const xml = await response.text();
  const links = [];
  for (const match of xml.matchAll(/<item>[\s\S]*?<link>(.*?)<\/link>/gi)) {
    const url = match[1].replace(/&amp;/g, "&").trim();
    try {
      const hostname = new URL(url).hostname.toLower();
      if (
        hostname &&
        !/^(www\.)?(linkedin|facebook|zaubacorp|thecompanycheck|filesure|apollo|crunchbase|glassdoor|clutch|goodfirms)\./.test(hostname)
      ) {
        links.push(hostname.replace(/^www\./, ""));
      }
    } catch {
      // Ignore malformed search results.
    }
  }
  return [...new Set(links)].slice(0, 8);
}

const companies = JSON.parse(await fs.readFile(JSON_PATH, "utf8"));
const missing = companies.filter((company) => !company.website);
const updated = [];
const unresolved = [];

for (const company of missing) {
  let verifiedUrl = null;
  const hosts = [...new Set([
    ...await searchCandidates(company.name),
    ...candidateHosts(company.name),
  ])];

  for (const host of hosts) {
    verifiedUrl = await verifyCompany(company.name, host).catch(() => null);
    if (verifiedUrl) break;
  }

  if (verifiedUrl) {
    updated.push({ name: company.name, website: verifiedUrl });
    if (!dryRun) {
      company.website = verifiedUrl;
      company.website_verified = true;
    }
  } else {
    unresolved.push(company.name);
  }

  await sleep(delayMs);
}

if (!dryRun) {
  await fs.writeFile(JSON_PATH, `${JSON.stringify(companies, null, 2)}\n`);
}

console.log(JSON.stringify({
  dryRun,
  scanned: missing.length,
  updated: updated.length,
  unresolved: unresolved.length,
  matches: updated,
  unresolvedNames: unresolved,
}, null, 2));
