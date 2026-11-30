"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TemplatePreview } from "@/components/template-preview";
import { parseEntries, parseSkills, toResumeDocument, type Profile } from "@/lib/resume/profile";
import { useStoredProfile, useStoredResumes } from "@/lib/resume/store";
import { renderResumeHtml } from "@/lib/resume/templates";
import type {
  PortfolioConfig,
  PortfolioSectionKey,
  PortfolioVisibility,
  PublishedPortfolio,
  PublicProfile,
  PublicResume,
} from "@/lib/portfolio/types";

const defaultVisibility: PortfolioVisibility = {
  about: true,
  experience: true,
  skills: true,
  projects: true,
  contact: false,
};

const sectionOptions: { key: PortfolioSectionKey; label: string }[] = [
  { key: "about", label: "About" },
  { key: "experience", label: "Experience" },
  { key: "skills", label: "Skills" },
  { key: "projects", label: "Projects" },
  { key: "contact", label: "Contact" },
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function publicProfile(profile: Profile): PublicProfile {
  const { name, headline, summary, experience, projects, education, skills, location, email, phone, website, linkedin, github } = profile;
  return { name, headline, summary, experience, projects, education, skills, location, email, phone, website, linkedin, github };
}

function publicResume(resume: {
  id: string;
  title: string;
  targetRole: string;
  template: PublicResume["template"];
  profile: Profile;
}): PublicResume {
  return {
    id: resume.id,
    title: resume.title,
    targetRole: resume.targetRole,
    template: resume.template,
    profile: resume.profile,
  };
}

function resumePreviewHtml(resume: PublicResume, showContact: boolean) {
  const doc = toResumeDocument(
    resume.profile,
    resume.targetRole.trim() ? { headline: resume.targetRole.trim() } : undefined,
  );
  if (!showContact) doc.basics.contact = [];
  return renderResumeHtml(doc, resume.template, "preview");
}

function EntrySection({ title, text }: { title: string; text: string }) {
  const entries = parseEntries(text);
  if (!entries.length) return null;
  return (
    <section>
      <h2 className="text-sm font-black uppercase tracking-[.14em] text-[#526258]">{title}</h2>
      <div className="mt-4 space-y-5">
        {entries.map((entry, index) => (
          <article key={`${entry.heading}-${index}`}>
            <h3 className="font-bold">{entry.heading}</h3>
            {entry.lines.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-[#68756d]">
                {entry.lines.map((line, lineIndex) => <li key={`${line}-${lineIndex}`}>{line}</li>)}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function safeExternalUrl(value: string): string | null {
  try {
    const url = new URL(value.startsWith("http://") || value.startsWith("https://") ? value : `https://${value}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function PortfolioPage() {
  const profile = useStoredProfile();
  const { resumes, ready: resumesReady } = useStoredResumes();
  const [visibility, setVisibility] = useState<PortfolioVisibility>(defaultVisibility);
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);
  const [publishedPortfolio, setPublishedPortfolio] = useState<PublishedPortfolio | null>(null);
  const [isPro, setIsPro] = useState(false);
  const [loadingPortfolio, setLoadingPortfolio] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadPortfolio = async () => {
      try {
        const response = await fetch("/api/portfolio", { cache: "no-store" });
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          throw new Error("The portfolio service returned an invalid response.");
        }
        if (!response.ok) {
          const message = isRecord(payload) && typeof payload.error === "string"
            ? payload.error
            : `Could not load portfolio settings (${response.status}).`;
          throw new Error(message);
        }
        if (!isRecord(payload) || (payload.portfolio !== null && !isRecord(payload.portfolio))) {
          throw new Error("The portfolio service returned invalid settings.");
        }
        const saved = payload.portfolio as PublishedPortfolio | null;
        if (active) {
          setIsPro(payload.isPro === true);
          if (saved) {
            setPublishedPortfolio(saved);
            setVisibility(saved.config.visibility);
            setSelectedResumeId(saved.config.resumes[0]?.id ?? null);
          }
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load portfolio settings.");
        }
      } finally {
        if (active) setLoadingPortfolio(false);
      }
    };
    void loadPortfolio();
    return () => {
      active = false;
    };
  }, []);

  const selectedResumes = useMemo(
    () => selectedResumeId ? resumes.filter((resume) => resume.id === selectedResumeId) : [],
    [resumes, selectedResumeId],
  );
  const publicConfig = useMemo<PortfolioConfig>(() => ({
    profile: publicProfile(profile),
    resumes: selectedResumes.map(publicResume),
    visibility,
  }), [profile, selectedResumes, visibility]);
  const publicUrl = publishedPortfolio ? `/p/${encodeURIComponent(publishedPortfolio.username)}` : null;

  const publish = async () => {
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: publicConfig }),
      });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The portfolio service returned an invalid response.");
      }
      if (!response.ok) {
        const message = isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : `Could not publish portfolio (${response.status}).`;
        throw new Error(message);
      }
      if (!isRecord(payload) || !isRecord(payload.portfolio)) {
        throw new Error("The portfolio service did not confirm publication.");
      }
      setPublishedPortfolio(payload.portfolio as PublishedPortfolio);
      setConfirmOpen(false);
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Could not publish portfolio.");
    } finally {
      setSaving(false);
    }
  };

  const externalContacts = [
    ["Website", profile.website],
    ["LinkedIn", profile.linkedin],
    ["GitHub", profile.github],
  ].filter(([, value]) => Boolean(value.trim()));

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Public presence</p>
          <h1 className="mt-1 text-3xl font-black">Portfolio</h1>
        </div>
        {!loadingPortfolio && !isPro ? (
          <Link
            href="/pricing"
            className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white"
          >
            Upgrade to publish
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={loadingPortfolio || !resumesReady || saving}
            className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {loadingPortfolio
              ? "Checking plan..."
              : saving
                ? "Publishing..."
                : publishedPortfolio
                  ? "Update portfolio"
                  : "Publish portfolio"}
          </button>
        )}
      </div>
      {publicUrl && (
        <p className="mt-3 text-right text-xs font-semibold text-[#2f7958]">
          Live: <Link className="underline" href={publicUrl} target="_blank">{publicUrl}</Link>
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-right text-xs font-semibold text-red-700">{error}</p>}
      {loadingPortfolio && <p className="mt-3 text-xs text-[#879087]">Loading portfolio settings...</p>}

      <div className="mt-7 grid overflow-hidden rounded-xl border border-[#dde4dd] bg-white lg:grid-cols-[260px_1fr]">
        <aside className="border-r border-[#e5e9e4] p-5">
          <p className="text-sm font-black">Customize sections</p>
          <div className="mt-3 space-y-1">
            {sectionOptions.map(({ key, label }) => (
              <label key={key} className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-[#edf4ef]">
                <span>{label}</span>
                <span className="flex items-center gap-2 text-xs text-[#879087]">
                  {visibility[key] ? "Visible" : "Hidden"}
                  <input
                    type="checkbox"
                    checked={visibility[key]}
                    disabled={selectedResumes.length > 0 && key !== "contact"}
                    onChange={(event) => setVisibility((current) => ({ ...current, [key]: event.target.checked }))}
                    className="size-4 accent-[#215c43] disabled:opacity-50"
                  />
                </span>
              </label>
            ))}
          </div>
          {selectedResumes.length > 0 && (
            <p className="mt-2 px-3 text-[11px] leading-5 text-[#879087]">
              A selected resume is shown by itself using its saved design. Choose no featured resume to show these portfolio sections instead.
            </p>
          )}
          <div className="mt-6 border-t border-[#e5e9e4] pt-5">
            <p className="text-sm font-black">Feature resumes</p>
            <p className="mt-1 text-xs leading-5 text-[#879087]">Choose one saved resume to feature publicly.</p>
            {!resumesReady ? (
              <p className="mt-3 text-xs text-[#879087]">Loading saved resumes...</p>
            ) : resumes.length === 0 ? (
              <div className="mt-3 rounded-lg border border-dashed border-[#cfd9d0] p-3">
                <p className="text-xs leading-5 text-[#68746d]">Create a resume first to feature it here.</p>
                <Link
                  href="/app/templates"
                  className="mt-3 inline-block rounded-md bg-[#215c43] px-3 py-2 text-xs font-bold text-white"
                >
                  Create a resume
                </Link>
              </div>
            ) : (
              <>
                <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-[#e5e9e4] p-3 text-xs hover:bg-[#f7f9f6]">
                  <input
                    type="radio"
                    name="featured-resume"
                    checked={selectedResumes.length === 0}
                    onChange={() => setSelectedResumeId(null)}
                    className="mt-0.5 size-4 shrink-0 accent-[#215c43]"
                  />
                  <span className="font-bold">No featured resume</span>
                </label>
                <div className="mt-3 space-y-2">
                  {resumes.map((resume) => (
                    <label key={resume.id} className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#e5e9e4] p-3 text-xs hover:bg-[#f7f9f6]">
                      <input
                        type="radio"
                        name="featured-resume"
                        checked={selectedResumeId === resume.id}
                        onChange={() => setSelectedResumeId(resume.id)}
                        className="mt-0.5 size-4 shrink-0 accent-[#215c43]"
                      />
                      <span>
                        <span className="block font-bold">{resume.title}</span>
                        <span className="mt-1 block text-[#879087]">{resume.targetRole || resume.profile.headline}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        </aside>

        {selectedResumes[0] ? (
          <div className="bg-[#edf0ec] p-4 md:p-6">
            <div className="mx-auto max-w-[760px] rounded-lg bg-[#f9faf7] p-4 shadow-[0_12px_35px_rgba(40,54,44,.10)] md:p-8">
              <h2 className="mb-4 text-sm font-black">{selectedResumes[0].title} · Resume preview</h2>
              <div className="overflow-x-auto">
                <TemplatePreview
                  html={resumePreviewHtml(publicResume(selectedResumes[0]), visibility.contact)}
                  width={620}
                  autoPages
                  title={`${selectedResumes[0].title} preview`}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-[#edf0ec] p-4 md:p-6">
            <div className="mx-auto min-h-[580px] max-w-[760px] rounded-lg bg-[#f9faf7] p-6 shadow-[0_12px_35px_rgba(40,54,44,.10)] md:p-10">
              <nav className="flex justify-between gap-4 text-xs font-bold">
                <span>{profile.name}</span>
                <span className="text-right text-[#758078]">
                  {[visibility.experience && "Work", visibility.about && "About", visibility.contact && "Contact"].filter(Boolean).join(" · ")}
                </span>
              </nav>
              <header className="mt-20">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-[#2f7958]">{profile.headline}</p>
                <h2 className="mt-4 max-w-3xl text-4xl font-black leading-[1.05] md:text-5xl">{profile.name}</h2>
                {visibility.about && profile.summary && (
                  <p className="mt-5 max-w-xl text-sm leading-6 text-[#6c796f]">{profile.summary}</p>
                )}
              </header>

              {visibility.experience && parseEntries(profile.experience).length > 0 && (
                <div className="mt-14 border-t border-[#dfe5de] pt-8">
                  <EntrySection title="Experience" text={profile.experience} />
                </div>
              )}
              {visibility.skills && parseSkills(profile.skills).length > 0 && (
                <section className="mt-12 border-t border-[#dfe5de] pt-8">
                  <h2 className="text-sm font-black uppercase tracking-[.14em] text-[#526258]">Skills</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {parseSkills(profile.skills).map((skill) => (
                      <span key={skill} className="rounded-full bg-[#e7eee8] px-3 py-1.5 text-xs font-semibold text-[#42564a]">{skill}</span>
                    ))}
                  </div>
                </section>
              )}
              {visibility.projects && parseEntries(profile.projects).length > 0 && (
                <div className="mt-12 border-t border-[#dfe5de] pt-8">
                  <EntrySection title="Projects" text={profile.projects} />
                </div>
              )}

              {visibility.contact && (
                <section className="mt-12 border-t border-[#dfe5de] pt-8">
                  <h2 className="text-sm font-black uppercase tracking-[.14em] text-[#526258]">Contact</h2>
                  <div className="mt-4 space-y-2 text-sm text-[#68756d]">
                    {profile.email && <p><a className="underline" href={`mailto:${encodeURIComponent(profile.email)}`}>{profile.email}</a></p>}
                    {profile.phone && <p>{profile.phone}</p>}
                    {profile.location && <p>{profile.location}</p>}
                    {externalContacts.map(([label, value]) => {
                      const url = safeExternalUrl(value);
                      return (
                        <p key={label}>
                          {url ? <a className="underline" href={url} target="_blank" rel="noreferrer">{label}</a> : `${label}: ${value}`}
                        </p>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-title"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 id="publish-title" className="text-xl font-black">
              {publishedPortfolio ? "Update your public portfolio?" : "Publish your portfolio?"}
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#68746d]">
              {selectedResumes.length > 0
                ? "Anyone with the public link can view the selected resume in its saved design."
                : "Anyone with the public link can view the profile sections marked Visible."}
              Contact information is included only when Contact is set to Visible.
            </p>
            <p className="mt-3 text-xs text-[#879087]">
              {selectedResumes.length ? "1 resume selected." : "No resume selected."}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={saving}
                className="rounded-lg border border-[#dce3dc] px-4 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void publish()}
                disabled={saving}
                className="rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {saving ? "Publishing..." : "Confirm and publish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
