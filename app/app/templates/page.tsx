"use client";

import { TemplateCard } from "@/components/template-card";
import { toResumeDocument } from "@/lib/resume/profile";
import { useStoredProfile, useStoredTemplate, useUserStorageId } from "@/lib/resume/store";
import { renderResumeHtml, templates } from "@/lib/resume/templates";

export default function TemplatesPage() {
  const profile = useStoredProfile();
  const selectedTemplate = useStoredTemplate();
  const userId = useUserStorageId();
  const resume = toResumeDocument(profile);

  return (
    <main className="mx-auto max-w-7xl px-5 py-8 md:px-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Documents</p>
        <h1 className="mt-1 text-3xl font-black">Resume templates</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#68746d]">
          Preview each design with your profile, then choose a template to open and customize your resume.
        </p>
      </div>
      <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {templates.map((template) => (
          <TemplateCard
            key={template.key}
            templateKey={template.key}
            name={template.name}
            description={template.description}
            bestFor={template.bestFor}
            html={renderResumeHtml(resume, template.key, "preview")}
            userId={userId}
            selected={selectedTemplate === template.key}
          />
        ))}
      </div>
    </main>
  );
}
