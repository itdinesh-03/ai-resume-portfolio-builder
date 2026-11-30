"use client";

import Link from "next/link";
import { calculateProfileStrength, PROFILE_STRENGTH_FIELDS } from "@/lib/resume/profile";
import { FREE_RESUME_LIMIT } from "@/lib/resume/limits";
import { useStoredAtsChecks, useStoredProfile, useStoredResumes, useUserPlan } from "@/lib/resume/store";

export default function DashboardPage() {
  const { resumes, ready } = useStoredResumes();
  const isPro = useUserPlan();
  const profile = useStoredProfile();
  const { checks, ready: checksReady } = useStoredAtsChecks();
  const profileStrength = calculateProfileStrength(profile);
  const missingFields = PROFILE_STRENGTH_FIELDS.filter((field) => !profile[field].trim());
  const averageReadiness = checks.length
    ? Math.round(checks.reduce((total, check) => total + check.score, 0) / checks.length)
    : null;
  const firstName = profile.name.trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const hasMeasurableOutcomes = /\d{2,}%|\d+\+|\$\d|\d+x\b/.test(profile.experience);
  const atResumeLimit = ready && !isPro && resumes.length >= FREE_RESUME_LIMIT;
  const nextAction = atResumeLimit ? {
    title: "Unlock unlimited resumes",
    description: `You’ve used all ${FREE_RESUME_LIMIT} resumes included with Free. Upgrade to Pro to create more.`,
    href: "/pricing",
    button: "Upgrade to Pro",
  } : [
    { when: !profile.name.trim(), title: "Add your name", description: "Add your name so it appears on your resumes.", href: "/app/profile", button: "Complete profile" },
    { when: !profile.headline.trim(), title: "Add a professional headline", description: "Describe the role or specialty you want to highlight.", href: "/app/profile", button: "Complete profile" },
    { when: !profile.email.trim(), title: "Add your contact email", description: "Make it easy for employers to reach you.", href: "/app/profile", button: "Complete profile" },
    { when: !profile.summary.trim(), title: "Add a professional summary", description: "Summarize your experience and the value you bring.", href: "/app/profile", button: "Complete profile" },
    { when: !profile.experience.trim(), title: "Add work experience", description: "Add your recent role and key achievements.", href: "/app/profile", button: "Complete profile" },
    { when: !profile.projects.trim(), title: "Add a featured project", description: "Showcase a project that demonstrates your skills.", href: "/app/profile", button: "Complete profile" },
    { when: !profile.education.trim(), title: "Add your education", description: "Include your degree, institution, or relevant training.", href: "/app/profile", button: "Complete profile" },
    { when: !profile.skills.trim(), title: "Add your skills", description: "List the skills most relevant to your next role.", href: "/app/profile", button: "Complete profile" },
    { when: !hasMeasurableOutcomes, title: "Strengthen your experience", description: "Add measurable outcomes to your recent role for stronger resume bullets.", href: "/app/profile", button: "Complete profile" },
    { when: !ready || resumes.length === 0, title: "Build your first resume", description: "Choose a design and turn your profile into a tailored resume.", href: "/app/templates", button: "Choose a template" },
  ].find((action) => action.when) ?? {
    title: "Check your ATS readiness",
    description: "Compare a resume with a job description and review its keyword match.",
    href: "/app/templates/ats",
    button: "Run an ATS check",
  };
  const profileDetail = missingFields.length
    ? `${missingFields.length} profile ${missingFields.length === 1 ? "field" : "fields"} to complete`
    : "All key profile fields completed";
  const atsDetail = !checksReady
    ? "Loading ATS checks..."
    : averageReadiness === null
      ? "No checks saved yet"
      : `Average readiness ${averageReadiness}`;

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold text-[#849087]">{greeting}{firstName ? `, ${firstName}` : ""}</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">{firstName ? `Welcome back, ${firstName}` : "Welcome back to your workspace"}</h1>
        </div>
        <Link href="/app/profile" className="hidden rounded-lg border border-[#dce3dc] bg-white px-4 py-2.5 text-sm font-bold sm:block">Edit career profile</Link>
      </div>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Profile strength", `${profileStrength}%`, profileDetail],
          ["Resume drafts", ready ? String(resumes.length) : "—", ready ? "Saved in this browser" : "Loading saved resumes..."],
          ["ATS checks", checksReady ? String(checks.length) : "—", atsDetail],
        ].map(([label, value, detail]) => (
          <div key={label} className="rounded-xl border border-[#e1e6e0] bg-white p-5">
            <p className="text-sm font-semibold text-[#77837b]">{label}</p>
            <p className="mt-3 text-3xl font-black">{value}</p>
            <p className="mt-2 text-xs text-[#96a097]">{detail}</p>
          </div>
        ))}
      </section>

      <section className="mt-7 grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="rounded-xl border border-[#e1e6e0] bg-white">
          <div className="flex items-center justify-between border-b border-[#edf0ec] px-5 py-4">
            <h2 className="font-black">Recent resumes</h2>
            <Link href="/app/resumes" className="text-xs font-bold text-[#2f7958]">View all</Link>
          </div>
          {!ready ? (
            <p className="px-5 py-6 text-sm text-[#68746d]">Loading saved resumes...</p>
          ) : resumes.length === 0 ? (
            <div className="px-5 py-6">
              <p className="text-sm text-[#68746d]">No saved resumes yet.</p>
              <Link href="/app/templates" className="mt-3 inline-block text-xs font-bold text-[#2f7958]">Choose a template</Link>
            </div>
          ) : (
            resumes.slice(0, 3).map((resume) => (
              <Link key={resume.id} href={`/app/templates/${encodeURIComponent(resume.id)}`} className="flex items-center justify-between border-b border-[#f0f2ef] px-5 py-4 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-9 place-items-center rounded border border-[#dde5de] bg-[#fafbfa] text-[9px] font-black">CV</div>
                  <div><p className="text-sm font-bold">{resume.title}</p><p className="mt-1 text-xs text-[#929b94]">Updated {new Date(resume.updatedAt).toLocaleDateString()}</p></div>
                </div>
                <span className="text-xs font-bold text-[#2f7958]">Edit</span>
              </Link>
            ))
          )}
        </div>
        <div className="rounded-xl bg-[#215c43] p-6 text-white">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#bcd3c5]">Next best action</p>
          <h2 className="mt-3 text-xl font-black">{nextAction.title}</h2>
          <p className="mt-2 text-sm leading-6 text-[#d0dfd5]">{nextAction.description}</p>
          <Link href={nextAction.href} className="mt-5 inline-block rounded-lg bg-white px-4 py-2.5 text-xs font-black text-[#215c43]">{nextAction.button}</Link>
        </div>
      </section>
    </main>
  );
}
