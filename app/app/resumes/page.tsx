"use client";

import Link from "next/link";
import { useState } from "react";
import { TemplatePreview } from "@/components/template-preview";
import { toResumeDocument } from "@/lib/resume/profile";
import { FREE_RESUME_LIMIT } from "@/lib/resume/limits";
import { deleteStoredResume, useStoredResumes, useUserPlan, useUserStorageId } from "@/lib/resume/store";
import { renderResumeHtml, templates } from "@/lib/resume/templates";

export default function ResumesPage() {
  const { resumes, ready } = useStoredResumes();
  const isPro = useUserPlan();
  const atLimit = ready && !isPro && resumes.length >= FREE_RESUME_LIMIT;
  const userId = useUserStorageId();
  const [error, setError] = useState("");

  const deleteResume = (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    if (!deleteStoredResume(id, userId)) {
      setError("Could not delete this resume. Check browser storage and try again.");
      return;
    }
    setError("");
  };

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 md:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Documents</p>
          <h1 className="mt-1 text-3xl font-black">My resumes</h1>
          <p className="mt-2 text-sm text-[#68746d]">Open, update, or remove your saved resume drafts.</p>
        </div>
        <Link href={atLimit ? "/pricing" : "/app/templates"} className="shrink-0 rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white">
          {atLimit ? "Upgrade to create more" : "Create resume"}
        </Link>
      </div>

      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
      {ready && !isPro && (
        <p className="mt-3 text-xs text-[#68746d]">
          {resumes.length} of {FREE_RESUME_LIMIT} Free plan resumes used.
        </p>
      )}

      {!ready ? (
        <p className="mt-8 text-sm text-[#68746d]">Loading saved resumes...</p>
      ) : resumes.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-[#cfd9d0] bg-white px-6 py-12 text-center">
          <h2 className="text-lg font-black">No saved resumes yet</h2>
          <p className="mt-2 text-sm text-[#68746d]">Choose a template and save your first resume to see it here.</p>
          <Link href="/app/templates" className="mt-5 inline-block rounded-lg bg-[#215c43] px-4 py-2.5 text-sm font-bold text-white">
            Browse templates
          </Link>
        </div>
      ) : (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {resumes.map((resume) => {
            const template = templates.find((item) => item.key === resume.template);
            const html = renderResumeHtml(
              toResumeDocument(resume.profile, resume.targetRole ? { headline: resume.targetRole } : undefined),
              resume.template,
              "preview",
            );
            const updatedAt = new Date(resume.updatedAt).toLocaleDateString();

            return (
              <article key={resume.id} className="rounded-xl border border-[#dde4dd] bg-white p-4">
                <div className="mx-auto w-fit overflow-hidden rounded-md border border-[#edf0ec]">
                  <TemplatePreview html={html} width={260} title={`${resume.title} resume preview`} />
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-black">{resume.title}</h2>
                    <p className="mt-1 text-xs text-[#68746d]">{template?.name ?? "Resume"} template · Updated {updatedAt}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-[#edf0ec] pt-3">
                  <Link
                    href={`/app/templates/${encodeURIComponent(resume.id)}`}
                    className="rounded-lg bg-[#215c43] px-3 py-2 text-xs font-bold text-white"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteResume(resume.id, resume.title)}
                    className="rounded-lg border border-[#e4caca] px-3 py-2 text-xs font-bold text-[#9b3838] hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
