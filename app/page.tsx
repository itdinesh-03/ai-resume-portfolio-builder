import Link from "next/link";
import { Suspense } from "react";
import { HomePrimaryAction } from "@/components/home-primary-action";
import { SiteHeader } from "@/components/site-header";
import { getCurrentSession } from "@/lib/auth";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8f4] text-[#17211b]">
      <SiteHeader />

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 pb-16 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:pt-24">
        <div>
          <p className="mb-5 inline-flex rounded-full border border-[#b9cbbf] bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#215c43]">
            Your career, clearly told
          </p>
          <h1 className="max-w-3xl text-5xl font-black leading-[1.02] tracking-tight sm:text-6xl lg:text-[72px]">
            Build a resume that <span className="text-[#2f7958]">gets noticed.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-[#617068]">
            Create tailored resumes, improve ATS readiness, and publish a polished portfolio from one trusted career profile.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <HomePrimaryAction />
            <Link href="/templates" className="px-3 py-3 text-sm font-bold text-[#31513f]">
              Explore templates →
            </Link>
          </div>
          <p className="mt-5 text-xs text-[#7c887f]">No credit card required · Your data stays yours</p>
        </div>

        <div className="relative mx-auto w-full max-w-[560px]">
          <div className="absolute -left-8 top-20 h-36 w-36 rounded-full bg-[#d7e8dd] blur-2xl" />
          <div className="relative rotate-[1deg] rounded-xl border border-[#dde3dc] bg-white p-3 shadow-[0_30px_70px_rgba(44,69,54,.16)]">
            <div className="rounded-lg border border-[#edf0eb] bg-white p-7">
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#7d8a81]">Resume preview</p>
                  <Suspense fallback={<p className="mt-2 text-2xl font-black">Alex Morgan</p>}>
                    <SignedInPreviewName />
                  </Suspense>
                  <p className="mt-1 text-sm font-semibold text-[#2f7958]">Senior Product Designer</p>
                </div>
                <div className="h-14 w-14 rounded-full bg-[#dbe9df]" />
              </div>
              <div className="h-px bg-[#edf0eb]" />
              <div className="mt-5 grid grid-cols-[1fr_155px] gap-6 text-xs">
                <div>
                  <p className="font-black uppercase tracking-wider">Experience</p>
                  <div className="mt-3 border-l-2 border-[#bad2c3] pl-3">
                    <p className="font-bold">Lead Product Designer</p>
                    <p className="mt-1 text-[#778279]">Northstar Labs · 2021—Present</p>
                    <p className="mt-3 leading-5 text-[#59655e]">Led a cross-functional redesign that improved activation by 28%.</p>
                  </div>
                </div>
                <div className="text-[#59655e]">
                  <p className="font-black uppercase tracking-wider text-[#17211b]">Skills</p>
                  {["Product strategy", "Figma", "User research", "Prototyping"].map((skill) => (
                    <p key={skill} className="mt-3 border-b border-[#edf0eb] pb-2">{skill}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#e5e9e3] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 sm:grid-cols-3">
          {[
            ["1", "Start with your story", "Import or enter your career profile once."],
            ["2", "Tailor every application", "Generate role-specific, factual resume drafts."],
            ["3", "Publish your portfolio", "Turn the same profile into a polished public site."],
          ].map(([number, title, text]) => (
            <div key={number} className="flex gap-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#edf4ef] text-sm font-black text-[#215c43]">{number}</span>
              <div><h2 className="font-bold">{title}</h2><p className="mt-1 text-sm text-[#78847c]">{text}</p></div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

async function SignedInPreviewName() {
  const session = await getCurrentSession();
  return <p className="mt-2 text-2xl font-black">{session?.user.name.trim() || "Alex Morgan"}</p>;
}
