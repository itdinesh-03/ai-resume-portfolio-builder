"use client";

import { useMemo, useState } from "react";
import { analyzeResume } from "@/lib/resume/ats";
import { toPlainText, toResumeDocument } from "@/lib/resume/profile";
import { saveStoredAtsCheck, useStoredProfile, useUserStorageId } from "@/lib/resume/store";

export default function AtsPage() {
  const profile = useStoredProfile();
  const userId = useUserStorageId();
  const profileText = useMemo(() => toPlainText(toResumeDocument(profile)), [profile]);
  const [resumeDraft, setResumeDraft] = useState<string | null>(null);
  const [job, setJob] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const resume = resumeDraft ?? profileText;
  const result = useMemo(() => analyzeResume(resume, job), [resume, job]);

  const saveCheck = () => {
    if (result.score === null) return;
    const saved = saveStoredAtsCheck(
      { id: crypto.randomUUID(), score: result.score, createdAt: new Date().toISOString() },
      userId,
    );
    setSaveStatus(saved ? "Check saved" : "Could not save check. Check browser storage and try again.");
  };

  return (
    <main className="mx-auto max-w-5xl px-5 py-8 md:px-8">
      <p className="text-xs font-bold uppercase tracking-[.14em] text-[#8a968e]">Job match</p><h1 className="mt-1 text-3xl font-black">ATS readiness checker</h1>
      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <label className="rounded-xl border border-[#e1e6e0] bg-white p-5 text-sm font-black">Resume text<textarea value={resume} onChange={(event) => { setResumeDraft(event.target.value); setSaveStatus(""); }} rows={12} className="mt-3 w-full resize-none rounded-lg border border-[#dfe5df] p-3 text-sm font-normal leading-6" /></label>
        <label className="rounded-xl border border-[#e1e6e0] bg-white p-5 text-sm font-black">Job description<textarea value={job} onChange={(event) => { setJob(event.target.value); setSaveStatus(""); }} rows={12} placeholder="Paste the role requirements here..." className="mt-3 w-full resize-none rounded-lg border border-[#dfe5df] p-3 text-sm font-normal leading-6" /></label>
      </div>
      <section aria-live="polite" className="mt-6 rounded-xl border border-[#e1e6e0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-black">Readiness overview</h2>
          <span className="text-3xl font-black text-[#2f7958]">{result.score === null ? "—" : `${result.score}%`}</span>
          <button onClick={saveCheck} disabled={result.score === null} className="rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold disabled:opacity-50">Save check</button>
        </div>
        {saveStatus && <p role="status" className="mt-2 text-xs text-[#68746d]">{saveStatus}</p>}
        <p className="mt-2 text-xs text-[#879087]">Score = share of job-description keywords found in your resume. It is a heuristic, not a guarantee of employer ATS performance.{result.score === null && " Add a job description to see it."}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><p className="text-xs font-black">Matched keywords</p><div className="mt-3 flex flex-wrap gap-2">{result.matched.length ? result.matched.slice(0, 15).map((word) => <span key={word} className="rounded-full bg-[#edf4ef] px-2.5 py-1 text-xs font-bold text-[#2f7958]">{word}</span>) : <span className="text-xs text-[#929b94]">Nothing to compare yet</span>}</div></div>
          <div><p className="text-xs font-black">Missing evidence (add only if true)</p><div className="mt-3 flex flex-wrap gap-2">{result.missing.length ? result.missing.slice(0, 15).map((word) => <span key={word} className="rounded-full bg-[#fff4e5] px-2.5 py-1 text-xs font-bold text-[#9a6723]">{word}</span>) : <span className="text-xs text-[#929b94]">None detected</span>}</div></div>
        </div>
        {result.findings.length > 0 && <ul className="mt-5 space-y-2 text-xs text-[#69766e]">{result.findings.map((finding) => <li key={finding} className="rounded-lg border border-[#e5e9e4] p-3">{finding}</li>)}</ul>}
      </section>
    </main>
  );
}
