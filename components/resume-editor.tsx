"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { TemplatePreview } from "@/components/template-preview";
import { analyzeResume } from "@/lib/resume/ats";
import { syncCareerProfile } from "@/lib/jobs/client";
import { FREE_RESUME_LIMIT } from "@/lib/resume/limits";
import { fileSlug, toPlainText, toResumeDocument, type Profile } from "@/lib/resume/profile";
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

type Edits = Pick<Profile, "summary" | "experience" | "projects" | "education" | "skills">;
type AiField = "experience" | "projects";
const editable: [keyof Edits, string, number][] = [
  ["summary", "Summary", 4],
  ["experience", "Experience", 8],
  ["projects", "Projects", 4],
  ["education", "Education", 4],
  ["skills", "Skills", 3],
];

const isAiField = (field: keyof Edits): field is AiField =>
  field === "experience" || field === "projects";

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
  const [targetRoleOverride, setTargetRoleOverride] = useState<string>();
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateKey | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [showAtsGuidance, setShowAtsGuidance] = useState(false);
  const [mobileWorkspaceView, setMobileWorkspaceView] = useState<"edit" | "preview">("edit");
  const [status, setStatus] = useState("");
  const [exporting, setExporting] = useState(false);
  const [aiBusyField, setAiBusyField] = useState<AiField | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<{ field: AiField; text: string } | null>(null);
  const [aiError, setAiError] = useState("");

  const flash = (message: string) => {
    setStatus(message);
    setTimeout(() => setStatus(""), 2500);
  };

  const template = selectedTemplate ?? savedResume?.template ?? storedTemplate;
  const targetRole = targetRoleOverride ?? savedResume?.targetRole ?? "";
  const baseProfile = resumeId && savedResume ? savedResume.profile : profile;
  const content = useMemo(() => ({ ...baseProfile, ...edits }), [baseProfile, edits]);
  const doc = useMemo(
    () => toResumeDocument(content, targetRole.trim() ? { headline: targetRole.trim() } : undefined),
    [content, targetRole],
  );
  const previewHtml = useMemo(() => renderResumeHtml(doc, template, "preview"), [doc, template]);
  const ats = useMemo(() => analyzeResume(toPlainText(doc), jobDescription), [doc, jobDescription]);

  const requestAiSuggestion = async (field: AiField) => {
    setAiBusyField(field);
    setAiSuggestion(null);
    setAiError("");
    try {
      const response = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          field,
          text: content[field],
          targetRole,
          jobDescription,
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
      setAiSuggestion({ field, text: payload.suggestion });
    } catch (error) {
      setAiError(
        error instanceof TypeError
          ? "Could not reach the AI service. Check your connection and try again."
          : error instanceof Error
            ? error.message
            : "Could not generate an AI suggestion.",
      );
    } finally {
      setAiBusyField(null);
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
      const response = await fetch("/api/html-to-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html: renderResumeHtml(doc, template, "pdf"),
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
            onClick={() => setShowAtsGuidance((visible) => !visible)}
            aria-expanded={showAtsGuidance}
            aria-label={showAtsGuidance ? "Hide ATS guidance" : "Show ATS guidance"}
            className={`rounded-lg border px-2 py-2 text-xs font-bold ${showAtsGuidance ? "border-[#2f7958] bg-[#edf4ef] text-[#215c43]" : "border-[#dce3dc]"}`}
          >
            <span className="hidden sm:inline">{showAtsGuidance ? "Hide ATS" : "ATS guidance"}</span>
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
      <div className={`grid xl:h-[calc(100%-56px)] ${showAtsGuidance ? "xl:grid-cols-[340px_1fr_320px]" : "xl:grid-cols-[340px_1fr]"}`}>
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
          <label className="mt-5 block text-xs font-black">
            Target role
            <input value={targetRole} onChange={(event) => setTargetRoleOverride(event.target.value)} placeholder={baseProfile.headline} className="mt-2 w-full rounded-lg border border-[#dce3dc] px-3 py-2.5 text-sm font-normal" />
          </label>
          <label className="mt-4 block text-xs font-black">
            Job description
            <textarea value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} rows={6} placeholder="Paste a job description to see keyword coverage..." className="mt-2 w-full resize-none rounded-lg border border-[#dce3dc] px-3 py-3 text-sm font-normal leading-6" />
          </label>
          <p className="mt-2 text-[11px] leading-5 text-[#879087]">Keywords are suggestions only. Nothing is added to your resume unless you type it.</p>
          {editable.map(([key, label, rows]) => (
            <div key={key} className="mt-4">
              <div className="flex items-center justify-between gap-2 text-xs font-black">
                <label htmlFor={`resume-${key}`}>{label}</label>
                {isAiField(key) && (
                  <button
                    type="button"
                    onClick={() => requestAiSuggestion(key)}
                    disabled={!content[key].trim() || aiBusyField !== null}
                    className="rounded-md border border-[#dce3dc] px-2 py-1 text-[11px] font-bold text-[#215c43] disabled:opacity-50"
                  >
                    {aiBusyField === key ? "Generating..." : "Suggest rewrite"}
                  </button>
                )}
              </div>
              <textarea
                id={`resume-${key}`}
                value={content[key]}
                disabled={aiBusyField === key}
                onChange={(event) => {
                  setEdits((current) => ({ ...current, [key]: event.target.value }));
                  if (aiSuggestion?.field === key) setAiSuggestion(null);
                  setAiError("");
                }}
                rows={rows}
                className="mt-2 w-full resize-y rounded-lg border border-[#dce3dc] px-3 py-3 text-sm font-normal leading-6 disabled:opacity-60"
              />
              {aiSuggestion?.field === key && (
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
                        setEdits((current) => ({ ...current, [key]: aiSuggestion.text }));
                        setAiSuggestion(null);
                        setAiError("");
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
          <p className="mt-4 text-[11px] leading-5 text-[#879087]">
            AI rewrite sends only the selected experience or project text, target role, and job description to the configured provider. Review suggestions before applying.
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
        {showAtsGuidance && (
          <>
            <button
              type="button"
              onClick={() => setShowAtsGuidance(false)}
              aria-label="Close ATS guidance"
              className="fixed inset-x-0 bottom-0 top-[120px] z-20 bg-black/20 xl:hidden"
            />
            <aside
              aria-label="ATS guidance"
              className="fixed right-0 top-[120px] z-30 h-[calc(100vh-120px)] w-80 max-w-[92vw] overflow-y-auto border-l border-[#e2e7e1] bg-white p-5 shadow-xl xl:static xl:z-auto xl:h-auto xl:w-auto xl:max-w-none xl:shadow-none"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-black">ATS guidance</p>
                <button
                  type="button"
                  onClick={() => setShowAtsGuidance(false)}
                  className="rounded-md border border-[#dce3dc] px-2 py-1 text-xs font-bold text-[#68746d] xl:hidden"
                >
                  Close
                </button>
              </div>
              <div className="mt-4 rounded-xl bg-[#edf4ef] p-4">
                <div className="flex items-end justify-between">
                  <span className="text-3xl font-black text-[#2f7958]">{ats.score === null ? "—" : `${ats.score}%`}</span>
                  <span className="text-xs font-bold text-[#657168]">Keyword match</span>
                </div>
              </div>
              {ats.score === null && <p className="mt-2 text-xs text-[#879087]">Paste a job description to calculate a match. This is a heuristic, not an employer ATS score.</p>}
              {ats.missing.length > 0 && (
                <>
                  <p className="mt-5 text-xs font-black">Not found in resume (add only if true)</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {ats.missing.slice(0, 12).map((word) => <span key={word} className="rounded-full bg-[#fff4e5] px-2 py-1 text-[11px] font-bold text-[#9a6723]">{word}</span>)}
                  </div>
                </>
              )}
              {ats.findings.length > 0 && (
                <>
                  <p className="mt-5 text-xs font-black">Checks</p>
                  <div className="mt-3 space-y-3 text-xs leading-5 text-[#69766e]">
                    {ats.findings.map((finding) => <p key={finding} className="rounded-lg border border-[#e5e9e4] p-3">{finding}</p>)}
                  </div>
                </>
              )}
            </aside>
          </>
        )}
      </div>
    </main>
  );
}
