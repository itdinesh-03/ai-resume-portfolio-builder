"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AtsRulesDialog } from "@/components/ats-rules-dialog";
import { TemplatePreview } from "@/components/template-preview";
import { syncCareerProfile } from "@/lib/adzuna-jobs/client";
import { FREE_RESUME_LIMIT } from "@/lib/resume/limits";
import { fitResumeHtmlForPdf } from "@/lib/resume/pdf-export";
import { fileSlug, parseEntries, parseSkills, toResumeDocument, type Profile } from "@/lib/resume/profile";
import {
  saveStoredResume,
  TEMPLATE_KEY,
  useStoredProfile,
  useStoredResumes,
  useStoredTemplate,
  useUserPlan,
  useUserStorageId,
  writeStorage,
  type SavedResume,
} from "@/lib/resume/store";
import { getResumePdfMargin, renderResumeHtml, templates } from "@/lib/resume/templates";
import type { TemplateKey } from "@/lib/resume/types";

type EntryKey = "experience" | "projects";
type EditableEntry = { heading: string; details: string };
type AiTarget = { field: EntryKey; index: number };
type Edits = Pick<Profile, "summary" | "experience" | "projects" | "skills">;
const editable: [keyof Edits, string, number][] = [
  ["summary", "Summary", 4],
  ["skills", "Skills", 3],
];

const entrySections: {
  key: EntryKey;
  label: string;
  addLabel: string;
  titlePlaceholder: string;
  detailsLabel: string;
  guidance: string;
}[] = [
  {
    key: "experience",
    label: "Experience",
    addLabel: "Add experience",
    titlePlaceholder: "Job title, company, dates",
    detailsLabel: "Responsibilities and achievements",
    guidance: "Add each role separately with title, company, and dates. Use concise action-led bullets, present tense for current roles, past tense for previous roles, and only true metrics.",
  },
  {
    key: "projects",
    label: "Projects",
    addLabel: "Add project",
    titlePlaceholder: "Project title",
    detailsLabel: "Project description",
    guidance: "Add a title and concise action-led description. Include results or metrics only when you can support them.",
  },
];

const toEditableEntries = (value: string): EditableEntry[] =>
  parseEntries(value).map(({ heading, lines }) => ({ heading, details: lines.join("\n") }));

const serializeEntries = (entries: EditableEntry[]) =>
  entries
    .map(({ heading, details }) => {
      const title = heading.trim();
      if (!title) return "";
      return [title, ...details.split("\n").map((line) => line.trim()).filter(Boolean)].join("\n");
    })
    .filter(Boolean)
    .join("\n\n");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function ResumeEditor({ resumeId }: { resumeId?: string }) {
  const router = useRouter();
  const profile = useStoredProfile();
  const storedTemplate = useStoredTemplate();
  const { resumes, ready } = useStoredResumes();
  const isPro = useUserPlan();
  const userId = useUserStorageId();
  const savedResume = resumeId ? resumes.find((resume) => resume.id === resumeId) : undefined;
  const [edits, setEdits] = useState<Partial<Edits>>({});
  const [entryDraft, setEntryDraft] = useState<Partial<Record<EntryKey, EditableEntry[]>>>({});
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateKey | null>(null);
  const [showAtsGuidance, setShowAtsGuidance] = useState(false);
  const [mobileWorkspaceView, setMobileWorkspaceView] = useState<"edit" | "preview">("edit");
  const [status, setStatus] = useState("");
  const [exporting, setExporting] = useState(false);
  const [aiBusyTarget, setAiBusyTarget] = useState<AiTarget | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<{ target: AiTarget; text: string } | null>(null);
  const [aiError, setAiError] = useState("");

  const flash = (message: string) => {
    setStatus(message);
    setTimeout(() => setStatus(""), 2500);
  };

  const template = selectedTemplate ?? savedResume?.template ?? storedTemplate;
  const targetRole = savedResume?.targetRole ?? "";
  const baseProfile = resumeId && savedResume ? savedResume.profile : profile;
  const content = useMemo(() => ({ ...baseProfile, ...edits }), [baseProfile, edits]);
  const skillCount = parseSkills(content.skills).length;
  const doc = useMemo(
    () => toResumeDocument(content, targetRole.trim() ? { headline: targetRole.trim() } : undefined),
    [content, targetRole],
  );
  const previewHtml = useMemo(() => renderResumeHtml(doc, template, "preview"), [doc, template]);
  const updateEntries = (field: EntryKey, entries: EditableEntry[]) => {
    setEntryDraft((current) => ({ ...current, [field]: entries }));
    setEdits((current) => ({ ...current, [field]: serializeEntries(entries) }));
    setAiSuggestion(null);
    setAiError("");
  };
  const requestAiSuggestion = async (target: AiTarget, text: string) => {
    setAiBusyTarget(target);
    setAiSuggestion(null);
    setAiError("");
    try {
      const response = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          field: target.field,
          text,
          targetRole: targetRole || content.headline,
        }),
      });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The AI service returned an invalid response.");
      }
      if (!response.ok) {
        const message = isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : `AI request failed (${response.status}).`;
        throw new Error(message);
      }
      if (!isRecord(payload) || typeof payload.suggestion !== "string" || !payload.suggestion.trim()) {
        throw new Error("The AI service did not return a usable suggestion.");
      }
      setAiSuggestion({ target, text: payload.suggestion });
    } catch (error) {
      setAiError(
        error instanceof TypeError
          ? "Could not reach the AI service. Check your connection and try again."
          : error instanceof Error
            ? error.message
            : "Could not generate an AI suggestion.",
      );
    } finally {
      setAiBusyTarget(null);
    }
  };

  const saveResume = async () => {
    const now = new Date().toISOString();
    const id = resumeId ?? crypto.randomUUID();
    const record: SavedResume = {
      id,
      title: targetRole.trim() || content.headline.trim() || savedResume?.title || "Untitled resume",
      template,
      profile: content,
      targetRole: targetRole.trim(),
      createdAt: savedResume?.createdAt ?? now,
      updatedAt: now,
    };

    const result = saveStoredResume(record, userId, isPro);
    if (!result.saved) {
      flash(
        result.reason === "limit"
          ? `Free plan allows up to ${FREE_RESUME_LIMIT} resumes. Upgrade to Pro to create more.`
          : result.reason === "quota"
            ? "Browser storage is full. Remove a large profile photo or older resume drafts, then try again."
            : "Browser storage is unavailable or blocked. Allow storage for this site and try again.",
      );
      return;
    }
    const syncResult = await syncCareerProfile({
      ...content,
      headline: targetRole.trim() || content.headline,
    });
    if (!resumeId) {
      router.replace(`/app/templates/${encodeURIComponent(id)}`);
      if (!syncResult.synced) flash("Resume saved; job matching profile could not sync");
      return;
    }
    flash(syncResult.synced ? "Resume saved" : "Resume saved; job matching profile could not sync");
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      const html = await fitResumeHtmlForPdf(renderResumeHtml(doc, template, "pdf"));
      const response = await fetch("/api/html-to-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html,
          margin: getResumePdfMargin(template),
        }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Could not export PDF.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${fileSlug(doc.basics.name)}-resume.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      flash("PDF downloaded");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Could not export PDF.");
    } finally {
      setExporting(false);
    }
  };

  if ((resumeId || !isPro) && !ready) {
    return <main className="p-8 text-sm text-[#68746d]">Loading saved resume...</main>;
  }
  if (!resumeId && !isPro && resumes.length >= FREE_RESUME_LIMIT) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-16 text-center">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-[#2f7958]">Free plan limit reached</p>
        <h1 className="mt-2 text-3xl font-black">You already have {FREE_RESUME_LIMIT} resumes</h1>
        <p className="mt-3 text-sm leading-6 text-[#68746d]">
          Upgrade to Pro for unlimited resume drafts. Your existing resumes remain available to edit and export.
        </p>
        <Link href="/pricing" className="mt-6 inline-block rounded-lg bg-[#215c43] px-5 py-3 text-sm font-bold text-white">
          Upgrade to Pro
        </Link>
        <Link href="/app/resumes" className="ml-3 inline-block rounded-lg border border-[#dce3dc] px-5 py-3 text-sm font-bold">
          View my resumes
        </Link>
      </main>
    );
  }
  if (resumeId && !savedResume) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-16 text-center">
        <h1 className="text-2xl font-black">Resume not found</h1>
        <p className="mt-2 text-sm text-[#68746d]">It may have been deleted or is not available in this browser.</p>
        <Link href="/app/resumes" className="mt-5 inline-block rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white">
          Back to resumes
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-64px)] xl:h-[calc(100vh-64px)] xl:overflow-hidden">
      <div className="flex h-14 items-center justify-between border-b border-[#e2e7e1] bg-white px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#929b94]">
            {resumeId ? "Editing saved resume" : "New resume"}
          </p>
          <p className="text-sm font-black">{doc.basics.headline || "Untitled resume"}</p>
        </div>
        <div className="flex gap-2">
          {resumeId && <Link href="/app/resumes" className="self-center px-2 text-xs font-bold text-[#68746d]">All resumes</Link>}
          <span role="status" className="self-center text-xs font-bold text-[#2f7958]">{status}</span>
          <button
            type="button"
            onClick={() => setShowAtsGuidance(true)}
            aria-expanded={showAtsGuidance}
            aria-haspopup="dialog"
            aria-label="Show ATS guidance"
            className={`rounded-lg border px-2 py-2 text-xs font-bold ${showAtsGuidance ? "border-[#2f7958] bg-[#edf4ef] text-[#215c43]" : "border-[#dce3dc]"}`}
          >
            <span className="hidden sm:inline">ATS guidance</span>
            <span className="sm:hidden">ATS</span>
          </button>
          <button
            onClick={saveResume}
            aria-label={resumeId ? "Save resume changes" : "Save resume"}
            className="rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold"
          >
            <span className="hidden sm:inline">{resumeId ? "Save changes" : "Save resume"}</span>
            <span className="sm:hidden">Save</span>
          </button>
          <button
            onClick={exportPdf}
            disabled={exporting}
            aria-label={exporting ? "Exporting PDF" : "Export PDF"}
            className="rounded-lg bg-[#215c43] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
          >
            <span className="hidden sm:inline">{exporting ? "Exporting..." : "Export PDF"}</span>
            <span className="sm:hidden">{exporting ? "..." : "PDF"}</span>
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 border-b border-[#e2e7e1] bg-white p-2 xl:hidden">
        <button
          type="button"
          onClick={() => setMobileWorkspaceView("edit")}
          aria-pressed={mobileWorkspaceView === "edit"}
          className={`rounded-lg px-3 py-2 text-xs font-bold ${mobileWorkspaceView === "edit" ? "bg-[#edf4ef] text-[#215c43]" : "text-[#68746d]"}`}
        >
          Edit resume
        </button>
        <button
          type="button"
          onClick={() => setMobileWorkspaceView("preview")}
          aria-pressed={mobileWorkspaceView === "preview"}
          className={`rounded-lg px-3 py-2 text-xs font-bold ${mobileWorkspaceView === "preview" ? "bg-[#edf4ef] text-[#215c43]" : "text-[#68746d]"}`}
        >
          Preview
        </button>
      </div>
      <div className="grid xl:h-[calc(100%-56px)] xl:grid-cols-[minmax(340px,min(36%,480px))_minmax(0,1fr)]">
        <aside className={`${mobileWorkspaceView === "edit" ? "block" : "hidden"} overflow-y-auto border-r border-[#e2e7e1] bg-white p-5 xl:block`}>
          <p className="text-xs font-black">Template</p>
          {resumeId ? (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {templates.map((item) => (
                <button
                  key={item.key}
                  onClick={() => {
                    setSelectedTemplate(item.key);
                    if (!writeStorage(TEMPLATE_KEY, item.key, userId)) {
                      flash("Template selected for this draft but could not be saved as your default.");
                    }
                  }}
                  aria-pressed={template === item.key}
                  className={`rounded-lg border px-3 py-2 text-left text-xs font-bold ${template === item.key ? "border-[#2f7958] bg-[#edf4ef] text-[#215c43]" : "border-[#dce3dc]"}`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[#2f7958] bg-[#edf4ef] px-3 py-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#68746d]">Selected</p>
                <p className="mt-0.5 text-xs font-bold text-[#215c43]">
                  {templates.find((item) => item.key === template)?.name ?? "Resume template"}
                </p>
              </div>
              <Link href="/app/templates" className="shrink-0 rounded-md border border-[#cbd9ce] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#215c43]">
                Change
              </Link>
            </div>
          )}
          {editable.map(([key, label, rows]) => (
            <div key={key} className="mt-4">
              <div className="flex items-center justify-between gap-2 text-xs font-black">
                <label htmlFor={`resume-${key}`}>{label}</label>
              </div>
              <textarea
                id={`resume-${key}`}
                value={content[key]}
                onChange={(event) => {
                  setEdits((current) => ({ ...current, [key]: event.target.value }));
                  setAiSuggestion(null);
                  setAiError("");
                }}
                rows={rows}
                className="mt-2 w-full resize-y rounded-lg border border-[#dce3dc] px-3 py-3 text-sm font-normal leading-6 disabled:opacity-60"
              />
              {key === "skills" && (
                <div className="mt-2 text-xs leading-5 text-[#68746d]">
                  <p>{skillCount} unique skills detected. Duplicate skills appear only once in the resume.</p>
                  {skillCount > 25 && (
                    <p className="mt-1 text-amber-800">
                      ATS guidance recommends prioritizing 8–25 skills relevant to each role. No entered skills are removed automatically.
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
          {entrySections.map((section) => {
            const entries = entryDraft[section.key] ?? toEditableEntries(content[section.key]);
            return (
              <section key={section.key} className="mt-4 rounded-xl border border-[#e1e6e0] bg-white p-5">
                <h2 className="mb-1 font-black">{section.label}</h2>
                <p className="mb-3 text-xs text-[#879087]">{section.guidance}</p>
                <div className="space-y-4">
                  {entries.map((entry, index) => (
                    <div key={`${section.key}-${index}`} className="rounded-lg border border-[#e8ece7] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <label htmlFor={`resume-${section.key}-title-${index}`} className="text-xs font-bold text-[#68746d]">
                          {section.key === "experience" ? "Role, company, dates" : "Project title"}
                        </label>
                        <button
                          type="button"
                          onClick={() => updateEntries(section.key, entries.filter((_, entryIndex) => entryIndex !== index))}
                          disabled={aiBusyTarget !== null}
                          aria-label={`Remove ${section.label.toLowerCase()} entry ${index + 1}`}
                          title={`Remove ${section.label.toLowerCase()} entry`}
                          className="-mr-1 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[#9b5145] hover:bg-[#fff1ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b5145] disabled:opacity-50"
                        >
                          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3" />
                          </svg>
                        </button>
                      </div>
                      <input
                        id={`resume-${section.key}-title-${index}`}
                        value={entry.heading}
                        onChange={(event) => {
                          const next = [...entries];
                          next[index] = { ...entry, heading: event.target.value };
                          updateEntries(section.key, next);
                        }}
                        placeholder={section.titlePlaceholder}
                        className="mt-2 w-full rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal outline-none focus:border-[#2f7958]"
                      />
                      <div className="mt-3">
                        <span className="flex items-center justify-between gap-2">
                          <label htmlFor={`resume-${section.key}-details-${index}`} className="text-xs font-bold text-[#68746d]">
                            {section.detailsLabel}
                          </label>
                          <button
                            type="button"
                            onClick={() => requestAiSuggestion({ field: section.key, index }, entry.details)}
                            disabled={!entry.details.trim() || aiBusyTarget !== null}
                            className="rounded-md border border-[#dce3dc] px-2 py-1 text-[11px] font-bold text-[#215c43] disabled:opacity-50"
                          >
                            {aiBusyTarget?.field === section.key && aiBusyTarget.index === index ? "Generating..." : "Suggest rewrite"}
                          </button>
                        </span>
                        <textarea
                          id={`resume-${section.key}-details-${index}`}
                          value={entry.details}
                          onChange={(event) => {
                            const next = [...entries];
                            next[index] = { ...entry, details: event.target.value };
                            updateEntries(section.key, next);
                          }}
                          disabled={!entry.heading.trim() || (aiBusyTarget?.field === section.key && aiBusyTarget.index === index)}
                          rows={section.key === "projects" ? 3 : 2}
                          placeholder={entry.heading.trim() ? section.detailsLabel : "Enter a title first"}
                          className="mt-2 w-full resize-y rounded-lg border border-[#dfe5df] px-3 py-2.5 text-sm font-normal leading-6 outline-none focus:border-[#2f7958] disabled:bg-[#f5f7f4] disabled:text-[#929b94]"
                        />
                      </div>
                      {aiSuggestion?.target.field === section.key && aiSuggestion.target.index === index && (
                        <div className="mt-3 rounded-lg border border-[#dce3dc] bg-[#f7f9f6] p-3">
                          <p className="text-[11px] font-black uppercase tracking-wide text-[#68746d]">
                            AI suggestion — review before applying
                          </p>
                          <p className="mt-2 whitespace-pre-wrap text-xs font-normal leading-5 text-[#39463e]">
                            {aiSuggestion.text}
                          </p>
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...entries];
                                next[index] = { ...entry, details: aiSuggestion.text };
                                updateEntries(section.key, next);
                              }}
                              className="rounded-md bg-[#215c43] px-2.5 py-1.5 text-[11px] font-bold text-white"
                            >
                              Apply suggestion
                            </button>
                            <button
                              type="button"
                              onClick={() => setAiSuggestion(null)}
                              className="rounded-md border border-[#dce3dc] px-2.5 py-1.5 text-[11px] font-bold"
                            >
                              Dismiss
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => updateEntries(section.key, [...entries, { heading: "", details: "" }])}
                  disabled={aiBusyTarget !== null}
                  className="mt-3 rounded-lg border border-[#cbd9ce] px-3 py-2 text-xs font-bold text-[#215c43] hover:bg-[#edf4ef] disabled:opacity-50"
                >
                  + {section.addLabel}
                </button>
              </section>
            );
          })}
          <p className="mt-4 text-[11px] leading-5 text-[#879087]">
            AI rewrite sends only the selected experience or project text and relevant role context to the configured provider. Review suggestions before applying.
          </p>
          {aiError && <p role="alert" className="mt-3 text-xs font-semibold text-red-700">{aiError}</p>}
          <p className="mt-4 text-[11px] leading-5 text-[#879087]">Edits here apply to this resume. Update your career profile to change the master copy.</p>
        </aside>
        <section className={`${mobileWorkspaceView === "preview" ? "block" : "hidden"} overflow-auto bg-[#edf0ec] p-5 xl:block`}>
          <div className="mx-auto w-fit shadow-[0_12px_35px_rgba(40,54,44,.12)]">
            <TemplatePreview html={previewHtml} width={620} autoPages interactive title="Resume preview" />
          </div>
          <p className="mt-3 text-center text-[11px] text-[#879087]">The PDF uses this selected design; page breaks may differ.</p>
        </section>
        <AtsRulesDialog open={showAtsGuidance} onClose={() => setShowAtsGuidance(false)} />
      </div>
    </main>
  );
}
