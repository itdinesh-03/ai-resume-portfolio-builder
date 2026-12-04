import "server-only";

import { request as httpsRequest } from "node:https";
import type { JobFilters, JobListing } from "./types";

export interface JobSearchProvider {
  readonly id: string;
  search(filters: JobFilters, page: number, pageSize: number): Promise<{ jobs: JobListing[]; hasMore: boolean }>;
}

type AdzunaJob = {
  id?: unknown;
  title?: unknown;
  company?: { display_name?: unknown };
  location?: { display_name?: unknown };
  description?: unknown;
  redirect_url?: unknown;
  created?: unknown;
  salary_min?: unknown;
  salary_max?: unknown;
  contract_time?: unknown;
  contract_type?: unknown;
};

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asSalary(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}

export class JobProviderError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "JobProviderError";
  }
}

function requestAdzuna(url: string): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let responseBytes = 0;
    const request = httpsRequest(
      url,
      {
        method: "GET",
        family: 4,
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(15_000),
      },
      (response) => {
        response.on("data", (chunk: Buffer | string) => {
          const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          responseBytes += bytes.byteLength;
          if (responseBytes > 2_000_000) {
            request.destroy(new JobProviderError("Adzuna returned an oversized response.", 502));
            return;
          }
          chunks.push(bytes);
        });
        response.on("end", () => {
          resolve({
            status: response.statusCode ?? 0,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
        response.on("aborted", () => reject(new Error("Adzuna closed the response unexpectedly.")));
        response.on("error", reject);
      },
    );
    request.on("error", reject);
    request.end();
  });
}

export class AdzunaProvider implements JobSearchProvider {
  readonly id = "adzuna";

  async search(filters: JobFilters, page: number, pageSize: number) {
    const appId = process.env.ADZUNA_APP_ID?.trim();
    const appKey = process.env.ADZUNA_APP_KEY?.trim();
    if (!appId || !appKey) {
      throw new JobProviderError("Configure ADZUNA_APP_ID and ADZUNA_APP_KEY to enable job search.", 503);
    }

    const country = (process.env.ADZUNA_COUNTRY ?? "in").trim().toLowerCase();
    if (!/^[a-z]{2}$/.test(country)) {
      throw new JobProviderError("ADZUNA_COUNTRY must be a two-letter country code.", 503);
    }

    const searchTerms = [
      filters.title || filters.skills[0] || "",
      filters.experienceLevel,
      filters.workMode === "any" ? "" : filters.workMode,
    ].filter(Boolean).join(" ").slice(0, 500);
    const params = new URLSearchParams({
      app_id: appId,
      app_key: appKey,
      results_per_page: String(pageSize),
      what: searchTerms,
      "content-type": "application/json",
    });
    if (filters.location) params.set("where", filters.location);
    if (filters.minSalary !== null) params.set("salary_min", String(filters.minSalary));
    if (filters.maxSalary !== null) params.set("salary_max", String(filters.maxSalary));
    if (filters.postedWithin !== null) params.set("max_days_old", String(filters.postedWithin));
    if (filters.employmentType === "permanent") params.set("full_time", "1");
    if (filters.employmentType === "contract") params.set("contract", "1");
    if (filters.employmentType === "part_time") params.set("part_time", "1");

    let response: { status: number; body: string };
    try {
      response = await requestAdzuna(
        `https://api.adzuna.com/v1/api/jobs/${country}/search/${page}?${params.toString()}`,
      );
    } catch (error) {
      if (error instanceof JobProviderError) throw error;
      const cause = error instanceof Error ? error.cause : null;
      const causeCode =
        typeof cause === "object" && cause !== null && "code" in cause &&
        typeof cause.code === "string" && /^[A-Z0-9_]+$/.test(cause.code)
          ? cause.code
          : null;
      const failureCode = error instanceof Error && error.name === "TimeoutError"
        ? "TIMEOUT"
        : causeCode;
      console.error(`Adzuna connection failed${failureCode ? ` (${failureCode})` : ""}.`);
      throw new JobProviderError(
        failureCode
          ? `Could not connect to Adzuna (${failureCode}). Check server network access and try again.`
          : "Could not connect to Adzuna. Check server network access and try again.",
        502,
      );
    }
    if (response.status < 200 || response.status >= 300) {
      const guidance = response.status === 401 || response.status === 403
        ? "Check that the Adzuna app ID and key are valid and enabled."
        : response.status === 404
          ? "Check that the configured Adzuna country code is supported."
          : response.status === 429
            ? "The Adzuna API usage limit may have been reached."
            : response.status === 400
              ? "Adzuna rejected the search parameters. Try simpler filters."
              : "The Adzuna service may be temporarily unavailable.";
      console.error(`Adzuna job search returned HTTP ${response.status}. ${guidance}`);
      throw new JobProviderError(
        `Adzuna job search failed (HTTP ${response.status}). ${guidance}`,
        502,
      );
    }

    let payload: unknown;
    try {
      payload = JSON.parse(response.body);
    } catch {
      throw new JobProviderError("The job search provider returned an invalid response.", 502);
    }
    if (typeof payload !== "object" || payload === null || !Array.isArray((payload as { results?: unknown }).results)) {
      throw new JobProviderError("The job search provider returned an invalid response.", 502);
    }

    const records = (payload as { results: AdzunaJob[] }).results;
    const jobs = records.flatMap((record): JobListing[] => {
      const id = asText(record.id);
      const title = asText(record.title).trim();
      const url = asText(record.redirect_url).trim();
      if (!id || !title || !url) return [];
      let safeUrl: URL;
      try {
        safeUrl = new URL(url);
      } catch {
        return [];
      }
      if (safeUrl.protocol !== "https:") return [];
      const location = asText(record.location?.display_name);
      const description = asText(record.description);
      const company = asText(record.company?.display_name);
      if (filters.company && !company.toLowerCase().includes(filters.company.toLowerCase())) return [];
      if (
        filters.workMode !== "any" &&
        !new RegExp(filters.workMode === "onsite" ? "on[- ]?site|in[- ]office" : filters.workMode, "i")
          .test(`${location} ${description}`)
      ) return [];
      return [{
        id: `adzuna:${id}`,
        source: "Adzuna",
        title,
        company,
        location,
        description: description.slice(0, 12_000),
        url: safeUrl.toString(),
        postedAt: asText(record.created) || null,
        salaryMin: asSalary(record.salary_min),
        salaryMax: asSalary(record.salary_max),
        employmentType: [record.contract_time, record.contract_type].map(asText).filter(Boolean).join(" · "),
      }];
    });
    const count = typeof (payload as { count?: unknown }).count === "number"
      ? (payload as { count: number }).count
      : null;
    return { jobs, hasMore: count !== null ? page * pageSize < count : records.length === pageSize };
  }
}

export const jobSearchProviders: Record<string, JobSearchProvider> = {
  adzuna: new AdzunaProvider(),
};
