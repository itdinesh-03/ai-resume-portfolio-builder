"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useStoredProfile, useStoredResumes } from "@/lib/resume/store";
import { toPlainText, toResumeDocument } from "@/lib/resume/profile";
import { careerProfileFromResume, normalizeCareerProfile, parseListField } from "@/lib/jobs/types";
import type { CareerProfile, JobStatus, MatchedJob, WorkMode } from "@/lib/jobs/types";

type Application = {
  job_id: string;
  job: MatchedJob;
  status: JobStatus;
  notes: string;
  applied_at: string | null;
};

type SearchFilters = {
  title: string;
  skills: string;
  experienceLevel: string;
  minSalary: string;
  maxSalary: string;
  location: string;
  workMode: WorkMode;
  employmentType: string;
  company: string;
  source: string;
  postedWithin: string;
};

const initialFilters: SearchFilters = {
  title: "",
  skills: "",
  experienceLevel: "",
  minSalary: "",
  maxSalary: "",
  location: "",
  workMode: "any",
  employmentType: "",
  company: "",
  source: "adzuna",
  postedWithin: "",
};

const statusLabels: Record<JobStatus, string> = {
  interested: "Interested",
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  shortlisted: "Shortlisted",
  rejected: "Rejected",
  offer_received: "Offer received",
};

type CareerListField =
  | "preferredRoles" | "skills" | "softSkills" | "jobTitles" | "previousPositions"
  | "education" | "projects" | "certifications" | "employmentTypes";

const listFields: { key: CareerListField; label: string }[] = [
  { key: "preferredRoles", label: "Preferred job titles" },
  { key: "skills", label: "Technical and professional skills" },
  { key: "softSkills", label: "Soft skills" },
  { key: "jobTitles", label: "Job titles" },
  { key: "previousPositions", label: "Previous positions" },
  { key: "education", label: "Education and qualifications" },
  { key: "projects", label: "Projects and achievements" },
  { key: "certifications", label: "Certifications" },
  { key: "employmentTypes", label: "Employment types" },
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
    throw new Error("The service returned an invalid response.");
  }
  if (!response.ok) {
    throw new Error(
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : `Request failed (${response.status}).`,
    );
  }
  return payload;
}

function TextList({ label, value, onChange, rows = 2 }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block text-xs font-bold text-[#68746d]">
      {label}
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Separate items with commas or new lines"
        className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2f7958]"
      />
    </label>
  );
}

export default function JobsPage() {
  const localProfile = useStoredProfile();
  const { resumes } = useStoredResumes();
  const [profile, setProfile] = useState<CareerProfile>(() => careerProfileFromResume(localProfile));
  const [profileReady, setProfileReady] = useState(false);
  const [hasSavedProfile, setHasSavedProfile] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [jobs, setJobs] = useState<MatchedJob[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const [applications, setApplications] = useState<Application[]>([]);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const analysisText = useMemo(() => {
    const selected = resumes.find((resume) => resume.id === selectedResumeId);
    const source = selected?.profile ?? localProfile;
    const role = selected?.targetRole?.trim();
    return toPlainText(toResumeDocument(source, role ? { headline: role } : undefined));
  }, [localProfile, resumes, selectedResumeId]);

  useEffect(() => {
    if (profileReady) return;
    let active = true;
    void Promise.all([
      requestJson("/api/jobs/profile"),
      requestJson("/api/jobs/applications"),
    ]).then(([profilePayload, applicationPayload]) => {
      if (!active) return;
      if (isRecord(profilePayload) && profilePayload.profile) {
        const savedProfile = normalizeCareerProfile(profilePayload.profile);
        setProfile(savedProfile);
        setFilters((current) => ({
          ...current,
          title: current.title || savedProfile.preferredRoles[0] || savedProfile.jobTitles[0] || savedProfile.headline,
          location: current.location || savedProfile.location,
          workMode: current.workMode === "any" ? savedProfile.workMode : current.workMode,
          employmentType: current.employmentType || savedProfile.employmentTypes[0] || "",
        }));
        setHasSavedProfile(true);
      } else {
        setProfile(careerProfileFromResume(localProfile));
      }
      if (isRecord(applicationPayload) && Array.isArray(applicationPayload.applications)) {
        setApplications(applicationPayload.applications.filter(isRecord).map((item) => ({
          job_id: String(item.job_id),
          job: item.job as MatchedJob,
          status: item.status as JobStatus,
          notes: typeof item.notes === "string" ? item.notes : "",
          applied_at: typeof item.applied_at === "string" ? item.applied_at : null,
        })));
      }
      setProfileReady(true);
    }).catch((loadError: unknown) => {
      if (!active) return;
      setProfileReady(true);
      setProfile(careerProfileFromResume(localProfile));
      setHasSavedProfile(false);
      setError(loadError instanceof Error ? loadError.message : "Could not load job finder data.");
    });
    return () => { active = false; };
  }, [localProfile, profileReady]);

  const updateProfileField = <Key extends keyof CareerProfile>(key: Key, value: CareerProfile[Key]) => {
    setProfile((current) => ({ ...current, [key]: value }));
  };
  const updateList = (key: keyof CareerProfile, value: string) => {
    setProfile((current) => ({ ...current, [key]: parseListField(value) }));
  };

  const analyzeProfile = async () => {
    setProfileBusy(true);
    setError("");
    setProfileMessage("");
    try {
      const payload = await requestJson("/api/jobs/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText: analysisText }),
      });
      if (!isRecord(payload) || !payload.profile) throw new Error("The analyzer returned an invalid profile.");
      setProfile(normalizeCareerProfile(payload.profile));
      setProfileMessage("Analysis ready. Review the extracted information, then save it.");
    } catch (analysisError) {
      setError(analysisError instanceof Error ? analysisError.message : "Could not analyze this resume.");
    } finally {
      setProfileBusy(false);
    }
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileBusy(true);
    setError("");
    setProfileMessage("");
    try {
      const payload = await requestJson("/api/jobs/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: normalizeCareerProfile(profile) }),
      });
      if (isRecord(payload) && payload.profile) setProfile(normalizeCareerProfile(payload.profile));
      if (isRecord(payload) && payload.profile) {
        const savedProfile = normalizeCareerProfile(payload.profile);
        setFilters((current) => ({
          ...current,
          title: current.title || savedProfile.preferredRoles[0] || savedProfile.jobTitles[0] || savedProfile.headline,
          location: current.location || savedProfile.location,
          workMode: current.workMode === "any" ? savedProfile.workMode : current.workMode,
          employmentType: current.employmentType || savedProfile.employmentTypes[0] || "",
        }));
      }
      setHasSavedProfile(true);
      setProfileMessage("Career matching profile saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your career profile.");
    } finally {
      setProfileBusy(false);
    }
  };

  const searchJobs = async (nextPage = 1) => {
    setSearchBusy(true);
    setError("");
    if (nextPage === 1) {
      setJobs([]);
      setHasSearched(false);
    }
    try {
      const payload = await requestJson("/api/jobs/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          page: nextPage,
          filters: {
            ...filters,
            skills: parseListField(filters.skills),
            minSalary: filters.minSalary || null,
            maxSalary: filters.maxSalary || null,
            postedWithin: filters.postedWithin || null,
          },
        }),
      });
      if (!isRecord(payload) || !Array.isArray(payload.jobs)) {
        throw new Error("Job search returned an invalid response.");
      }
      setJobs(payload.jobs as MatchedJob[]);
      setHasSearched(true);
      setPage(typeof payload.page === "number" ? payload.page : nextPage);
      setHasMore(payload.hasMore === true);
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Could not search jobs.");
    } finally {
      setSearchBusy(false);
    }
  };

  const trackJob = async (job: MatchedJob) => {
    setError("");
    try {
      const payload = await requestJson("/api/jobs/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job, status: "saved" }),
      });
      if (!isRecord(payload) || !isRecord(payload.application)) {
        throw new Error("The application tracker returned an invalid response.");
      }
      const row = payload.application;
      const application: Application = {
        job_id: String(row.job_id),
        job: row.job as MatchedJob,
        status: row.status as JobStatus,
        notes: typeof row.notes === "string" ? row.notes : "",
        applied_at: typeof row.applied_at === "string" ? row.applied_at : null,
      };
      setApplications((current) => [application, ...current.filter((item) => item.job_id !== application.job_id)]);
    } catch (trackError) {
      setError(trackError instanceof Error ? trackError.message : "Could not save this job.");
    }
  };

  const updateApplication = async (
    application: Application,
    change: { status?: JobStatus; notes?: string },
  ) => {
    setError("");
    try {
      const payload = await requestJson("/api/jobs/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: application.job_id, ...change }),
      });
      if (!isRecord(payload) || !isRecord(payload.application)) {
        throw new Error("The application tracker returned an invalid response.");
      }
      const row = payload.application;
      const updated: Application = {
        job_id: String(row.job_id),
        job: row.job as MatchedJob,
        status: row.status as JobStatus,
        notes: typeof row.notes === "string" ? row.notes : "",
        applied_at: typeof row.applied_at === "string" ? row.applied_at : null,
      };
      setApplications((current) => current.map((item) => item.job_id === updated.job_id ? updated : item));
      setNoteDrafts((current) => ({ ...current, [updated.job_id]: updated.notes }));
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update this application.");
    }
  };

  const removeApplication = async (application: Application) => {
    setError("");
    try {
      await requestJson("/api/jobs/applications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: application.job_id }),
      });
      setApplications((current) => current.filter((item) => item.job_id !== application.job_id));
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Could not remove this job.");
    }
  };

  const profileHasQuery = profile.preferredRoles.length > 0 || profile.skills.length > 0 || Boolean(profile.headline);

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 md:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Career tools</p>
        <h1 className="mt-1 text-3xl font-black">Job finder</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#68746d]">
          Analyze your resume, review your matching profile, then discover and track relevant openings.
          AI extraction is a starting point; verify details before saving or applying.
        </p>
      </div>

      {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

      <section className="mt-7 rounded-xl border border-[#e1e6e0] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-black">Career matching profile</h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-[#77837b]">AI extracts experience from your existing profile or a saved resume. Edit and confirm everything before saving.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold text-[#68746d]">
              Resume
              <select
                value={selectedResumeId}
                onChange={(event) => setSelectedResumeId(event.target.value)}
                className="ml-2 rounded-lg border border-[#dfe5df] px-2 py-2 text-xs"
              >
                <option value="">Master career profile</option>
                {resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}</option>)}
              </select>
            </label>
            <button type="button" onClick={analyzeProfile} disabled={profileBusy || !analysisText.trim()} className="rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold text-[#215c43] disabled:opacity-50">
              {profileBusy ? "Working..." : "Analyze resume"}
            </button>
          </div>
        </div>

        {!profileReady ? <p className="mt-5 text-sm text-[#68746d]">Loading profile...</p> : (
          <form onSubmit={saveProfile} className="mt-5 space-y-4">
            {profileMessage && <p role="status" className="rounded-lg bg-[#edf4ef] px-3 py-2 text-xs font-semibold text-[#215c43]">{profileMessage}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-[#68746d]">Professional headline
                <input value={profile.headline} onChange={(event) => updateProfileField("headline", event.target.value)} maxLength={200} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-[#68746d]">Preferred location
                <input value={profile.location} onChange={(event) => updateProfileField("location", event.target.value)} maxLength={200} placeholder="City, region, or country" className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-[#68746d]">Years of experience
                <input type="number" min="0" max="80" value={profile.yearsExperience ?? ""} onChange={(event) => setProfile((current) => ({ ...current, yearsExperience: event.target.value ? Number(event.target.value) : null }))} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-[#68746d]">Work arrangement
                <select value={profile.workMode} onChange={(event) => updateProfileField("workMode", event.target.value as WorkMode)} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal">
                  <option value="any">Any</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">Onsite</option>
                </select>
              </label>
              {listFields.map(({ key, label }) => (
                <TextList key={key} label={label} value={profile[key].join(", ")} onChange={(value) => updateList(key, value)} />
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-[#68746d]">Minimum salary
                <input type="number" min="0" max="10000000" value={profile.minSalary ?? ""} onChange={(event) => setProfile((current) => ({ ...current, minSalary: event.target.value ? Number(event.target.value) : null }))} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
              </label>
              <label className="text-xs font-bold text-[#68746d]">Maximum salary
                <input type="number" min="0" max="10000000" value={profile.maxSalary ?? ""} onChange={(event) => setProfile((current) => ({ ...current, maxSalary: event.target.value ? Number(event.target.value) : null }))} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
              </label>
            </div>
            <button type="submit" disabled={profileBusy} className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {profileBusy ? "Saving..." : "Save matching profile"}
            </button>
          </form>
        )}
      </section>

      <section className="mt-7 rounded-xl border border-[#e1e6e0] bg-white p-5">
        <div>
          <h2 className="text-lg font-black">Discover jobs</h2>
          <p className="mt-1 text-xs text-[#77837b]">Search uses Adzuna. Leave role, skill, and location blank to use your saved profile. Salary limits are applied exactly as entered; clear them to broaden results.</p>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void searchJobs(1); }} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-bold text-[#68746d]">Job title
            <input value={filters.title} onChange={(event) => setFilters({ ...filters, title: event.target.value })} placeholder={profile.preferredRoles[0] || profile.headline || "e.g. Product Designer"} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-[#68746d]">Skills
            <input value={filters.skills} onChange={(event) => setFilters({ ...filters, skills: event.target.value })} placeholder="React, SQL, Figma" className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-[#68746d]">Experience level
            <select value={filters.experienceLevel} onChange={(event) => setFilters({ ...filters, experienceLevel: event.target.value })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal">
              <option value="">Any level</option><option value="entry level">Entry level</option><option value="mid level">Mid level</option><option value="senior">Senior</option><option value="lead">Lead</option><option value="director">Director</option>
            </select>
          </label>
          <label className="text-xs font-bold text-[#68746d]">Location
            <input value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })} placeholder={profile.location || "City, region, or country"} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-[#68746d]">Work arrangement
            <select value={filters.workMode} onChange={(event) => setFilters({ ...filters, workMode: event.target.value as WorkMode })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal">
              <option value="any">Any</option><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">Onsite</option>
            </select>
          </label>
          <label className="text-xs font-bold text-[#68746d]">Employment type
            <select value={filters.employmentType} onChange={(event) => setFilters({ ...filters, employmentType: event.target.value })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal">
              <option value="">Any type</option><option value="permanent">Full-time</option><option value="part_time">Part-time</option><option value="contract">Contract</option>
            </select>
          </label>
          <label className="text-xs font-bold text-[#68746d]">Minimum salary
            <input type="number" min="0" value={filters.minSalary} onChange={(event) => setFilters({ ...filters, minSalary: event.target.value })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-[#68746d]">Maximum salary
            <input type="number" min="0" value={filters.maxSalary} onChange={(event) => setFilters({ ...filters, maxSalary: event.target.value })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-[#68746d]">Company
            <input value={filters.company} onChange={(event) => setFilters({ ...filters, company: event.target.value })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="text-xs font-bold text-[#68746d]">Job source
            <select value={filters.source} onChange={(event) => setFilters({ ...filters, source: event.target.value })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal">
              <option value="adzuna">Adzuna</option><option value="all">All configured sources</option>
            </select>
          </label>
          <label className="text-xs font-bold text-[#68746d]">Posted within
            <select value={filters.postedWithin} onChange={(event) => setFilters({ ...filters, postedWithin: event.target.value })} className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal">
              <option value="">Any time</option><option value="1">24 hours</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option><option value="90">90 days</option>
            </select>
          </label>
          <div className="flex items-end">
            <button type="submit" disabled={searchBusy || !hasSavedProfile || !(profileHasQuery || filters.title.trim() || filters.skills.trim())} className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {searchBusy ? "Searching..." : "Search jobs"}
            </button>
          </div>
        </form>
        {!hasSavedProfile && <p className="mt-3 text-xs text-[#b3402f]">Save your matching profile before searching for jobs.</p>}
        {hasSavedProfile && !profileHasQuery && <p className="mt-3 text-xs text-[#b3402f]">Add a role or skill to your matching profile to enable job search.</p>}

        {jobs.length > 0 && (
          <div className="mt-6 space-y-4">
            <p className="text-xs font-semibold text-[#77837b]">{jobs.length} ranked results · page {page}</p>
            {jobs.map((job) => (
              <article key={`${job.source}:${job.id}`} className="rounded-xl border border-[#e1e6e0] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-black">{job.title}</h3>
                    <p className="mt-1 text-sm text-[#68746d]">{[job.company, job.location, job.source].filter(Boolean).join(" · ")}</p>
                    <p className="mt-1 text-xs text-[#77837b]">
                      {job.salaryMin || job.salaryMax ? `Salary ${job.salaryMin ?? "—"} – ${job.salaryMax ?? "—"} · ` : ""}
                      {job.employmentType || "Employment type not listed"}
                      {job.postedAt ? ` · Posted ${new Date(job.postedAt).toLocaleDateString()}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-[#edf4ef] px-3 py-1 text-sm font-black text-[#215c43]">{job.compatibility}% match</span>
                    <button type="button" onClick={() => void trackJob(job)} className="rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold text-[#215c43]">Save job</button>
                  </div>
                </div>
                <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-6 text-[#526258]">{job.description}</p>
                <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                  <div><p className="font-black">Why it matches</p><ul className="mt-1 list-disc space-y-1 pl-4 text-[#68746d]">{job.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul></div>
                  <div>
                    <p className="font-black">Skills</p>
                    <p className="mt-1 text-[#68746d]">Matched: {job.matchedSkills.join(", ") || "No profile skills detected in listing"}</p>
                    <p className="mt-1 text-[#68746d]">Potential gaps: {job.missingSkills.join(", ") || "None detected from listed technical skills"}</p>
                    {job.relevantPreviousTitles.length > 0 && <p className="mt-1 text-[#68746d]">Related past roles: {job.relevantPreviousTitles.join(", ")}</p>}
                    <p className="mt-1 text-[#68746d]">Before applying: {job.improvementTips.join(" ")}</p>
                  </div>
                </div>
                <a href={job.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs font-bold text-[#2f7958] underline">View original listing</a>
              </article>
            ))}
            <div className="flex justify-between">
              <button type="button" disabled={page <= 1 || searchBusy} onClick={() => void searchJobs(page - 1)} className="rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold disabled:opacity-40">Previous</button>
              <button type="button" disabled={!hasMore || searchBusy} onClick={() => void searchJobs(page + 1)} className="rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
        {hasSearched && jobs.length === 0 && (
          <p role="status" className="mt-5 rounded-lg bg-[#f7f9f6] px-4 py-4 text-sm text-[#68746d]">
            {page > 1
              ? "No more jobs found on this page."
              : "No jobs matched these filters. Try clearing the salary limits, location, or experience level, or use a broader job title."}
          </p>
        )}
      </section>

      <section className="mt-7 rounded-xl border border-[#e1e6e0] bg-white p-5">
        <h2 className="text-lg font-black">Application tracker</h2>
        <p className="mt-1 text-xs text-[#77837b]">Saved jobs and their application progress are private to your account.</p>
        {applications.length === 0 ? (
          <p className="mt-5 rounded-lg bg-[#f7f9f6] px-4 py-5 text-sm text-[#68746d]">No tracked jobs yet. Save a listing to start tracking it.</p>
        ) : (
          <div className="mt-5 space-y-3">
            {applications.map((application) => (
              <article key={application.job_id} className="rounded-lg border border-[#e1e6e0] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{application.job.title}</h3>
                    <p className="mt-1 text-xs text-[#68746d]">{application.job.company} · {application.job.location}</p>
                    {application.applied_at && <p className="mt-1 text-xs text-[#879087]">Applied {new Date(application.applied_at).toLocaleDateString()}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select aria-label={`Application status for ${application.job.title}`} value={application.status} onChange={(event) => void updateApplication(application, { status: event.target.value as JobStatus })} className="rounded-lg border border-[#dfe5df] px-2 py-2 text-xs">
                      {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <a href={application.job.url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-[#2f7958] underline">Open listing</a>
                    <button type="button" onClick={() => void removeApplication(application)} className="text-xs font-bold text-[#9b3838]">Remove</button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input aria-label={`Notes for ${application.job.title}`} value={noteDrafts[application.job_id] ?? application.notes} onChange={(event) => setNoteDrafts((current) => ({ ...current, [application.job_id]: event.target.value }))} maxLength={5000} placeholder="Add notes, contact details, or follow-up reminders" className="min-w-48 flex-1 rounded-lg border border-[#dfe5df] px-3 py-2 text-xs" />
                  <button type="button" onClick={() => void updateApplication(application, { notes: noteDrafts[application.job_id] ?? application.notes })} className="rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold text-[#215c43]">Save notes</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
