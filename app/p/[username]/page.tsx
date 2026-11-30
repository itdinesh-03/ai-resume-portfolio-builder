import { notFound } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { TemplatePreview } from "@/components/template-preview";
import { PublicResumeExport } from "@/components/public-resume-export";
import { getPublishedPortfolio } from "@/lib/portfolio/server";
import type { PortfolioVisibility, PublicResume } from "@/lib/portfolio/types";
import { parseEntries, parseSkills, toResumeDocument } from "@/lib/resume/profile";
import { getResumePreviewBackground, renderResumeHtml } from "@/lib/resume/templates";

type PageProps = { params: Promise<{ username: string }> };

export const instant = false;

function ResumeCard({
  resume,
  visibility,
}: {
  resume: PublicResume;
  visibility: PortfolioVisibility;
}) {
  const doc = toResumeDocument(
    resume.profile,
    resume.targetRole.trim() ? { headline: resume.targetRole.trim() } : undefined,
  );
  if (!visibility.about) doc.summary = "";
  if (!visibility.experience) doc.experience = [];
  if (!visibility.projects) doc.projects = [];
  if (!visibility.skills) doc.skills = [];
  if (!visibility.contact) doc.basics.contact = [];
  const html = renderResumeHtml(doc, resume.template, "preview");
  const pdfHtml = renderResumeHtml(doc, resume.template, "pdf");

  return (
    <>
      <PublicResumeExport
        html={pdfHtml}
        name={doc.basics.name || resume.profile.name}
        template={resume.template}
      />
      <article
        className="mx-auto w-full max-w-[900px]"
        aria-label={`${resume.title} resume`}
      >
        <TemplatePreview html={html} width={900} autoPages fitToContainer interactive title={`${resume.title} resume`} />
      </article>
    </>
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

export default async function PublicPortfolioPage({ params }: PageProps) {
  const { username } = await params;
  const portfolio = await getPublishedPortfolio(username);
  if (!portfolio) notFound();

  const { profile, resumes, visibility } = portfolio.config;
  const experience = visibility.experience ? parseEntries(profile.experience) : [];
  const projects = visibility.projects ? parseEntries(profile.projects) : [];
  const skills = visibility.skills ? parseSkills(profile.skills) : [];
  const externalContacts = [
    ["Website", profile.website],
    ["LinkedIn", profile.linkedin],
    ["GitHub", profile.github],
  ].filter(([, value]) => Boolean(value.trim()));

  if (resumes.length > 0) {
    const resumeBackground = getResumePreviewBackground(resumes[0].template);
    return (
      <main
        className="min-h-screen px-0 py-0 text-[#17211b]"
        style={{ backgroundColor: resumeBackground }}
      >
        <section className="mx-auto w-full max-w-[900px]">
          <ResumeCard resume={resumes[0]} visibility={visibility} />
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f9faf7] text-[#17211b]">
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-6 text-sm font-bold">
        <span>{profile.name}</span>
        <div className="flex flex-wrap items-center justify-end gap-3 text-xs text-[#7b877f]">
          {visibility.experience && experience.length > 0 && <a href="#experience">Work</a>}
          {visibility.about && profile.summary && <a href="#about">About</a>}
          {visibility.projects && projects.length > 0 && <a href="#projects">Projects</a>}
          {visibility.contact && <a href="#contact">Contact</a>}
          <ThemeToggle />
        </div>
      </nav>

      <section className="mx-auto max-w-5xl px-6 pb-20 pt-16">
        {profile.headline && <p className="text-xs font-bold uppercase tracking-[.18em] text-[#2f7958]">{profile.headline}</p>}
        <h1 className="mt-5 max-w-3xl text-5xl font-black leading-[1.02] md:text-6xl">{profile.name}</h1>
        {visibility.about && profile.summary && (
          <p id="about" className="mt-6 max-w-2xl text-lg leading-8 text-[#68756d]">{profile.summary}</p>
        )}

        {visibility.experience && experience.length > 0 && (
          <div id="experience" className="mt-20 border-t border-[#dde4dd] pt-10">
            <h2 className="text-sm font-black uppercase tracking-[.14em]">Experience</h2>
            <div className="mt-6 space-y-7">
              {experience.map((entry, index) => (
                <article key={`${entry.heading}-${index}`}>
                  <h3 className="font-black">{entry.heading}</h3>
                  {entry.lines.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-[#68756d]">
                      {entry.lines.map((line, lineIndex) => <li key={`${line}-${lineIndex}`}>{line}</li>)}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>
        )}

        {visibility.skills && skills.length > 0 && (
          <section className="mt-16 border-t border-[#dde4dd] pt-10">
            <h2 className="text-sm font-black uppercase tracking-[.14em]">Skills</h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {skills.map((skill) => <span key={skill} className="rounded-full bg-[#e7eee8] px-3 py-1.5 text-xs font-semibold text-[#42564a]">{skill}</span>)}
            </div>
          </section>
        )}

        {visibility.projects && projects.length > 0 && (
          <div id="projects" className="mt-16 border-t border-[#dde4dd] pt-10">
            <h2 className="text-sm font-black uppercase tracking-[.14em]">Projects</h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {projects.map((entry, index) => (
                <article key={`${entry.heading}-${index}`} className="rounded-xl border border-[#dde4dd] bg-white p-6">
                  <h3 className="font-black">{entry.heading}</h3>
                  {entry.lines.length > 0 && <p className="mt-3 text-sm leading-6 text-[#68756d]">{entry.lines.join(" ")}</p>}
                </article>
              ))}
            </div>
          </div>
        )}

        {resumes.length > 0 && (
          <section className="mt-16 border-t border-[#dde4dd] pt-10">
            <h2 className="text-sm font-black uppercase tracking-[.14em]">Featured resume</h2>
            <div className="mt-6 grid gap-5">
              {resumes.map((resume) => (
                <ResumeCard key={resume.id} resume={resume} visibility={visibility} />
              ))}
            </div>
          </section>
        )}

        {visibility.contact && (
          <section id="contact" className="mt-16 border-t border-[#dde4dd] pt-10">
            <h2 className="text-sm font-black uppercase tracking-[.14em]">Contact</h2>
            <div className="mt-5 space-y-2 text-sm text-[#68756d]">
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
      </section>
    </main>
  );
}
