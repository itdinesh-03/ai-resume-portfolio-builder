"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";

type RulesTab = "overview" | "scoring" | "format" | "contact" | "sections" | "keywords" | "bullets" | "skills";

type AtsDialogStyle = CSSProperties & {
  "--ats-shell": string;
  "--ats-content": string;
  "--ats-nav": string;
  "--ats-card": string;
  "--ats-subtle": string;
  "--ats-table-head": string;
  "--ats-table-stripe": string;
  "--ats-table-text": string;
  "--ats-table-head-text": string;
  "--ats-active": string;
  "--ats-total": string;
  "--ats-illustration": string;
  "--ats-tip": string;
  "--ats-tip-border": string;
  "--ats-border": string;
  "--ats-divider": string;
  "--ats-text": string;
  "--ats-strong": string;
  "--ats-primary": string;
  "--ats-active-text": string;
  "--ats-tip-text": string;
  "--ats-positive": string;
};

const atsScoringTableStyle: CSSProperties = {
  borderCollapse: "collapse",
  color: "var(--ats-table-text)",
};

const atsScoringTableHeaderStyle: CSSProperties = {
  backgroundColor: "var(--ats-table-head)",
  color: "var(--ats-table-head-text)",
};

const getAtsScoringRowStyle = (index: number, isTotal: boolean): CSSProperties => ({
  backgroundColor: isTotal
    ? "var(--ats-total)"
    : index % 2 === 1
      ? "var(--ats-table-stripe)"
      : "var(--ats-card)",
  color: isTotal ? "var(--ats-strong)" : "var(--ats-table-text)",
  fontWeight: isTotal ? 800 : undefined,
});

const getAtsScoringCellStyle = (isTotal: boolean): CSSProperties => ({
  borderBottom: isTotal ? "none" : "1px solid var(--ats-divider)",
  borderTop: isTotal ? "2px solid var(--ats-border)" : undefined,
});

const themeChangeEvent = "careercraft-theme-change";

function subscribeToTheme(onChange: () => void) {
  window.addEventListener(themeChangeEvent, onChange);
  return () => window.removeEventListener(themeChangeEvent, onChange);
}

function getThemeSnapshot(): "light" | "dark" {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerThemeSnapshot(): "light" {
  return "light";
}

function RuleGrid({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <div className="rounded-lg border border-[#dfe6e1] bg-white p-4">
      <h3 className="text-xs font-black text-[#2875b9]">{title}</h3>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map(([label, description]) => (
          <div key={label} className="rounded-lg border border-[#edf1ed] p-3">
            <p className="text-[10px] font-black text-[#4f5d55]">{label}</p>
            <p className="mt-1 text-[9px] leading-4 text-[#68756d]">{description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export const RulesIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <path d="M12 3 5 5v5c0 5 2.8 8.7 7 11 4.2-2.3 7-6 7-11V5l-7-2Z" strokeLinejoin="round" />
    <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CloseIcon = ({ className = "size-5" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
    <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
  </svg>
);

export function AtsRulesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const theme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);
  const [rulesTab, setRulesTab] = useState<RulesTab>("overview");

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const rulesTabs: { id: RulesTab; label: string; description: string; icon: string }[] = [
    { id: "overview", label: "Overview", description: "How ATS Works", icon: "▣" },
    { id: "scoring", label: "Scoring Model", description: "Weights & Grades", icon: "◉" },
    { id: "format", label: "File Format Rules", description: "Format Requirements", icon: "▤" },
    { id: "contact", label: "Contact Information", description: "Details to Include", icon: "♟" },
    { id: "sections", label: "Section Headings", description: "Standard Sections", icon: "≡" },
    { id: "keywords", label: "Keyword Matching", description: "Best Practices", icon: "⌕" },
    { id: "bullets", label: "Do's & Don'ts", description: "Quick Tips", icon: "✓" },
    { id: "skills", label: "Skills Section", description: "Skills Checklist", icon: "◫" },
  ];

  const isDark = theme === "dark";
  const dialogThemeStyle: AtsDialogStyle = {
    colorScheme: isDark ? "dark" : "light",
    "--ats-shell": isDark ? "#17231c" : "#edf2f8",
    "--ats-content": isDark ? "#142019" : "#f5f8fc",
    "--ats-nav": isDark ? "#1b2620" : "#ffffff",
    "--ats-card": isDark ? "#1b2620" : "#ffffff",
    "--ats-subtle": isDark ? "#202d25" : "#f7faf8",
    "--ats-table-head": isDark ? "#26372d" : "#edf3f8",
    "--ats-table-stripe": isDark ? "#202d25" : "#f7fafc",
    "--ats-table-text": isDark ? "#d5e0d8" : "#526174",
    "--ats-table-head-text": isDark ? "#f2f7f3" : "#25364a",
    "--ats-active": isDark ? "#243d57" : "#dbeaf4",
    "--ats-total": isDark ? "#243b2c" : "#eaf2ff",
    "--ats-illustration": isDark ? "#192b3b" : "#f5faff",
    "--ats-tip": isDark ? "#39311f" : "#fff5df",
    "--ats-tip-border": isDark ? "#66522b" : "#f2ddb0",
    "--ats-border": isDark ? "#35463b" : "#dce4ec",
    "--ats-divider": isDark ? "#35463b" : "#e4eaf1",
    "--ats-text": isDark ? "#c2cec5" : "#526174",
    "--ats-strong": isDark ? "#e5eee8" : "#172554",
    "--ats-primary": isDark ? "#8dc5ff" : "#2875b9",
    "--ats-active-text": isDark ? "#8dc5ff" : "#23679f",
    "--ats-tip-text": isDark ? "#f0d99c" : "#594522",
    "--ats-positive": "#22ad72",
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0d1b16]/55 p-3 backdrop-blur-[2px] sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ats-rules-title"
        style={dialogThemeStyle}
        className="ats-rules-dialog flex h-[min(740px,calc(100dvh-32px))] w-full max-w-[1080px] flex-col overflow-hidden rounded-xl border border-[#dfe7e2] bg-[#edf2ef] shadow-[0_20px_60px_rgba(16,35,25,.28)]"
      >
        <header className="flex min-h-[76px] shrink-0 items-center justify-between bg-[#1356ce] px-4 py-3 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: "rgba(255,255,255,.15)" }}><RulesIcon className="size-7" /></span>
            <div>
              <h2 id="ats-rules-title" className="text-base font-black sm:text-xl">ATS Rules &amp; Format Guidelines</h2>
              <p className="mt-1 truncate text-[10px] text-white/80 sm:text-xs">Follow these rules to make your resume ATS-friendly and improve your chances of getting shortlisted.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close ATS rules" className="ml-3 shrink-0 rounded-md p-1 text-white/85 hover:bg-[#ffffff1a] hover:text-white">
            <CloseIcon className="size-6" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-[112px_minmax(0,1fr)] lg:grid-cols-[200px_minmax(0,1fr)]">
          <nav aria-label="ATS rule categories" className="min-h-0 overflow-x-hidden overflow-y-auto border-r border-[#dfe6e1] bg-[#f7faf8] p-2 sm:p-3">
            {rulesTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRulesTab(tab.id)}
                className={`flex min-h-11 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left leading-tight lg:gap-3 lg:px-2.5 ${rulesTab === tab.id ? "bg-[#dbeaf4] text-[#23679f]" : "text-[#5d6973] hover:bg-[#edf2ef]"}`}
              >
                <span className="w-4 shrink-0 text-center text-sm lg:w-5 lg:text-base">{tab.icon}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[9px] font-bold lg:text-xs">{tab.label}</span>
                  <span className="hidden truncate text-[10px] font-normal text-[#718096] lg:block">{tab.description}</span>
                </span>
              </button>
            ))}
          </nav>

          <div className="ats-rules-content min-h-0 overflow-y-auto px-2 py-2 sm:px-3">
            {rulesTab === "overview" && (
              <div className="space-y-2.5">
                <div className="grid gap-3 lg:grid-cols-[1fr_.4fr]">
                  <div className="flex min-h-[112px] min-w-0 items-center gap-4 rounded-lg border border-[#dfe6e1] bg-white p-3">
                    <div className="relative grid h-[82px] w-[68px] shrink-0 place-items-center rounded-md border border-[#8ab7e5] bg-[#f5faff]">
                      <svg viewBox="0 0 32 40" className="h-[68px] w-[56px]" aria-hidden="true">
                        <rect x="4" y="2" width="23" height="34" rx="2" fill="white" stroke="#4389d2" />
                        <circle cx="11" cy="11" r="3" fill="#4389d2" />
                        <path d="M17 9h6M17 13h6M8 20h15M8 24h15M8 28h11" stroke="#8ab7e5" strokeWidth="1.5" strokeLinecap="round" />
                        <circle cx="25" cy="31" r="6" fill="#28b77c" stroke="white" />
                        <path d="m22.5 31 1.5 1.5 3-3" stroke="white" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-black text-[#172554]">1. How an ATS Works?</p>
                      <p className="mt-2 text-xs leading-[1.5] text-[#334155]">An ATS (Applicant Tracking System) parses your resume, extracts key information, and matches it with the job description. A well-formatted resume with relevant keywords gets a higher chance of selection.</p>
                    </div>
                  </div>
                  <div className="ats-rules-tip flex min-h-[112px] flex-col justify-center rounded-lg border border-[#f2ddb0] bg-[#fff4df] p-4">
                    <p className="text-base font-black text-[#594522]">💡 Quick Tip</p>
                    <p className="mt-2 text-xs leading-[1.5] text-[#66573d]">Use standard headings, include relevant keywords, and keep a clean format.</p>
                  </div>
                </div>

                <div className="grid gap-3 lg:grid-cols-[.9fr_1.1fr]">
                  <div className="overflow-hidden rounded-lg border border-[#dfe6e1] bg-white">
                    <h3 className="border-b border-[#e7edf3] bg-[#f7fafc] px-3 py-2 text-sm font-black text-[#172554]">🏆 2. Scoring Model (100 Points)</h3>
                    <table className="w-full text-left text-[11px] leading-tight" style={atsScoringTableStyle}>
                      <thead className="font-black"><tr style={atsScoringTableHeaderStyle}><th className="px-3 py-1">Category</th><th className="px-2 py-1">Weight</th><th className="px-3 py-1 text-right">Max Score</th></tr></thead>
                      <tbody>
                        {[["Parsability / File Format", "15%", "15"],["Contact Information", "10%", "10"],["Section Structure & Headings", "15%", "15"],["Keyword Match with JD", "25%", "25"],["Experience & Dates Quality", "10%", "10"],["Bullet Quality (Action + Metrics)", "10%", "10"],["Skills Section", "5%", "5"],["Length & Readability", "5%", "5"],["Spelling / Grammar / Consistency", "5%", "5"],["Total", "100%", "100"]].map((row, index) => {
                          const isTotal = row[0] === "Total";
                          return (
                            <tr key={row[0]} style={getAtsScoringRowStyle(index, isTotal)}>
                              <td className="px-3 py-0.5" style={getAtsScoringCellStyle(isTotal)}>{row[0]}</td>
                              <td className="px-2 py-0.5" style={getAtsScoringCellStyle(isTotal)}>{row[1]}</td>
                              <td className="px-3 py-0.5 text-right" style={getAtsScoringCellStyle(isTotal)}>{row[2]}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="rounded-lg border border-[#dfe6e1] bg-white p-3">
                    <h3 className="text-sm font-black text-[#172554]">📁 3. File Format &amp; Parsability Rules (15 Points)</h3>
                    <ul className="mt-3 grid gap-y-1">
                      {[
                        "Use PDF (text-based) or .docx format",
                        "Ensure PDF is text-based (not scanned)",
                        "Avoid tables and multi-column layouts",
                        "No text boxes or shapes with text",
                        "No images containing text or charts",
                        "Include key info in body, not header/footer",
                        "Use standard fonts (Arial, Calibri, Times New Roman)",
                        "Font size: 10-12pt body, 14-16pt headings",
                        "File size: under 2 MB",
                        "File name: FirstName_LastName_Role.pdf",
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[11px] leading-[1.25] text-[#334155]"><span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#22ad72] text-[10px] text-white">✓</span>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid gap-3 lg:grid-cols-3">
                  {[
                    ["♟ 4. Contact Information (10 Points)", ["Full name at top", "Valid email address", "Valid phone number", "Location (City, State/Country)", "LinkedIn & GitHub (for tech roles)", "Professional email"]],
                    ["▤ 5. Section Headings & Structure (15 Points)", ["Use standard headings: Summary, Experience, Education, Skills, Projects", "Keep correct order: Contact → Summary → Skills → Experience → Projects → Education", "No duplicate or empty sections"]],
                    ["⌕ 6. Keyword Matching (25 Points)", ["Include relevant keywords from Job Description", "Use skills and tools mentioned in JD", "Add industry-specific terms"]],
                  ].map(([title, items]) => (
                    <div key={String(title)} className="rounded-lg border border-[#dfe6e1] bg-white p-3">
                      <p className="text-xs font-black leading-tight text-[#172554]">{title}</p>
                      <ul className="mt-2 space-y-1">
                        {(items as string[]).map((item) => (
                          <li key={item} className="flex items-start gap-2 text-[11px] leading-[1.2] text-[#334155]"><span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#22ad72] text-[10px] text-white">✓</span>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rulesTab === "scoring" && (
              <div className="overflow-hidden rounded-lg border border-[#dfe6e1] bg-white">
                <table className="w-full text-left text-[11px]" style={atsScoringTableStyle}>
                  <thead className="font-black"><tr style={atsScoringTableHeaderStyle}><th className="px-3 py-2">Category</th><th className="px-3 py-2">Weight</th><th className="px-3 py-2">Maximum</th></tr></thead>
                  <tbody>
                    {[["Parsability / File Format", "15%", "15"],["Contact Information", "10%", "10"],["Section Structure", "15%", "15"],["Keyword Match with JD", "25%", "25"],["Experience & Dates", "10%", "10"],["Bullet Quality", "10%", "10"],["Skills Section", "5%", "5"],["Length & Readability", "5%", "5"],["Spelling & Consistency", "5%", "5"],["Total", "100%", "100"]].map((row, index) => {
                      const isTotal = row[0] === "Total";
                      return (
                        <tr key={row[0]} style={getAtsScoringRowStyle(index, isTotal)}>
                          <td className="px-3 py-2 font-semibold" style={getAtsScoringCellStyle(isTotal)}>{row[0]}</td>
                          <td className="px-3 py-2" style={getAtsScoringCellStyle(isTotal)}>{row[1]}</td>
                          <td className="px-3 py-2 font-black" style={getAtsScoringCellStyle(isTotal)}>{row[2]}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {rulesTab === "format" && <RuleGrid title="File Format & Parsability" items={[
              ["Accepted files", "Use text-based PDF or DOCX; avoid pages, ODT, JPG, and PNG."],
              ["Layout", "Avoid tables, text boxes, shapes, columns, embedded text, skill bars, and charts."],
              ["Fonts", "Use Arial, Calibri, Times New Roman, Helvetica, Garamond, Georgia, Cambria, or Verdana."],
              ["Size", "Keep body text at 10-12 pt and headings at 14-16 pt. Use a file under 2 MB."],
              ["File name", "Use FirstName_LastName_Role.pdf without spaces or special characters."],
              ["Parsing", "Keep key contact details in the document body, not only in headers or footers."],
            ]} />}

            {rulesTab === "contact" && <RuleGrid title="Contact Information" items={[
              ["Full name", "Place a 2-4 word name on the first line of the document."],
              ["Email", "Use a valid, professional name-based email address."],
              ["Phone", "Include an international-friendly phone number."],
              ["Location", "Add City, State/Country; a full street address is not required."],
              ["Links", "Include LinkedIn and, for relevant roles, GitHub or a portfolio."],
              ["Personal data", "Avoid photo, DOB, marital status, religion, and nationality for US/EU roles."],
            ]} />}

            {rulesTab === "sections" && <RuleGrid title="Section Headings & Structure" items={[
              ["Required", "Experience, Education, and Skills are required; Projects can replace Experience for freshers."],
              ["Recommended", "Summary/Profile, Projects, Certifications, Awards, Publications, and Languages."],
              ["Heading style", "Use plain ALL CAPS or Title Case headings with no decorative symbols."],
              ["Order", "Contact, Summary, Skills, Experience, Projects, Education, Certifications."],
              ["Structure", "Avoid duplicate or empty sections."],
            ]} />}

            {rulesTab === "keywords" && <RuleGrid title="Keyword Matching" items={[
              ["Exact wording", "Mirror important JD skills and job-title wording naturally."],
              ["Acronyms", "Include both forms, such as AWS (Amazon Web Services)."],
              ["Context", "Place keywords in Experience bullets, not only in Skills."],
              ["Required skills", "Must-have and required terms should receive stronger coverage."],
              ["Avoid stuffing", "Keep a term below 8-10 repetitions and never hide text."],
              ["Experience", "State requested years of experience, for example 5+ years of Python."],
            ]} />}

            {rulesTab === "bullets" && <RuleGrid title="Bullet Point Quality" items={[
              ["Strong start", "Begin with Built, Developed, Improved, Led, Automated, Reduced, or another action verb."],
              ["Metrics", "Add percentages, revenue, users, uptime, time saved, volume, or similar real outcomes."],
              ["Length", "Keep bullets around 10-25 words; flag lines under 6 or over 35 words."],
              ["Per role", "Target 3-6 bullets per role; avoid 1 or fewer and 10 or more."],
              ["Tense", "Use present tense for current roles and past tense for old roles."],
              ["Avoid", "Do not use I, me, my, we, responsible for, worked on, helped with, or filler phrases."],
            ]} />}

            {rulesTab === "skills" && <RuleGrid title="Skills Section" items={[
              ["Count", "List 8-25 relevant skills."],
              ["Formatting", "Use comma-separated or bulleted text; avoid bars and star ratings."],
              ["Grouping", "Group Languages, Frameworks, Databases, Cloud/DevOps, and Tools."],
              ["Relevance", "Prioritize skills requested by the job description."],
              ["Age", "Remove outdated or irrelevant technologies."],
              ["Balance", "Include hard skills; do not list soft skills alone."],
            ]} />}
          </div>
        </div>

        <footer className="flex min-h-[50px] shrink-0 items-center justify-between gap-3 border-t border-[#dfe6e1] bg-[#f7faf8] px-4 py-2">
          <p className="hidden text-[11px] text-[#6c7a71] sm:block">ATS scores are estimates; different systems parse resumes differently.</p>
          <button type="button" onClick={onClose} style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2 }} className="ml-auto rounded-md bg-[#2875b9] px-7 py-2 text-sm font-bold text-white hover:bg-[#2369a6]">Close</button>
        </footer>
      </section>
    </div>
  );
}
