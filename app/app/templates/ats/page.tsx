"use client";

import { useMemo, useRef, useState } from "react";
import { AtsRulesDialog, RulesIcon } from "@/components/ats-rules-dialog";
import { analyzeResume } from "@/lib/resume/ats";
import { toPlainText, toResumeDocument } from "@/lib/resume/profile";
import { saveStoredAtsCheck, useStoredProfile, useUserStorageId } from "@/lib/resume/store";

type IconProps = { className?: string };

const UploadIcon = ({ className = "size-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 20h14" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const JobIcon = ({ className = "size-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
  </svg>
);

const CheckIcon = ({ className = "size-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={className} aria-hidden="true">
    <path d="m5 12 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const TrashIcon = ({ className = "size-4" }: IconProps) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v6m4-6v6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LogoIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" className="size-8" aria-hidden="true">
    <rect width="24" height="24" rx="7" fill="#2F79B9" />
    <path d="M7 12.5 10.2 16 17.5 8.5M17.5 8.5v5.2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function AtsPage() {
  const profile = useStoredProfile();
  const userId = useUserStorageId();
  const profileText = useMemo(() => toPlainText(toResumeDocument(profile)), [profile]);
  const [resumeDraft, setResumeDraft] = useState<string | null>(null);
  const [job, setJob] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [uploadName, setUploadName] = useState("");
  const [uploadStatus, setUploadStatus] = useState("");
  const [readingFile, setReadingFile] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resume = resumeDraft ?? profileText;
  const result = useMemo(() => analyzeResume(resume, job), [resume, job]);

  const extractPdfText = async (file: File) => {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
    }
    return pages.join("\n");
  };

  const handleFile = async (file: File) => {
    setSaveStatus("");
    setUploadStatus("");
    if (file.size > 2 * 1024 * 1024) {
      setUploadStatus("The file must be smaller than 2 MB.");
      return;
    }
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!extension || !["pdf", "docx", "txt"].includes(extension)) {
      setUploadStatus("Upload a PDF, DOCX, or TXT resume.");
      return;
    }
    setReadingFile(true);
    try {
      let text = "";
      if (extension === "txt") text = await file.text();
      if (extension === "pdf") text = await extractPdfText(file);
      if (extension === "docx") {
        const mammoth = await import("mammoth");
        const extracted = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
        text = extracted.value;
      }
      if (text.trim().length < 40) {
        throw new Error("No readable text was found. This may be an image-only or password-protected file.");
      }
      setResumeDraft(text);
      setUploadName(file.name);
      setUploadStatus("Resume uploaded successfully.");
      setHasAnalyzed(false);
    } catch (error) {
      setUploadStatus(error instanceof Error ? error.message : "Could not read this resume file.");
    } finally {
      setReadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const saveCheck = () => {
    if (result.score === null) return;
    const saved = saveStoredAtsCheck(
      { id: crypto.randomUUID(), score: result.score, createdAt: new Date().toISOString() },
      userId,
    );
    setSaveStatus(saved ? "Check saved" : "Could not save check. Check browser storage and try again.");
  };

  const removeUpload = () => {
    setResumeDraft(profileText);
    setUploadName("");
    setUploadStatus("");
    setHasAnalyzed(false);
  };

  const score = hasAnalyzed ? result.score : null;
  const scoreCircumference = 2 * Math.PI * 54;
  const scoreOffset = score === null ? scoreCircumference : scoreCircumference * (1 - score / 100);
  const breakdownMax: Record<keyof typeof result.breakdown, number> = {
    format: 15, contact: 10, sections: 15, keywords: 25, experience: 10,
    bullets: 10, skills: 5, length: 5, spelling: 5,
  };
  const labels: Record<keyof typeof result.breakdown, string> = {
    format: "File Format / Parsability", contact: "Contact Information",
    sections: "Section Headings & Structure", keywords: "Keyword Match with JD",
    experience: "Experience & Dates", bullets: "Bullet Quality & Metrics",
    skills: "Skills Section", length: "Length & Readability", spelling: "Spelling / Grammar / Consistency",
  };
  const sectionItems = [
    ["Experience", /\b(?:experience|work experience|professional experience|employment history|work history)\b/i.test(resume)],
    ["Education", /\b(?:education|academic background|qualifications|academic qualifications)\b/i.test(resume)],
    ["Skills", /\b(?:skills|technical skills|core competencies|key skills|skills & tools)\b/i.test(resume)],
    ["Summary", /\b(?:summary|professional summary|profile|objective|career objective)\b/i.test(resume)],
    ["Projects", /\b(?:projects|personal projects|academic projects)\b/i.test(resume)],
  ] as const;
  return (
    <main className="mx-auto w-full min-w-0 max-w-[1180px] overflow-x-hidden px-4 py-6 md:px-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <LogoIcon />
          <div className="min-w-0">
            <h1 className="text-xl font-black tracking-tight text-[#17243a] md:text-2xl">ATS Resume Checker</h1>
            <p className="mt-0.5 text-xs font-medium text-[#718096]">Analyze resume compatibility and get actionable improvements.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRulesOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#d9e2dc] bg-white px-3 py-2 text-xs font-bold text-[#2870bd] shadow-sm hover:bg-[#f7faf8]"
          aria-haspopup="dialog"
        >
          <RulesIcon />
          <span className="hidden sm:inline">ATS Rules &amp; Format Guidelines</span>
          <span className="sm:hidden">ATS Rules</span>
        </button>
      </div>

      <div className="mt-5 grid min-w-0 gap-4 md:grid-cols-2">
        <section className="min-w-0 rounded-xl border border-[#e2e7ec] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-black text-[#24354f]">
            <UploadIcon className="size-4 text-[#2f79b9]" /> Upload Resume
          </div>
          {uploadName ? (
            <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#edf0f2] px-3 py-2.5">
              <div className="grid size-9 shrink-0 place-items-center rounded-md bg-[#f23d37] text-[10px] font-black text-white">
                {uploadName.split(".").pop()?.toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#354052]">{uploadName}</p>
                <p className="mt-1 text-[10px] text-[#76829a]">Text extracted successfully</p>
              </div>
              <button type="button" onClick={removeUpload} aria-label="Remove uploaded resume" className="text-[#8290a4] hover:text-[#b3402f]"><TrashIcon /></button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 flex h-[74px] w-full min-w-0 items-center justify-center rounded-lg border border-dashed border-[#cfd7df] bg-[#fbfcfd] px-3 text-center text-xs font-bold text-[#5d6b82] hover:border-[#8aabc8]"
            >
              <span className="flex items-center gap-2"><UploadIcon /> {readingFile ? "Reading resume..." : "Drop or browse PDF, DOCX, TXT"}</span>
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => event.target.files?.[0] && void handleFile(event.target.files[0])}
            className="hidden"
          />
          {uploadStatus && <p role="status" className="mt-2 text-[11px] font-semibold text-[#68746d]">{uploadStatus}</p>}
          <p className="mt-2 text-[10px] text-[#879087]">Supported formats: PDF, DOCX, TXT · 2 MB maximum</p>
        </section>

        <section className="min-w-0 rounded-xl border border-[#e2e7ec] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-black text-[#24354f]">
            <JobIcon className="size-4 text-[#2f79b9]" /> Add Job Description (Optional)
          </div>
          <textarea
            value={job}
            onChange={(event) => { setJob(event.target.value); setHasAnalyzed(false); setSaveStatus(""); }}
            placeholder="Paste the job description here. We will find important keywords and compare them with your resume."
            rows={4}
            className="mt-3 w-full resize-none rounded-lg border border-[#dfe5df] bg-white px-3 py-2.5 text-xs leading-5 text-[#354052]"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={readingFile || !uploadName || resume.trim().length < 40}
              onClick={() => setHasAnalyzed(true)}
              className="inline-flex items-center gap-2 rounded-md bg-[#2870bd] px-4 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="text-base">▶</span> Analyze Resume
            </button>
          </div>
        </section>
      </div>

      {hasAnalyzed && (
        <>
          <section className="mt-4 rounded-xl border border-[#e2e7ec] bg-[#fafdfb] px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-black text-[#27845a]">
              <span className="grid size-5 place-items-center rounded-full bg-[#daf1e5]"><CheckIcon className="size-3" /></span>
              Analysis Complete
            </div>
          </section>

          <section aria-live="polite" className="mt-4 grid min-w-0 gap-4 xl:grid-cols-[260px_1fr]">
            <div className="rounded-xl border border-[#e2e7ec] bg-white p-5 shadow-sm">
              <div className="relative mx-auto size-[150px]">
                <svg viewBox="0 0 120 120" className="-rotate-90">
                  <circle className="ats-score-track" cx="60" cy="60" r="54" fill="none" stroke="#eef1f3" strokeWidth="8" />
                  <circle cx="60" cy="60" r="54" fill="none" stroke="#45bf92" strokeWidth="8" strokeLinecap="round" strokeDasharray={scoreCircumference} strokeDashoffset={scoreOffset} />
                </svg>
                <div className="absolute inset-0 grid place-content-center text-center">
                  <p className="text-4xl font-black tracking-tight text-[#26354a]">{score ?? "—"}<span className="text-base text-[#879087]">/{100}</span></p>
                </div>
              </div>
              <div className="mt-1 text-center">
                <p className="text-xl font-black text-[#269361]">{result.grade ?? "Add a job"}</p>
                <p className="mt-1 text-[10px] leading-4 text-[#7b8796]">Excellent ATS Compatibility</p>
              </div>
              <div className="mt-5 flex gap-2 rounded-lg bg-[#edf4ef] p-3 text-[10px] leading-4 text-[#657168]">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#36b37e] text-white"><CheckIcon className="size-2.5" /></span>
                This is an estimate. Different ATS platforms may interpret resumes differently.
              </div>
              <button type="button" onClick={saveCheck} disabled={score === null} className="mt-4 w-full rounded-lg border border-[#dce3dc] px-3 py-2 text-xs font-bold disabled:opacity-50">Save check</button>
              {saveStatus && <p role="status" className="mt-2 text-center text-[10px] text-[#68746d]">{saveStatus}</p>}
            </div>

            <div className="rounded-xl border border-[#e2e7ec] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-black text-[#24354f]">
                  <span className="h-4 w-1 rounded-full bg-[#2f79b9]" /> Score Breakdown
                </h2>
                <p className="text-xs font-black text-[#24354f]">Total: <span className="text-base text-[#2870bd]">{score ?? 0}</span> / 100</p>
              </div>
              <div className="mt-4 space-y-3">
                {(Object.keys(result.breakdown) as (keyof typeof result.breakdown)[]).map((category) => {
                  const points = result.breakdown[category];
                  const max = breakdownMax[category];
                  return (
                    <div key={category} className="grid min-w-0 grid-cols-[minmax(112px,150px)_minmax(80px,1fr)_55px] items-center gap-2 text-[10px] sm:grid-cols-[210px_minmax(80px,1fr)_55px] sm:gap-3">
                      <p className="truncate font-semibold text-[#59667a]" title={labels[category]}>{labels[category]}</p>
                      <div className="h-2 overflow-hidden rounded-full bg-[#edf0f2]">
                        <div
                          className="h-full rounded-full bg-[#65a8df]"
                          style={{ width: `${Math.max(0, points / max * 100)}%` }}
                        />
                      </div>
                      <p className="text-right font-black text-[#3f4c60]">{points}/{max}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="mt-4 grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_230px]">
            <div className="min-w-0 rounded-xl border border-[#e2e7ec] bg-white p-4 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-black text-[#24354f]"><span className="text-[#5a9bd5]">⌕</span> Keyword Match</h2>
              <p className="mt-3 text-[10px] font-black text-[#269361]">{result.matched.length} Matched Keywords</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.matched.length ? result.matched.slice(0, 12).map((word) => <span key={word} className="rounded bg-[#edf4ef] px-2 py-1 text-[10px] font-bold text-[#2f7958]">{word}</span>) : <span className="text-[10px] text-[#879087]">None detected</span>}
              </div>
              <p className="mt-4 text-[10px] font-black text-[#bd7a35]">{result.missing.length} Missing Keywords</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.missing.length ? result.missing.slice(0, 12).map((word) => <span key={word} className="rounded bg-[#fff4e5] px-2 py-1 text-[10px] font-bold text-[#9a6723]">{word}</span>) : <span className="text-[10px] text-[#879087]">No missing keywords</span>}
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-[#e2e7ec] bg-white p-4 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-black text-[#24354f]"><span className="text-[#df5a4f]">▲</span> Issues to Fix</h2>
              <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
                {result.issues.slice(0, 6).map((issue) => (
                  <button key={`${issue.rule}-${issue.message}`} type="button" className="flex w-full items-center gap-2 border-b border-[#f0f2f1] pb-2 text-left">
                    <span className={`grid size-8 shrink-0 place-items-center rounded text-[9px] font-black ${issue.severity === "critical" || issue.severity === "high" ? "bg-[#fff0ed] text-[#cf5549]" : "bg-[#fff4df] text-[#bd7a35]"}`}>{issue.rule}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10px] font-bold text-[#4f5b6b]">{issue.message}</span>
                      <span className="mt-0.5 block truncate text-[9px] text-[#8b96a5]">{issue.suggestion}</span>
                    </span>
                    <span className="text-[#a4acb5]">›</span>
                  </button>
                ))}
                {result.issues.length === 0 && <p className="text-[10px] text-[#879087]">No major issues detected.</p>}
              </div>
            </div>

            <div className="min-w-0 rounded-xl border border-[#e2e7ec] bg-white p-4 shadow-sm md:col-span-2 xl:col-span-1">
              <h2 className="flex items-center gap-2 text-sm font-black text-[#24354f]"><span className="text-[#39b57f]">▣</span> Section Checklist</h2>
              <div className="mt-3 space-y-2.5">
                {sectionItems.map(([name, found]) => (
                  <div key={name} className="flex items-center gap-2 text-[11px] font-bold text-[#59667a]">
                    {found ? <span className="grid size-4 place-items-center rounded-full bg-[#29b77b] text-white"><CheckIcon className="size-2.5" /></span> : <span className="grid size-4 place-items-center rounded-full border border-[#d6dde2] text-[#d64d45]">×</span>}
                    {name}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      <AtsRulesDialog open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  );
}
