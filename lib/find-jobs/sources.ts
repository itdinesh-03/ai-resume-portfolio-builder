import "server-only";

import type { CareerProvider, CareerSource, NormalizedJob, WorkplaceType } from "./types";

const SKILL_NAMES = [
  "Node.js", "React", "Python", "Angular", "Next.js", "TypeScript", "JavaScript",
  "Java", "C#", "C++", "Go", "Rust", "Ruby", "PHP", "Django", "FastAPI",
  "Express.js", "Spring", ".NET", "PostgreSQL", "MySQL", "MongoDB", "Redis",
  "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes", "Terraform",
  "GraphQL", "REST", "HTML", "CSS", "Tailwind CSS", "Vue.js", "Svelte",
];

type ProviderJob = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max = 12_000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function plainText(value: unknown): string {
  return text(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 12_000);
}

function date(value: unknown): string | null {
  const parsed = typeof value === "number"
    ? new Date(value < 10_000_000_000 ? value * 1000 : value)
    : typeof value === "string"
      ? new Date(value)
      : null;
  return parsed && Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null;
}

function safeOriginalUrl(value: unknown, provider: CareerProvider): string | null {
  const raw = text(value, 2_000);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const allowedHosts: Record<CareerProvider, string[]> = {
      greenhouse: ["boards.greenhouse.io", "job-boards.greenhouse.io"],
      lever: ["jobs.lever.co"],
      ashby: ["jobs.ashbyhq.com"],
    };
    if (url.protocol !== "https:" || !allowedHosts[provider].includes(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function extractSkills(description: string, title: string): string[] {
  const content = `${title} ${description}`;
  return SKILL_NAMES.filter((skill) => {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^\\w.+#])${escaped}($|[^\\w.+#])`, "i").test(content);
  });
}

function workplace(value: unknown, location: string): WorkplaceType {
  const normalized = text(value, 80).toLowerCase();
  if (normalized.includes("remote") || /\bremote\b/i.test(location)) return "remote";
  if (normalized.includes("hybrid") || /\bhybrid\b/i.test(location)) return "hybrid";
  if (
    normalized.includes("office") || normalized.includes("onsite") ||
    normalized.includes("on-site") || /\bon[- ]?site\b/i.test(location)
  ) return "onsite";
  return "unknown";
}

function salary(value: unknown): {
  min: number | null;
  max: number | null;
  currency: string | null;
  period: string | null;
} {
  if (!isRecord(value)) return { min: null, max: null, currency: null, period: null };
  const compensation = isRecord(value.compensation) ? value.compensation : value;
  const amount = (candidate: unknown) =>
    typeof candidate === "number" && Number.isFinite(candidate) && candidate >= 0
      ? candidate
      : null;
  const currency = text(compensation.currencyCode ?? compensation.currency, 10);
  const period = text(compensation.interval ?? compensation.period, 40);
  return {
    min: amount(compensation.minValue ?? compensation.min),
    max: amount(compensation.maxValue ?? compensation.max),
    currency: currency || null,
    period: period || null,
  };
}

function normalizeRecord(record: ProviderJob, source: CareerSource): NormalizedJob | null {
  const provider = source.provider;
  let externalId = "";
  let title = "";
  let location = "";
  let employmentType = "";
  let workplaceType: unknown;
  let description = "";
  let postedAt: string | null = null;
  let originalUrl: string | null = null;
  let pay: unknown = null;

  if (provider === "greenhouse") {
    const locationRecord = isRecord(record.location) ? record.location : {};
    externalId = text(record.id, 200);
    title = text(record.title, 300);
    location = text(locationRecord.name, 300);
    description = plainText(record.content);
    postedAt = date(record.created_at);
    originalUrl = safeOriginalUrl(record.absolute_url, provider);
  } else if (provider === "lever") {
    const categories = isRecord(record.categories) ? record.categories : {};
    externalId = text(record.id, 200);
    title = text(record.text, 300);
    location = text(categories.location, 300);
    employmentType = text(categories.commitment, 100);
    description = plainText(record.descriptionPlain ?? record.description);
    postedAt = date(record.createdAt);
    originalUrl = safeOriginalUrl(record.hostedUrl, provider);
  } else {
    externalId = text(record.id, 200);
    title = text(record.title, 300);
    location = text(record.location, 300);
    employmentType = text(record.employmentType, 100);
    workplaceType = record.workplaceType;
    description = plainText(record.descriptionHtml ?? record.description);
    postedAt = date(record.publishedAt);
    originalUrl = safeOriginalUrl(record.jobUrl ?? record.applyUrl, provider);
    pay = record.compensation;
  }

  if (!externalId || !title || !originalUrl) return null;
  const normalizedSalary = salary(pay);
  return {
    id: `${source.id}:${externalId}`,
    sourceId: source.id,
    externalJobId: externalId,
    title,
    company: source.companyName,
    location: location || null,
    workplaceType: workplace(workplaceType, location),
    employmentType: employmentType || null,
    skills: extractSkills(description, title),
    salaryMin: normalizedSalary.min,
    salaryMax: normalizedSalary.max,
    salaryCurrency: normalizedSalary.currency,
    salaryPeriod: normalizedSalary.period,
    experienceMinYears: null,
    experienceMaxYears: null,
    postedAt,
    originalUrl,
    description: description || null,
    sourceLabel: "Company careers page",
    firstSeenAt: "",
    lastCheckedAt: "",
    status: "active",
  };
}

function providerEndpoint(provider: CareerProvider, boardId: string): string {
  const board = encodeURIComponent(boardId);
  if (provider === "greenhouse") {
    return `https://boards-api.greenhouse.io/v1/boards/${board}/jobs?content=true`;
  }
  if (provider === "lever") return `https://api.lever.co/v0/postings/${board}?mode=json`;
  return `https://api.ashbyhq.com/posting-api/job-board/${board}?includeCompensation=true`;
}

export async function fetchSourceJobs(source: CareerSource): Promise<NormalizedJob[]> {
  const response = await fetch(providerEndpoint(source.provider, source.boardId), {
    headers: { Accept: "application/json", "User-Agent": "CareerCraftFindJobs/1.0" },
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`${source.provider} returned HTTP ${response.status}.`);
  if (!response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    throw new Error(`${source.provider} returned a non-JSON response.`);
  }
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > 2_000_000) throw new Error("The career source returned an oversized response.");
  const raw = await response.text();
  if (new TextEncoder().encode(raw).byteLength > 2_000_000) {
    throw new Error("The career source returned an oversized response.");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw new Error("The career source returned invalid JSON.");
  }
  const records = source.provider === "greenhouse"
    ? isRecord(payload) && Array.isArray(payload.jobs) ? payload.jobs
      : null
    : source.provider === "ashby"
      ? isRecord(payload) && Array.isArray(payload.jobs) ? payload.jobs
        : null
      : Array.isArray(payload) ? payload
        : null;
  if (!records) throw new Error("The career source response did not contain a job list.");
  return records
    .filter(isRecord)
    .slice(0, 500)
    .flatMap((record) => {
      const normalized = normalizeRecord(record, source);
      return normalized ? [normalized] : [];
    });
}
