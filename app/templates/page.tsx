import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { TemplateCard } from "@/components/template-card";
import { defaultProfile, toResumeDocument } from "@/lib/resume/profile";
import { renderResumeHtml, templates } from "@/lib/resume/templates";
import { getCurrentSession } from "@/lib/auth";

export default function TemplatesPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto min-h-screen max-w-6xl px-6 py-16">
        <h1 className="text-5xl font-black">Resume templates</h1>
        <p className="mt-4 max-w-2xl text-[#68746d]">
          Every template is a single-column, selectable-text layout built for ATS readability. Pick one and your content carries over.
        </p>
        <Suspense fallback={<TemplateGallery displayName={defaultProfile.name} />}>
          <SessionTemplateGallery />
        </Suspense>
      </main>
    </>
  );
}

async function SessionTemplateGallery() {
  const session = await getCurrentSession();
  return <TemplateGallery displayName={session?.user.name.trim() || defaultProfile.name} />;
}

function TemplateGallery({ displayName }: { displayName: string }) {
  const sample = toResumeDocument(defaultProfile, {
    name: displayName,
    experience:
      "Lead Product Designer, Northstar Labs, 2021-Present\nLed cross-functional redesigns across web and mobile.\nBuilt and maintained a shared design system used by four product teams.\n\nProduct Designer, Brightpath, 2018-2021\nRan research-led discovery for onboarding and billing flows.",
  });

  return (
    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {templates.map((template) => (
        <TemplateCard
          key={template.key}
          templateKey={template.key}
          name={template.name}
          description={template.description}
          bestFor={template.bestFor}
          html={renderResumeHtml(sample, template.key, "preview")}
        />
      ))}
    </div>
  );
}
