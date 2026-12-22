"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { NormalizedJob, SearchResponse } from "@/lib/find-jobs/types";

type Filters = {
  location: string;
  roleInput: string;
  roles: string[];
  technologyInput: string;
  technologies: string[];
  experience: string;
  employmentType: string;
  workplaceType: string;
  postedWithin: string;
  minSalary: string;
  maxSalary: string;
  sort: "newest" | "relevance" | "company";
};

const initialFilters: Filters = {
  location: "",
  roleInput: "",
  roles: [],
  technologyInput: "",
  technologies: [],
  experience: "",
  employmentType: "",
  workplaceType: "",
  postedWithin: "",
  minSalary: "",
  maxSalary: "",
  sort: "newest",
};

const technologyOptions = [
  "Node.js", "React", "Python", "Angular", "Next.js", "TypeScript",
  "JavaScript", "Java", "PostgreSQL", "MongoDB", "AWS", "Docker",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function requestJson(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, init);
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The job service returned an invalid response.");
  }
  if (!response.ok) {
    throw new Error(
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : `The request failed (${response.status}).`,
    );
  }
  return payload;
}

function parseJob(value: unknown): NormalizedJob | null {
  if (
    !isRecord(value) || typeof value.id !== "string" ||
    typeof value.title !== "string" || typeof value.company !== "string" ||
    typeof value.originalUrl !== "string"
  ) return null;
  let originalUrl: URL;
  try {
    originalUrl = new URL(value.originalUrl);
    if (originalUrl.protocol !== "https:") return null;
  } catch {
    return null;
  }
  return {
    id: value.id,
    sourceId: typeof value.sourceId === "number" ? value.sourceId : 0,
    externalJobId: typeof value.externalJobId === "string" ? value.externalJobId : "",
    title: value.title,
    company: value.company,
    location: typeof value.location === "string" ? value.location : null,
    workplaceType: value.workplaceType === "remote" || value.workplaceType === "hybrid" ||
      value.workplaceType === "onsite" ? value.workplaceType : "unknown",
    employmentType: typeof value.employmentType === "string" ? value.employmentType : null,
    skills: Array.isArray(value.skills) ? value.skills.filter((skill): skill is string => typeof skill === "string") : [],
    salaryMin: typeof value.salaryMin === "number" ? value.salaryMin : null,
    salaryMax: typeof value.salaryMax === "number" ? value.salaryMax : null,
    salaryCurrency: typeof value.salaryCurrency === "string" ? value.salaryCurrency : null,
    salaryPeriod: typeof value.salaryPeriod === "string" ? value.salaryPeriod : null,
    experienceMinYears: typeof value.experienceMinYears === "number" ? value.experienceMinYears : null,
    experienceMaxYears: typeof value.experienceMaxYears === "number" ? value.experienceMaxYears : null,
    postedAt: typeof value.postedAt === "string" ? value.postedAt : null,
    originalUrl: originalUrl.toString(),
    description: typeof value.description === "string" ? value.description : null,
    sourceLabel: typeof value.sourceLabel === "string" ? value.sourceLabel : "Company careers page",
    firstSeenAt: typeof value.firstSeenAt === "string" ? value.firstSeenAt : "",
    lastCheckedAt: typeof value.lastCheckedAt === "string" ? value.lastCheckedAt : "",
    status: value.status === "expired" || value.status === "possibly_expired" ? value.status : "active",
    matchedSkills: Array.isArray(value.matchedSkills)
      ? value.matchedSkills.filter((skill): skill is string => typeof skill === "string")
      : [],
    isSaved: value.isSaved === true,
  };
}

function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function formatExperience(min: number | null, max: number | null): string | null {
  if (min !== null && max !== null) return `${min}–${max} years`;
  if (min !== null) return `${min}+ years`;
  if (max !== null) return `Up to ${max} years`;
  return null;
}

function formatSalary(job: NormalizedJob): string | null {
  if (job.salaryMin === null && job.salaryMax === null) return null;
  const amount = job.salaryMin !== null && job.salaryMax !== null
    ? `${job.salaryMin}–${job.salaryMax}`
    : job.salaryMin !== null
      ? `${job.salaryMin}+`
      : `Up to ${job.salaryMax}`;
  return `${job.salaryCurrency ? `${job.salaryCurrency} ` : ""}${amount}${job.salaryPeriod ? ` / ${job.salaryPeriod}` : ""}`;
}

function technologyList(value: string): string[] {
  return [...new Set(value.split(/[,\n;]/).map((item) => item.trim()).filter(Boolean))].slice(0, 20);
}

type Company = {
  id: number;
  name: string;
  city: string | null;
  category: string | null;
  address: string | null;
  website: string | null;
  career_url: string | null;
};

function JobIcon({ name }: { name: "briefcase" | "location" | "calendar" | "clock" | "filter" | "bookmark" }) {
  const paths = {
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    filter: <path d="M4 5h16l-6.5 7.5V19l-3 1v-7.5L4 5Z" />,
    bookmark: <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z" />,
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      {paths[name]}
    </svg>
  );
}

export default function FindJobsPage() {
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [hasSearched, setHasSearched] = useState(false);
  const [jobs, setJobs] = useState<NormalizedJob[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [companies, setCompanies] = useState(0);
  const [sourcesChecked, setSourcesChecked] = useState(0);
  const [sourcesWithErrors, setSourcesWithErrors] = useState(0);
  const [staleSources, setStaleSources] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [locationSuggestions, setLocationSuggestions] = useState<string[]>([]);
  const [roleSuggestions, setRoleSuggestions] = useState<string[]>([]);
  const [salaryFilterAvailable, setSalaryFilterAvailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeJob, setActiveJob] = useState<NormalizedJob | null>(null);
  const [companiesList, setCompaniesList] = useState<Company[]>([]);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [companyPage, setCompanyPage] = useState(1);

  useEffect(() => {
    let active = true;
    void requestJson("/api/find-jobs/suggestions")
      .then((payload) => {
        if (!active || !isRecord(payload)) return;
        setLocationSuggestions(Array.isArray(payload.locations)
          ? payload.locations.filter((item): item is string => typeof item === "string")
          : []);
        setRoleSuggestions(Array.isArray(payload.roles)
          ? payload.roles.filter((item): item is string => typeof item === "string")
          : []);
        setSalaryFilterAvailable(payload.salaryAvailable === true);
      })
      .catch((suggestionError: unknown) => {
        if (active) setError(suggestionError instanceof Error ? suggestionError.message : "Could not load search suggestions.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    void fetch("/api/companies")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load companies.");
        const payload = await response.json() as { items?: Company[] };
        if (active) setCompaniesList(Array.isArray(payload.items) ? payload.items : []);
      })
      .catch(() => {
        if (active) setCompaniesList([]);
      })
      .finally(() => {
        if (active) setLoadingCompanies(false);
      });
    return () => { active = false; };
  }, []);

  async function search(cursor = "0", append = false, nextFilters = filters) {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({
      location: nextFilters.location,
      experience: nextFilters.experience,
      employmentType: nextFilters.employmentType,
      workplaceType: nextFilters.workplaceType,
      postedWithin: nextFilters.postedWithin,
      minSalary: nextFilters.minSalary,
      maxSalary: nextFilters.maxSalary,
      sort: nextFilters.sort,
      cursor,
    });
    for (const role of nextFilters.roles) params.append("role", role);
    for (const technology of nextFilters.technologies) params.append("technology", technology);
    try {
      const payload = await requestJson(`/api/find-jobs/search?${params.toString()}`);
      if (!isRecord(payload) || !Array.isArray(payload.items)) throw new Error("The job service returned invalid search results.");
      const items = payload.items.flatMap((item) => {
        const parsed = parseJob(item);
        return parsed ? [parsed] : [];
      });
      const result: SearchResponse = {
        items,
        nextCursor: typeof payload.nextCursor === "string" ? payload.nextCursor : null,
        total: typeof payload.total === "number" ? payload.total : 0,
        companies: typeof payload.companies === "number" ? payload.companies : 0,
        sourcesChecked: typeof payload.sourcesChecked === "number" ? payload.sourcesChecked : 0,
        sourcesWithErrors: typeof payload.sourcesWithErrors === "number" ? payload.sourcesWithErrors : 0,
        staleSources: typeof payload.staleSources === "number" ? payload.staleSources : 0,
        lastUpdatedAt: typeof payload.lastUpdatedAt === "string" ? payload.lastUpdatedAt : null,
        salaryFilterAvailable: payload.salaryFilterAvailable === true,
        locationSuggestions: Array.isArray(payload.locationSuggestions)
          ? payload.locationSuggestions.filter((item): item is string => typeof item === "string")
          : [],
        roleSuggestions: Array.isArray(payload.roleSuggestions)
          ? payload.roleSuggestions.filter((item): item is string => typeof item === "string")
          : [],
      };
      setJobs((current) => append ? [...current, ...result.items] : result.items);
      setNextCursor(result.nextCursor);
      setTotal(result.total);
      setCompanies(result.companies);
      setSourcesChecked(result.sourcesChecked);
      setSourcesWithErrors(result.sourcesWithErrors);
      setStaleSources(result.staleSources);
      setLastUpdatedAt(result.lastUpdatedAt);
      setSalaryFilterAvailable(result.salaryFilterAvailable);
      setLocationSuggestions(result.locationSuggestions);
      setRoleSuggestions(result.roleSuggestions);
      setHasSearched(true);
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Could not search jobs.");
    } finally {
      setLoading(false);
    }
  }

  function addTechnologies() {
    setCompanyPage(1);
    const added = technologyList(filters.technologyInput);
    setFilters((current) => ({
      ...current,
      technologies: [...new Set([...current.technologies, ...added])].slice(0, 20),
      technologyInput: "",
    }));
  }

  function addRoles() {
    setCompanyPage(1);
    const added = technologyList(filters.roleInput);
    setFilters((current) => ({
      ...current,
      roles: [...new Set([...current.roles, ...added])].slice(0, 20),
      roleInput: "",
    }));
  }

  function removeRole(role: string) {
    setCompanyPage(1);
    setFilters((current) => ({
      ...current,
      roles: current.roles.filter((item) => item !== role),
    }));
  }

  function removeTechnology(technology: string) {
    setCompanyPage(1);
    setFilters((current) => ({
      ...current,
      technologies: current.technologies.filter((item) => item !== technology),
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextFilters = {
      ...filters,
      roles: [...new Set([...filters.roles, ...technologyList(filters.roleInput)])],
      technologies: [...new Set([...filters.technologies, ...technologyList(filters.technologyInput)])],
    };
    setCompanyPage(1);
    setFilters(nextFilters);
    void search("0", false, nextFilters);
  }

  const filteredCompanies = companiesList.filter((company) => {
    const location = filters.location.trim().toLowerCase();
    if (location && location !== "remote" && !(company.city ?? "").toLowerCase().includes(location)) return false;
    if (location === "remote") return false;
    const terms = [
      ...filters.roles,
      ...filters.technologies,
      filters.roleInput,
      filters.technologyInput,
    ].map((term) => term.trim().toLowerCase()).filter(Boolean);
    if (terms.length === 0) return true;
    const searchable = `${company.name} ${company.city ?? ""} ${company.category ?? ""} ${company.address ?? ""}`.toLowerCase();
    return terms.some((term) => searchable.includes(term));
  });
  const companyPageSize = 10;
  const companyPageCount = Math.max(1, Math.ceil(filteredCompanies.length / companyPageSize));
  const currentCompanyPage = Math.min(companyPage, companyPageCount);
  const pagedCompanies = filteredCompanies.slice(
    (currentCompanyPage - 1) * companyPageSize,
    currentCompanyPage * companyPageSize,
  );

  return (
    <main className="mx-auto max-w-[1240px] px-3 py-5 sm:px-5 lg:px-7">
      <section className="rounded-2xl bg-[#f7faf8] px-4 py-5 sm:px-7">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-full bg-[#dbe9df] text-[#215c43] sm:size-16">
            <JobIcon name="briefcase" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[#17211b] sm:text-3xl">
              Find Jobs that match your skills
            </h1>
            <p className="mt-1 text-xs text-[#526258] sm:text-base">
              Discover opportunities from company career pages.
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-4 grid gap-x-4 gap-y-3 rounded-xl border border-[#e1e6e0] bg-white/85 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-12">
          <label className="block lg:col-span-3">
            <span className="mb-1 block text-[10px] font-bold text-[#425148]">Location</span>
            <input list="find-jobs-locations" value={filters.location} onChange={(event) => { setCompanyPage(1); setFilters({ ...filters, location: event.target.value }); }} placeholder="Any location" className="h-9 w-full rounded-lg border border-[#dfe5df] px-3 text-xs outline-none focus:border-[#2f7958] focus:ring-2 focus:ring-[#2f7958]/15" />
            <datalist id="find-jobs-locations">{locationSuggestions.map((location) => <option key={location} value={location} />)}<option value="Remote" /></datalist>
          </label>
          <div className="lg:col-span-4">
            <label htmlFor="find-jobs-roles" className="mb-1 block text-[10px] font-bold text-[#425148]">Job roles</label>
            <div className="flex min-h-9 flex-wrap items-center gap-1 rounded-lg border border-[#dfe5df] bg-white p-1.5">
              {filters.roles.map((role) => (
                <button key={role} type="button" onClick={() => removeRole(role)} aria-label={`Remove ${role}`} className="rounded-full bg-[#edf4ef] px-2 py-1 text-[10px] font-medium text-[#215c43]">
                  {role} <span aria-hidden="true">×</span>
                </button>
              ))}
              <input id="find-jobs-roles" list="find-jobs-role-options" value={filters.roleInput} onChange={(event) => { setCompanyPage(1); setFilters({ ...filters, roleInput: event.target.value }); }} onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault();
                  addRoles();
                }
              }} onBlur={addRoles} placeholder={filters.roles.length ? "Add another" : "e.g. Full-Stack Developer"} className="min-w-36 flex-1 px-1 py-1 text-[10px] outline-none" />
              <datalist id="find-jobs-role-options">{roleSuggestions.map((role) => <option key={role} value={role} />)}</datalist>
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-5">
            <label htmlFor="find-jobs-technologies" className="mb-1 block text-[10px] font-bold text-[#425148]">Technologies</label>
            <div className="flex min-h-9 flex-wrap items-center gap-1 rounded-lg border border-[#dfe5df] bg-white p-1.5">
              {filters.technologies.map((technology) => (
                <button key={technology} type="button" onClick={() => removeTechnology(technology)} aria-label={`Remove ${technology}`} className="rounded-full bg-[#edf4ef] px-2 py-1 text-[10px] font-medium text-[#215c43]">
                  {technology} <span aria-hidden="true">×</span>
                </button>
              ))}
              <input id="find-jobs-technologies" list="find-jobs-technology-options" value={filters.technologyInput} onChange={(event) => { setCompanyPage(1); setFilters({ ...filters, technologyInput: event.target.value }); }} onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault();
                  addTechnologies();
                }
              }} onBlur={addTechnologies} placeholder={filters.technologies.length ? "Add another" : "e.g. React, Python"} className="min-w-32 flex-1 px-1 py-1 text-[10px] outline-none" />
              <datalist id="find-jobs-technology-options">{technologyOptions.map((technology) => <option key={technology} value={technology} />)}</datalist>
            </div>
          </div>
          <label className="block lg:col-span-3">
            <span className="mb-1 block text-[10px] font-bold text-[#425148]">Experience</span>
            <select value={filters.experience} onChange={(event) => setFilters({ ...filters, experience: event.target.value })} className="h-9 w-full rounded-lg border border-[#dfe5df] bg-white px-3 text-xs">
              <option value="">Any experience</option><option value="fresher">Fresher</option><option value="1-3">1–3 years</option><option value="3-5">3–5 years</option><option value="5+">5+ years</option>
            </select>
          </label>
          <label className="block lg:col-span-3">
            <span className="mb-1 block text-[10px] font-bold text-[#425148]">Employment type</span>
            <select value={filters.employmentType} onChange={(event) => setFilters({ ...filters, employmentType: event.target.value })} className="h-9 w-full rounded-lg border border-[#dfe5df] bg-white px-3 text-xs">
              <option value="">Any type</option><option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option>
            </select>
          </label>
          <label className="flex min-h-9 items-center gap-2 text-xs font-medium text-[#425148] lg:col-span-2">
            <span>Remote jobs</span>
            <input type="checkbox" checked={filters.workplaceType === "remote"} onChange={(event) => setFilters({ ...filters, workplaceType: event.target.checked ? "remote" : "" })} className="size-4 accent-[#2f7958]" />
          </label>
          <button type="submit" disabled={loading} className="flex h-9 items-center justify-center gap-2 rounded-lg bg-[#215c43] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#184a35] disabled:opacity-60 lg:col-span-4">
            <JobIcon name="briefcase" /> {loading ? "Searching…" : "Search Jobs"}
          </button>
        </form>
      </section>

      {error && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          <span>{error}</span>
          <button type="button" onClick={() => void search()} className="font-bold underline">Retry</button>
        </div>
      )}

      {hasSearched && (
        <section aria-label="Job search results" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#e1e6e0] bg-[#f7f9f6] px-3 py-2.5 text-[11px] text-[#425148] sm:px-4">
          <span className="flex items-center gap-1.5"><JobIcon name="briefcase" /><strong className="text-[#2f7958]">{total}</strong> jobs found</span>
          <span className="hidden h-4 border-l border-[#cbd9ce] sm:block" />
          <span><strong>{companies}</strong> companies</span>
          <span className="hidden h-4 border-l border-[#cbd9ce] sm:block" />
          <span>{sourcesChecked} sources checked</span>
          <label className="ml-auto flex items-center gap-1.5 font-medium">
            Sort by:
            <select value={filters.sort} onChange={(event) => setFilters({ ...filters, sort: event.target.value as Filters["sort"] })} className="rounded-md border border-[#dce3dc] bg-white px-2 py-1 text-[10px] font-semibold text-[#425148]">
              <option value="newest">Newest first</option><option value="relevance">Most relevant</option><option value="company">Company name</option>
            </select>
          </label>
          <button type="button" onClick={() => void search()} className="rounded-md border border-[#dce3dc] bg-white px-2 py-1 font-bold text-[#215c43]">Update results</button>
          {lastUpdatedAt && <span className="w-full text-[10px] text-[#68746d]">Last refreshed {formatDate(lastUpdatedAt)}</span>}
        </section>
      )}

      {sourcesWithErrors > 0 && hasSearched && (
        <p role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {sourcesWithErrors} of {sourcesChecked} career sources could not be checked. Results from available sources are still shown.
        </p>
      )}
      {staleSources > 0 && hasSearched && (
        <p role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {staleSources} enabled career {staleSources === 1 ? "source has" : "sources have"} not refreshed successfully in the last 24 hours. The latest successful refresh was {formatDate(lastUpdatedAt) ?? "not available"}.
        </p>
      )}

      <div className="mt-3">
        <div className="mt-3 grid items-start gap-3 lg:grid-cols-[205px_minmax(0,1fr)]">
          <aside className="rounded-xl border border-[#e1e6e0] bg-white p-3">
            <h2 className="flex items-center gap-2 border-b border-[#edf0ec] pb-2 text-xs font-bold text-[#17211b]"><JobIcon name="filter" /> Filter results</h2>
            <fieldset className="mt-2 border-b border-[#edf0ec] pb-2">
              <legend className="mb-1 text-[10px] font-bold text-[#425148]">Date posted</legend>
              <select value={filters.postedWithin} onChange={(event) => setFilters({ ...filters, postedWithin: event.target.value })} className="w-full rounded-md border border-[#dfe5df] bg-white px-2 py-1 text-[10px]">
                <option value="">Any time</option><option value="3">Last 3 days</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
              </select>
            </fieldset>
            <fieldset className="border-b border-[#edf0ec] py-2">
              <legend className="mb-1 text-[10px] font-bold text-[#425148]">Work mode</legend>
              {["", "remote", "hybrid", "onsite"].map((mode) => (
                <label key={mode || "any"} className="flex cursor-pointer items-center gap-1.5 py-0.5 text-[10px] text-[#68746d]">
                  <input type="radio" name="find-work-mode" checked={filters.workplaceType === mode} onChange={() => setFilters({ ...filters, workplaceType: mode })} className="accent-[#2f7958]" />
                  {mode ? mode[0].toUpperCase() + mode.slice(1) : "Any work mode"}
                </label>
              ))}
            </fieldset>
            <fieldset className="border-b border-[#edf0ec] py-2">
              <legend className="mb-1 text-[10px] font-bold text-[#425148]">Experience level</legend>
              <select value={filters.experience} onChange={(event) => setFilters({ ...filters, experience: event.target.value })} className="w-full rounded-md border border-[#dfe5df] bg-white px-2 py-1 text-[10px]">
                <option value="">Any experience</option><option value="fresher">Fresher</option><option value="1-3">1–3 years</option><option value="3-5">3–5 years</option><option value="5+">5+ years</option>
              </select>
            </fieldset>
            <fieldset className="border-b border-[#edf0ec] py-2">
              <legend className="mb-1 text-[10px] font-bold text-[#425148]">Employment</legend>
              <select value={filters.employmentType} onChange={(event) => setFilters({ ...filters, employmentType: event.target.value })} className="w-full rounded-md border border-[#dfe5df] bg-white px-2 py-1 text-[10px]">
                <option value="">Any type</option><option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="contract">Contract</option><option value="internship">Internship</option>
              </select>
            </fieldset>
            {salaryFilterAvailable && <fieldset className="pt-2">
              <legend className="mb-1 text-[10px] font-bold text-[#425148]">Salary (numeric)</legend>
              <div className="flex gap-1">
                <input aria-label="Minimum salary" type="number" min="0" value={filters.minSalary} onChange={(event) => setFilters({ ...filters, minSalary: event.target.value })} placeholder="Min" className="min-w-0 w-full rounded-md border border-[#dfe5df] px-2 py-1 text-[10px]" />
                <input aria-label="Maximum salary" type="number" min="0" value={filters.maxSalary} onChange={(event) => setFilters({ ...filters, maxSalary: event.target.value })} placeholder="Max" className="min-w-0 w-full rounded-md border border-[#dfe5df] px-2 py-1 text-[10px]" />
              </div>
            </fieldset>}
            <button type="button" onClick={() => void search()} disabled={loading} className="mt-3 w-full rounded-lg bg-[#215c43] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-60">Apply filters</button>
            <button type="button" onClick={() => { setCompanyPage(1); setFilters(initialFilters); void search("0", false, initialFilters); }} className="mt-2 w-full text-[10px] font-semibold text-[#2f7958]">Clear all filters</button>
          </aside>

          <section aria-label="Matching jobs" className="space-y-2">
            {loading && jobs.length === 0 && [0, 1, 2].map((item) => <div key={item} className="h-36 animate-pulse rounded-xl border border-[#e1e6e0] bg-white" />)}
            {!loading && !hasSearched && loadingCompanies && (
              <div className="h-36 animate-pulse rounded-xl border border-[#e1e6e0] bg-white" />
            )}
            {!loading && jobs.length === 0 && (!loadingCompanies || hasSearched) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 px-1">
                  <h2 className="text-sm font-bold text-[#17211b]">{hasSearched ? "Matching companies" : "Available companies"}</h2>
                  <span className="text-[10px] text-[#68746d]">{filteredCompanies.length} companies</span>
                </div>
                {filteredCompanies.length === 0 ? (
                  <div className="rounded-xl border border-[#e1e6e0] bg-white px-5 py-10 text-center text-xs text-[#68746d]">
                    No companies found for the selected filters.
                  </div>
                ) : (
                  pagedCompanies.map((company) => {
                    const initials = company.name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((word) => word[0]?.toUpperCase())
                      .join("");
                    return (
                      <article key={company.id} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-[#e1e6e0] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,27,0.025)] sm:grid-cols-[78px_minmax(0,1fr)_auto] sm:gap-4 sm:px-4">
                        <div className="flex min-h-[68px] flex-col items-center justify-center border-r border-[#edf0ec] pr-3 text-[#2f7958]">
                          <span className="grid size-12 place-items-center rounded-xl bg-[#edf4ef] text-lg font-extrabold text-[#215c43]">{initials || "C"}</span>
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-xs font-bold text-[#17211b] sm:text-sm">{company.name}</h3>
                          <p className="mt-0.5 truncate text-[10px] text-[#526258]">{company.category === "it" ? "IT company" : company.category || "Company"}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] text-[#68746d]">
                            {company.city && (
                              <span className="flex items-center gap-0.5"><JobIcon name="location" />{company.city}, Gujarat</span>
                            )}
                            {company.address && <span>{company.address}</span>}
                          </div>
                          {company.category && (
                            <span className="mt-1 inline-flex items-center rounded-full bg-[#edf4ef] px-2 py-0.5 text-[9px] font-medium text-[#215c43]">
                              {company.category}
                            </span>
                          )}
                        </div>
                        <div className="col-start-2 flex items-center justify-end gap-2 sm:col-start-auto sm:flex-col sm:items-end sm:justify-center sm:gap-2">
                          {company.website && (
                            <a href={company.website} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-[#dfe5df] px-3 py-2 text-[10px] font-bold text-[#215c43]">
                              Website
                            </a>
                          )}
                          {company.career_url && (
                            <a href={company.career_url} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#215c43] px-3 py-2 text-[10px] font-bold text-white hover:bg-[#184a35]">
                              View careers →
                            </a>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
                {filteredCompanies.length > companyPageSize && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e1e6e0] bg-white px-3 py-2.5">
                    <span className="text-[10px] text-[#68746d]">
                      {(currentCompanyPage - 1) * companyPageSize + 1}–
                      {Math.min(currentCompanyPage * companyPageSize, filteredCompanies.length)} of {filteredCompanies.length} companies
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCompanyPage((page) => Math.max(1, page - 1))}
                        disabled={currentCompanyPage === 1}
                        className="rounded-lg border border-[#dfe5df] px-3 py-1.5 text-[10px] font-bold text-[#215c43] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <span className="text-[10px] font-bold text-[#425148]">
                        Page {currentCompanyPage} of {companyPageCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCompanyPage((page) => Math.min(companyPageCount, page + 1))}
                        disabled={currentCompanyPage === companyPageCount}
                        className="rounded-lg border border-[#dfe5df] px-3 py-1.5 text-[10px] font-bold text-[#215c43] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {jobs.map((job) => (
              <article key={job.id} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-3 rounded-xl border border-[#e1e6e0] bg-white p-3 shadow-[0_2px_8px_rgba(23,33,27,0.025)] sm:grid-cols-[78px_minmax(0,1fr)_auto] sm:gap-4 sm:px-4">
                <div className="flex min-h-[68px] flex-col items-center justify-center border-r border-[#edf0ec] pr-3 text-[#2f7958]">
                  <JobIcon name="briefcase" />
                  <span className="mt-2 max-w-full truncate text-center text-[9px] font-bold text-[#17211b]">{job.company.slice(0, 14)}</span>
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-xs font-bold text-[#17211b] sm:text-sm">{job.title}</h3>
                  <p className="mt-0.5 truncate text-[10px] text-[#526258]">{job.company}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] text-[#68746d]">
                    {job.location && <span className="flex items-center gap-0.5"><JobIcon name="location" />{job.location}</span>}
                    {job.workplaceType !== "unknown" && <span>{job.workplaceType[0].toUpperCase() + job.workplaceType.slice(1)}</span>}
                    {job.employmentType && <span>{job.employmentType}</span>}
                    {formatSalary(job) && <span>{formatSalary(job)}</span>}
                    {formatExperience(job.experienceMinYears, job.experienceMaxYears) && <span>{formatExperience(job.experienceMinYears, job.experienceMaxYears)}</span>}
                    {job.postedAt && <span className="flex items-center gap-1"><JobIcon name="calendar" />{formatDate(job.postedAt)}</span>}
                  </div>
                  {job.skills.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <span className="self-center text-[9px] text-[#68746d]">Skills detected:</span>
                      {job.skills.map((skill) => <span key={skill} className="rounded-full bg-[#edf4ef] px-2 py-0.5 text-[9px] font-medium text-[#215c43]">{skill}</span>)}
                    </div>
                  )}
                  {filters.technologies.length > 0 && (
                    <p className="mt-1 text-[9px] text-[#526258]">
                      Matches {job.matchedSkills?.length ?? 0} of {filters.technologies.length} selected skills
                    </p>
                  )}
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#edf4ef] px-2 py-0.5 text-[9px] font-medium text-[#215c43]">
                    {job.sourceLabel}{formatDate(job.lastCheckedAt) ? ` · Checked ${formatDate(job.lastCheckedAt)}` : ""}
                  </span>
                  {job.status !== "active" && <p className="mt-1 text-[10px] font-semibold text-amber-700">This job may have expired.</p>}
                </div>
                <div className="col-start-2 flex items-center justify-between gap-2 sm:col-start-auto sm:flex-col sm:items-end sm:justify-center sm:gap-4">
                  <button type="button" onClick={() => setActiveJob(job)} className="rounded-lg border border-[#dfe5df] px-3 py-2 text-[10px] font-bold text-[#215c43]">Details</button>
                  <a href={job.originalUrl} target="_blank" rel="noopener noreferrer" className={`rounded-lg px-3 py-2 text-[10px] font-bold text-white ${job.status === "active" ? "bg-[#215c43] hover:bg-[#184a35]" : "bg-[#8a968d]"}`}>
                    {job.status === "active" ? "View job" : "View listing"} <span aria-hidden="true">→</span>
                  </a>
                </div>
              </article>
            ))}
            {nextCursor && (
              <button type="button" onClick={() => void search(nextCursor, true)} disabled={loading} className="w-full rounded-lg border border-[#dfe5df] bg-white py-3 text-xs font-bold text-[#215c43] disabled:opacity-60">
                {loading ? "Loading…" : "Load more jobs"}
              </button>
            )}
          </section>
        </div>
      </div>

      {activeJob && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="presentation" onClick={(event) => {
          if (event.target === event.currentTarget) setActiveJob(null);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="find-job-details-title" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div><h2 id="find-job-details-title" className="text-lg font-bold text-[#17211b]">{activeJob.title}</h2><p className="mt-1 text-sm text-[#526258]">{activeJob.company}</p></div>
              <button type="button" onClick={() => setActiveJob(null)} aria-label="Close job details" className="rounded-lg border border-[#dfe5df] px-3 py-1.5 text-xs font-semibold">Close</button>
            </div>
            <p className="mt-3 text-xs text-[#68746d]">{activeJob.location ?? "Location not specified"} · {activeJob.sourceLabel}</p>
            <p className="mt-1 text-[10px] text-[#68746d]">First seen {formatDate(activeJob.firstSeenAt) ?? "not available"} · Last checked {formatDate(activeJob.lastCheckedAt) ?? "not available"}</p>
            {activeJob.skills.length > 0 && <p className="mt-4 text-xs font-semibold text-[#425148]">Extracted skills: {activeJob.skills.join(", ")}</p>}
            {activeJob.description && <div className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#425148]">{activeJob.description}</div>}
            {!activeJob.description && <p className="mt-4 text-sm text-[#68746d]">A description was not provided by this source. Open the original listing for full details.</p>}
            <a href={activeJob.originalUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block rounded-lg bg-[#215c43] px-4 py-2.5 text-xs font-bold text-white">Apply on company site ↗</a>
          </section>
        </div>
      )}
    </main>
  );
}
