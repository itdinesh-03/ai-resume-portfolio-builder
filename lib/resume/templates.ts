import type { ResumeDocument, ResumeEntry, TemplateKey } from "./types";
import { isValidProfilePhoto } from "./profile";

/** Page margin applied by the PDF endpoint (preview mode reproduces it with body padding). */
export const PDF_MARGIN = "15mm";
const PDF_PAGE_PADDING = "8mm";

export type TemplateInfo = {
  key: TemplateKey;
  name: string;
  description: string;
  bestFor: string;
};

const uploadedTemplatePageBackgrounds: Partial<Record<TemplateKey, string>> = {
  "ats-plain": "#fff",
  "coral-banner": "#fbeee9",
  "dev-dark": "#0d1117",
  executive2: "#ecebe8",
  "minimal-serif": "#f7f7f5",
  "modern-cards": "#efeafb",
  sidebar: "#e9eeee",
  "skill-bars": "#e8f1ec",
  "swiss-grid": "#f2f2f2",
  timeline: "#eef0f4",
};

const uploadedTemplateKeys: TemplateKey[] = [
  "ats-plain",
  "coral-banner",
  "dev-dark",
  "executive2",
  "minimal-serif",
  "modern-cards",
  "sidebar",
  "skill-bars",
  "swiss-grid",
  "timeline",
];

export const getResumePdfMargin = (key: TemplateKey) =>
  uploadedTemplateKeys.includes(key)
    ? {
        top: PDF_PAGE_PADDING,
        right: "0mm",
        bottom: PDF_PAGE_PADDING,
        left: "0mm",
      }
    : PDF_MARGIN;

export const getResumePreviewBackground = (key: TemplateKey) =>
  uploadedTemplatePageBackgrounds[key] ?? "#fff";

export const templates: TemplateInfo[] = [
  {
    key: "minimal",
    name: "Minimal",
    description: "Clean sans-serif, thin rules, maximum whitespace.",
    bestFor: "Any role, first resumes",
  },
  {
    key: "modern",
    name: "Modern",
    description: "Brand-green accents with a bold left bar on headings.",
    bestFor: "Product, design, marketing",
  },
  {
    key: "executive",
    name: "Executive",
    description: "Serif type and formal section rules.",
    bestFor: "Senior and leadership roles",
  },
  {
    key: "technical",
    name: "Technical",
    description: "Monospace details and compact spacing for dense experience.",
    bestFor: "Software and data roles",
  },
  {
    key: "classic",
    name: "Classic",
    description: "Traditional Times layout that fits more on one page.",
    bestFor: "Academic, finance, legal",
  },
  {
    key: "ats-plain",
    name: "ATS Plain",
    description: "A plain, text-first layout with clear section rules.",
    bestFor: "Maximum ATS compatibility",
  },
  {
    key: "coral-banner",
    name: "Coral Banner",
    description: "A warm coral header with a clean document layout.",
    bestFor: "Creative and customer-facing roles",
  },
  {
    key: "dev-dark",
    name: "Dev Dark",
    description: "A dark, monospace-inspired developer layout.",
    bestFor: "Software and engineering roles",
  },
  {
    key: "executive2",
    name: "Executive Pro",
    description: "A formal executive layout with a compact header.",
    bestFor: "Management and executive roles",
  },
  {
    key: "minimal-serif",
    name: "Minimal Serif",
    description: "Centered serif headings with restrained rules.",
    bestFor: "Consulting, academic, editorial",
  },
  {
    key: "modern-cards",
    name: "Modern Cards",
    description: "A modern layout with softly grouped resume sections.",
    bestFor: "Product, design, startup roles",
  },
  {
    key: "sidebar",
    name: "Sidebar",
    description: "A structured teal sidebar for profile and skills.",
    bestFor: "Technical and professional roles",
  },
  {
    key: "skill-bars",
    name: "Skill Bars",
    description: "A split layout with visible skills and experience.",
    bestFor: "Technical and operations roles",
  },
  {
    key: "swiss-grid",
    name: "Swiss Grid",
    description: "A precise grid-inspired layout with strong hierarchy.",
    bestFor: "Design and strategy roles",
  },
  {
    key: "timeline",
    name: "Timeline",
    description: "An experience timeline with a structured vertical flow.",
    bestFor: "Career growth and consulting roles",
  },
];

export const isTemplateKey = (value: unknown): value is TemplateKey =>
  templates.some((template) => template.key === value);

type Style = {
  font: string;
  size: number;
  accent: string;
  align: "left" | "center";
  heading: "rule" | "bar" | "double" | "plain";
  gap: number; // section gap in px
};

const styles: Record<TemplateKey, Style> = {
  minimal: {
    font: "Arial, Helvetica, sans-serif",
    size: 14.7,
    accent: "#374151",
    align: "left",
    heading: "rule",
    gap: 20,
  },
  modern: {
    font: "Arial, Helvetica, sans-serif",
    size: 14.7,
    accent: "#215c43",
    align: "left",
    heading: "bar",
    gap: 20,
  },
  executive: {
    font: "Georgia, 'Times New Roman', serif",
    size: 14.7,
    accent: "#1f2a44",
    align: "left",
    heading: "double",
    gap: 22,
  },
  technical: {
    font: "ui-monospace, Menlo, Consolas, 'Courier New', monospace",
    size: 14.7,
    accent: "#0f766e",
    align: "left",
    heading: "rule",
    gap: 16,
  },
  classic: {
    font: "'Times New Roman', Times, serif",
    size: 14.7,
    accent: "#111111",
    align: "left",
    heading: "plain",
    gap: 16,
  },
  "ats-plain": {
    font: "Arial, Helvetica, sans-serif",
    size: 14.7,
    accent: "#111111",
    align: "left",
    heading: "plain",
    gap: 18,
  },
  "coral-banner": {
    font: "'Gill Sans', 'Segoe UI', Arial, sans-serif",
    size: 14.7,
    accent: "#e4572e",
    align: "left",
    heading: "bar",
    gap: 18,
  },
  "dev-dark": {
    font: "ui-monospace, Menlo, Consolas, monospace",
    size: 14.7,
    accent: "#58a6ff",
    align: "left",
    heading: "plain",
    gap: 18,
  },
  executive2: {
    font: "Georgia, 'Times New Roman', serif",
    size: 14.7,
    accent: "#1f2a44",
    align: "left",
    heading: "double",
    gap: 20,
  },
  "minimal-serif": {
    font: "Georgia, 'Times New Roman', serif",
    size: 14.7,
    accent: "#222222",
    align: "center",
    heading: "rule",
    gap: 20,
  },
  "modern-cards": {
    font: "Arial, Helvetica, sans-serif",
    size: 14.7,
    accent: "#2563eb",
    align: "left",
    heading: "bar",
    gap: 16,
  },
  sidebar: {
    font: "Arial, Helvetica, sans-serif",
    size: 14.7,
    accent: "#0f4c4c",
    align: "left",
    heading: "bar",
    gap: 18,
  },
  "skill-bars": {
    font: "'Segoe UI', Arial, sans-serif",
    size: 14.7,
    accent: "#4f46e5",
    align: "left",
    heading: "bar",
    gap: 18,
  },
  "swiss-grid": {
    font: "Arial, Helvetica, sans-serif",
    size: 14.7,
    accent: "#18181b",
    align: "left",
    heading: "plain",
    gap: 16,
  },
  timeline: {
    font: "'Segoe UI', Arial, sans-serif",
    size: 14.7,
    accent: "#0f766e",
    align: "left",
    heading: "bar",
    gap: 18,
  },
};

export const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const headingCss: Record<Style["heading"], string> = {
  rule: "h2{border-bottom:1px solid #d1d5db;padding-bottom:4px}",
  bar: "h2{border-left:4px solid var(--accent);padding-left:8px}",
  double:
    "h2{border-top:1px solid var(--accent);border-bottom:1px solid var(--accent);padding:4px 0}",
  plain: "h2{border-bottom:1.5px solid #111;padding-bottom:2px}",
};

const css = (s: Style, mode: "pdf" | "preview", withPhoto: boolean) => `
@page{size:A4;margin:${mode === "pdf" ? PDF_MARGIN : "0mm"}}
*{box-sizing:border-box}
:root{--accent:${s.accent}}
html,body{margin:0;padding:0}
body{font-family:${s.font};font-size:${s.size}px;line-height:1.5;color:#1b1f24;background:#fff;overflow-wrap:anywhere;text-align:left;-webkit-print-color-adjust:exact;print-color-adjust:exact;${mode === "preview" ? `width:210mm;min-height:297mm;padding:${PDF_MARGIN};` : ""}}
header{text-align:${s.align};margin-bottom:${s.gap}px;${withPhoto ? "position:relative;padding-right:82px;" : ""}}
.profile-photo{position:absolute;right:0;top:0;width:68px;height:68px;object-fit:cover;border-radius:50%;border:2px solid #e5e7eb}
h1{margin:0;font-size:${Math.round(s.size * 2.3)}px;line-height:1.15;letter-spacing:${s.heading === "double" ? "1px" : "0"};color:${s.heading === "plain" ? "#111" : "var(--accent)"}}
.headline{margin-top:4px;font-size:${Math.round(s.size * 1.15)}px;font-weight:bold}
.contact{margin-top:6px;font-size:${s.size - 1}px;color:#4b5563}
.contact a{color:inherit;text-decoration:underline;text-underline-offset:2px}
section{margin-top:${s.gap}px}
h2{margin:0 0 8px;font-size:16px;text-transform:uppercase;letter-spacing:.12em;color:var(--accent);break-after:avoid}
${headingCss[s.heading]}
.entry{margin-top:8px;break-inside:avoid}
.entry:first-of-type{margin-top:0}
.entry h3{margin:0;font-size:${s.size + 0.5}px}
ul{margin:4px 0 0;padding-left:18px}
li{margin:2px 0}
.detail{margin:2px 0 0;color:#374151}
p{margin:0}
`;

const entryHtml = (entry: ResumeEntry, asBullets: boolean) => {
  const lines = asBullets
    ? entry.lines.length
      ? `<ul>${entry.lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>`
      : ""
    : entry.lines.map((l) => `<p class="detail">${escapeHtml(l)}</p>`).join("");
  return `<div class="entry"><h3>${escapeHtml(entry.heading)}</h3>${lines}</div>`;
};

const section = (title: string, body: string) =>
  body ? `<section><h2>${title}</h2>${body}</section>` : "";

const contactHtml = (value: string) => {
  const escaped = escapeHtml(value);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return `<a href="mailto:${escaped}" style="cursor:pointer">${escaped}</a>`;
  }
  if (/^\+?[\d\s().-]{7,}$/.test(value)) {
    const phone = value.replace(/[^\d+]/g, "");
    return `<a href="tel:${escapeHtml(phone)}" style="cursor:pointer">${escaped}</a>`;
  }
  if (
    /^https?:\/\//i.test(value) ||
    /^www\.[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(value) ||
    /^localhost(?::\d+)?(?:\/[^\s]*)?$/i.test(value) ||
    /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s]*)?$/i.test(value)
  ) {
    const href =
      value.startsWith("http://") || value.startsWith("https://")
        ? value
        : `https://${value}`;
    return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="cursor:pointer">${escaped}</a>`;
  }
  return escaped;
};

const renderModernCardsHtml = (
  doc: ResumeDocument,
  mode: "pdf" | "preview",
) => {
  const { basics } = doc;
  const experienceEntries = doc.experience
    .map((entry) => {
      const firstLine = entry.lines[0] ?? "";
      const hasDate = /\b(?:19|20)\d{2}\b/.test(firstLine);
      const date = hasDate ? firstLine : "";
      const bullets = hasDate ? entry.lines.slice(1) : entry.lines;
      return `
      <h3 style="margin-top:10px">${escapeHtml(entry.heading)}</h3>
      ${date ? `<p class="d">${escapeHtml(date)}</p>` : ""}
      ${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}
    `;
    })
    .join("");
  const education = doc.education
    .map(
      (entry) =>
        `<p>${escapeHtml(entry.heading)}${entry.lines.length ? `, ${entry.lines.map(escapeHtml).join(", ")}` : ""}</p>`,
    )
    .join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(basics.name || "Resume")} — Resume</title><style>
*{box-sizing:border-box}
body{margin:0;line-height:1.55;background:${mode === "preview" ? "#efeafb" : "#efeafb"};font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#241b3a}
ul{margin:6px 0;padding-left:20px}
li{margin:3px 0}
h1,h2,h3,p{margin:0}
.page{max-width:840px;margin:${mode === "preview" ? "24px auto" : "0 auto"};padding:0 16px}
.hd{background:#5b3cc4;color:#fff;border-radius:16px;padding:28px 32px}
h1{font-size:30px;color:inherit}
.hd h1{color:#fff}
.hd p{opacity:.9;font-size:14px;margin-top:4px;color:#fff}
.card{background:#fff;border-radius:12px;padding:20px 24px;margin-top:14px;box-shadow:0 1px 6px rgba(60,30,120,.12)}
h2{color:#5b3cc4;font-size:17px;margin-bottom:8px}
h3{font-size:16px}
.d{color:#6f6590;font-size:13px}
.chip{display:inline-block;background:#ece6fb;color:#4b2fa8;border-radius:14px;padding:3px 12px;margin:3px 4px 3px 0;font-size:13px}
a{color:inherit;text-decoration:none}
</style></head><body><div class="page">
<div class="hd"><h1>${escapeHtml(basics.name || "Your Name")}</h1>${basics.headline ? `<p>${escapeHtml(basics.headline)}</p>` : ""}${basics.contact.length ? `<p>${basics.contact.map(contactHtml).join(" · ")}</p>` : ""}</div>
${doc.summary ? `<div class="card"><h2>Summary</h2><p>${escapeHtml(doc.summary)}</p></div>` : ""}
${doc.experience.length ? `<div class="card"><h2>Experience</h2>${experienceEntries}</div>` : ""}
${doc.skills.length ? `<div class="card"><h2>Skills</h2>${doc.skills.map((skill) => `<span class="chip">${escapeHtml(skill)}</span>`).join("")}</div>` : ""}
${education ? `<div class="card"><h2>Education</h2>${education}</div>` : ""}
</div></body></html>`;
};

const splitEntry = (entry: ResumeEntry) => {
  const first = entry.lines[0] ?? "";
  const hasDate = /\b(?:19|20)\d{2}\b/.test(first) || /Present/i.test(first);
  return {
    meta: hasDate ? first : "",
    bullets: hasDate ? entry.lines.slice(1) : entry.lines,
  };
};

const entryList = (entries: ResumeEntry[], withMeta = true) =>
  entries
    .map((entry) => {
      const { meta, bullets } = splitEntry(entry);
      return `<div class="entry"><h3>${escapeHtml(entry.heading)}</h3>${withMeta && meta ? `<p class="d">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}</div>`;
    })
    .join("");

const educationText = (doc: ResumeDocument) =>
  doc.education
    .map(
      (entry) =>
        `${escapeHtml(entry.heading)}${entry.lines.length ? `, ${entry.lines.map(escapeHtml).join(", ")}` : ""}`,
    )
    .join("<br>");

const renderUploadedTemplateHtml = (
  doc: ResumeDocument,
  key: TemplateKey,
  mode: "pdf" | "preview",
) => {
  const { basics } = doc;
  const name = escapeHtml(basics.name || "Your Name");
  const headline = escapeHtml(basics.headline);
  const contact = basics.contact.map(contactHtml).join(" · ");
  const summary = escapeHtml(doc.summary);
  const skills = doc.skills.map(escapeHtml);
  const experience = entryList(doc.experience);
  const projects = entryList(doc.projects);
  const education = educationText(doc);

  if (key === "ats-plain") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
*{box-sizing:border-box}body{margin:0;line-height:1.55;background:#fff;font-family:Arial,Helvetica,sans-serif;color:#000;font-size:15px}a{color:inherit;text-decoration:none}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}h1,h2,h3,p{margin:0}.page{max-width:780px;margin:0 auto;padding:36px 28px}h1{font-size:26px;color:#000}h2{font-size:15px;border-bottom:1px solid #000;margin:20px 0 6px;color:#000}h3{font-size:15px;margin-top:10px;color:#000}.d{color:#444;font-size:13px}
</style></head><body><div class="page"><h1>${name}</h1>${headline ? `<p class="d">${headline}</p>` : ""}${contact ? `<p class="d">${contact}</p>` : ""}${summary ? `<h2>Summary</h2><p>${summary}</p>` : ""}${experience ? `<h2>Experience</h2>${experience}` : ""}${projects ? `<h2>Projects</h2>${projects}` : ""}${skills.length ? `<h2>Skills</h2><p>${skills.join(", ")}</p>` : ""}${education ? `<h2>Education</h2><p>${education}</p>` : ""}</div></body></html>`;
  }

  if (key === "coral-banner") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
*{box-sizing:border-box}body{margin:0;line-height:1.55;background:#fbeee9;font-family:'Gill Sans','Segoe UI',Arial,sans-serif;color:#2b1d1a}a{color:inherit;text-decoration:none}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}h1,h2,h3,p{margin:0}.page{max-width:840px;margin:${mode === "preview" ? "24px auto" : "0 auto"};background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.12)}.hd{display:flex;align-items:center;gap:22px;background:#e4572e;color:#fff;padding:30px 36px}.av{width:84px;height:84px;border-radius:50%;background:#fff;color:#e4572e;font-size:32px;font-weight:bold;display:flex;align-items:center;justify-content:center}.hd h1{font-size:30px;color:#fff}.hd p{font-size:14px;margin-top:3px;color:#fff}.bd{padding:26px 36px 36px}h2{font-size:18px;color:#e4572e;margin:22px 0 8px}h2:first-child{margin-top:0}h3{font-size:16px;color:#2b1d1a}.d{color:#7a6560;font-size:13px}.job{border-left:4px solid #f5c4b4;padding-left:14px;margin-bottom:12px}@media(max-width:600px){.page{margin:0}.hd{padding:20px}.bd{padding:20px}}
</style></head><body><div class="page"><div class="hd"><div class="av">${escapeHtml(
      basics.name
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "R",
    )}</div><div><h1>${name}</h1>${headline ? `<p>${headline}</p>` : ""}${contact ? `<p>${contact}</p>` : ""}</div></div><div class="bd">${summary ? `<h2>About</h2><p>${summary}</p>` : ""}${
      experience
        ? `<h2>Experience</h2>${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<div class="job"><h3>${escapeHtml(entry.heading)}</h3>${meta ? `<p class="d">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}</div>`;
            })
            .join("")}`
        : ""
    }${skills.length ? `<h2>Skills</h2><p>${skills.join(", ")}</p>` : ""}${education ? `<h2>Education</h2><p>${education}</p>` : ""}${projects ? `<h2>Projects</h2>${projects}` : ""}</div></div></body></html>`;
  }

  if (key === "dev-dark") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
body{margin:0;background:#0d1117;font-family:'JetBrains Mono','Fira Code',Consolas,monospace;color:#c9d1d9;line-height:1.65;font-size:14px}a{color:inherit;text-decoration:underline;text-underline-offset:2px}.page{max-width:820px;margin:${mode === "preview" ? "24px auto" : "0 auto"};padding:36px 40px;border:1px solid #30363d;border-radius:8px;background:#161b22}h1,h2,h3,p{margin:0}h1{font-size:28px;color:#58a6ff}.r{color:#8b949e;margin:2px 0 14px}.c{color:#8b949e}h2{font-size:16px;color:#7ee787;margin:28px 0 10px}h2::before{content:'## ';color:#6e7681}h3{font-size:15px;color:#e6edf3;margin:14px 0 0}.m{color:#8b949e;font-size:13px}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}.tags span{display:inline-block;background:#1f2a37;border:1px solid #30363d;color:#79c0ff;padding:2px 10px;margin:3px 4px 3px 0;border-radius:12px;font-size:13px}@media(max-width:600px){.page{margin:0;border-radius:0;padding:22px}}
</style></head><body><div class="page"><h1>${name}</h1>${headline ? `<p class="r">${headline}</p>` : ""}${contact ? `<p class="c">${contact}</p>` : ""}${summary ? `<h2>about</h2><p>${summary}</p>` : ""}${skills.length ? `<h2>stack</h2><div class="tags">${skills.map((skill) => `<span>${skill}</span>`).join("")}</div>` : ""}${
      experience
        ? `<h2>experience</h2>${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<div class="entry"><h3>${escapeHtml(entry.heading)}</h3>${meta ? `<p class="m">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}</div>`;
            })
            .join("")}`
        : ""
    }${education ? `<h2>education</h2><p>${education}</p>` : ""}${projects ? `<h2>projects</h2>${projects}` : ""}</div></body></html>`;
  }

  if (key === "executive2") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
*{box-sizing:border-box}body{margin:0;line-height:1.55;background:#ecebe8;font-family:Garamond,Georgia,serif;color:#1a1f2b;font-size:17px}a{color:inherit;text-decoration:none}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}h1,h2,h3,p{margin:0}.page{max-width:780px;margin:${mode === "preview" ? "24px auto" : "0 auto"};background:#fff;padding:52px 60px;border-top:10px solid #1f3a5f;box-shadow:0 1px 8px rgba(0,0,0,.12)}h1{font-size:38px;color:#1f3a5f}.d{color:#555;font-size:15px}h2{font-size:18px;color:#1f3a5f;border-bottom:1px solid #1f3a5f;margin:26px 0 8px;padding-bottom:2px}h3{font-size:17px;margin-top:10px;color:#1a1f2b}@media(max-width:600px){.page{padding:26px 22px;margin:0}}
</style></head><body><div class="page"><h1>${name}</h1><p class="d">${[headline, contact].filter(Boolean).join(" | ")}</p>${summary ? `<h2>Executive summary</h2><p>${summary}</p>` : ""}${
      experience
        ? `<h2>Professional experience</h2>${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<h3>${escapeHtml(entry.heading)}${meta ? ` <span class="d">(${escapeHtml(meta)})</span>` : ""}</h3>${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}`;
            })
            .join("")}`
        : ""
    }${skills.length ? `<h2>Core skills</h2><p>${skills.join(", ")}</p>` : ""}${education ? `<h2>Education</h2><p>${education}</p>` : ""}${projects ? `<h2>Projects</h2>${projects}` : ""}</div></body></html>`;
  }

  if (key === "minimal-serif") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
body{margin:0;background:#f7f7f5;font-family:Georgia,'Times New Roman',serif;color:#222;line-height:1.6}.page{max-width:760px;margin:${mode === "preview" ? "24px auto" : "0 auto"};background:#fff;padding:56px 64px;box-shadow:0 1px 8px rgba(0,0,0,.1)}header{text-align:center;margin-bottom:28px}h1{font-size:36px;font-weight:normal;letter-spacing:1px;margin:0;color:#222}header p{margin:6px 0 0;color:#555;font-size:15px}h2{font-size:17px;font-style:italic;font-weight:normal;border-bottom:1px solid #999;margin:28px 0 10px;padding-bottom:3px;color:#222}h3{font-size:16px;margin:14px 0 0;color:#222}.m{margin:0;color:#666;font-style:italic;font-size:14px}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}@media(max-width:600px){.page{padding:28px 22px;margin:0}}
</style></head><body><div class="page"><header><h1>${name}</h1>${headline ? `<p>${headline}${basics.contact.length ? ` · ${basics.contact[0]}` : ""}</p>` : ""}${contact ? `<p>${contact}</p>` : ""}</header>${summary ? `<h2>Summary</h2><p>${summary}</p>` : ""}${
      experience
        ? `<h2>Experience</h2>${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<h3>${escapeHtml(entry.heading)}</h3>${meta ? `<p class="m">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}`;
            })
            .join("")}`
        : ""
    }${skills.length ? `<h2>Skills</h2><p>${skills.join(", ")}</p>` : ""}${education ? `<h2>Education</h2><p>${education}</p>` : ""}${projects ? `<h2>Projects</h2>${projects}` : ""}</div></body></html>`;
  }

  if (key === "skill-bars") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
*{box-sizing:border-box}body{margin:0;line-height:1.55;background:#e8f1ec;font-family:'Trebuchet MS',Arial,sans-serif;color:#1b2b22}a{color:inherit;text-decoration:none}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}h1,h2,h3,p{margin:0}.page{max-width:880px;margin:${mode === "preview" ? "24px auto" : "0 auto"};background:#fff;display:grid;grid-template-columns:1fr 280px;box-shadow:0 2px 12px rgba(0,0,0,.12)}.l{padding:36px}.r{background:#f3f8f5;padding:36px 24px}h1{font-size:30px;color:#1f7a4d}h2{font-size:17px;color:#1f7a4d;margin:20px 0 8px}h3{font-size:16px;margin-top:10px;color:#1b2b22}.d{color:#5a6d62;font-size:13px}.b{margin:10px 0;font-size:14px;color:#1b2b22}.b i{display:block;height:8px;background:#d3e5db;border-radius:4px;margin-top:3px}.b b{display:block;height:8px;background:#1f7a4d;border-radius:4px}@media(max-width:700px){.page{grid-template-columns:1fr;margin:0}}
</style></head><body><div class="page"><div class="l"><h1>${name}</h1>${headline ? `<p class="d">${headline}</p>` : ""}${summary ? `<h2>Summary</h2><p>${summary}</p>` : ""}${
      experience
        ? `<h2>Experience</h2>${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<h3>${escapeHtml(entry.heading)}</h3>${meta ? `<p class="d">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}`;
            })
            .join("")}`
        : ""
    }${projects ? `<h2>Projects</h2>${projects}` : ""}</div><div class="r"><h2 style="margin-top:0">Contact</h2>${contact ? `<p class="d">${contact.replace(/ · /g, "<br>")}</p>` : ""}${skills.length ? `<h2>Skill level</h2>${skills.map((skill, index) => `<div class="b"><span>${skill}</span><i><b style="width:${92 - (index % 6) * 7}%"></b></i></div>`).join("")}` : ""}${education ? `<h2>Education</h2><p class="d">${education}</p>` : ""}</div></div></body></html>`;
  }

  if (key === "swiss-grid") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
*{box-sizing:border-box}body{margin:0;line-height:1.55;background:#f2f2f2;font-family:Helvetica,Arial,sans-serif;color:#111}a{color:inherit;text-decoration:none}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}h1,h2,h3,p{margin:0}.page{max-width:860px;margin:${mode === "preview" ? "24px auto" : "0 auto"};background:#fff;padding:48px;box-shadow:0 1px 10px rgba(0,0,0,.12)}h1{font-size:40px;letter-spacing:-1px;color:#111}.sub{color:#d6232a;font-weight:bold;margin:4px 0}.row{display:grid;grid-template-columns:150px 1fr;gap:24px;border-top:2px solid #111;padding:16px 0;margin-top:18px}.row h2{font-size:15px;color:#111}.d{color:#666;font-size:13px}h3{font-size:16px;color:#111}@media(max-width:640px){.page{padding:24px;margin:0}.row{grid-template-columns:1fr;gap:6px}}
</style></head><body><div class="page"><h1>${name}</h1>${headline ? `<p class="sub">${headline}</p>` : ""}${contact ? `<p class="d">${contact}</p>` : ""}${summary ? `<div class="row"><h2>Profile</h2><p>${summary}</p></div>` : ""}${
      experience
        ? `<div class="row"><h2>Experience</h2><div>${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<div style="margin-bottom:14px"><h3>${escapeHtml(entry.heading)}</h3>${meta ? `<p class="d">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}</div>`;
            })
            .join("")}</div></div>`
        : ""
    }${skills.length ? `<div class="row"><h2>Skills</h2><p>${skills.join(", ")}</p></div>` : ""}${education ? `<div class="row"><h2>Education</h2><p>${education}</p></div>` : ""}${projects ? `<div class="row"><h2>Projects</h2><div>${projects}</div></div>` : ""}</div></body></html>`;
  }

  if (key === "timeline") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
body{margin:0;background:#eef0f4;font-family:'Trebuchet MS',Helvetica,Arial,sans-serif;color:#1c2333;line-height:1.5}.page{max-width:860px;margin:${mode === "preview" ? "24px auto" : "0 auto"};background:#fff;box-shadow:0 2px 14px rgba(0,0,0,.12)}header{background:#1c2a4a;color:#fff;padding:34px 40px;border-bottom:6px solid #f2a93b}h1{margin:0;font-size:32px;color:#fff}header p{margin:4px 0;color:#d5dcee;font-size:14px}.body{padding:28px 40px 36px}h2{font-size:19px;color:#1c2a4a;margin:24px 0 12px}.tl{border-left:3px solid #f2a93b;padding-left:22px;margin-left:6px}.tl h3{position:relative;font-size:16px;margin:0;color:#1c2333}.tl h3::before{content:'';position:absolute;left:-31px;top:5px;width:12px;height:12px;border-radius:50%;background:#1c2a4a;border:2px solid #f2a93b}.tl .m{margin:0 0 4px;color:#5d6780;font-size:13px}ul{margin:6px 0;padding-left:20px}li{margin:3px 0}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.grid div{background:#f3f5fa;border-left:3px solid #f2a93b;padding:6px 10px;font-size:14px;color:#1c2333}@media(max-width:600px){.page{margin:0}header,.body{padding:22px}}
</style></head><body><div class="page"><header><h1>${name}</h1>${headline ? `<p>${headline}</p>` : ""}${contact ? `<p>${contact}</p>` : ""}</header><div class="body">${summary ? `<h2>Summary</h2><p>${summary}</p>` : ""}${
      experience
        ? `<h2>Experience</h2><div class="tl">${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<h3>${escapeHtml(entry.heading)}</h3>${meta ? `<p class="m">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}`;
            })
            .join("")}</div>`
        : ""
    }${skills.length ? `<h2>Skills</h2><div class="grid">${skills.map((skill) => `<div>${skill}</div>`).join("")}</div>` : ""}${education ? `<h2>Education</h2><p>${education}</p>` : ""}${projects ? `<h2>Projects</h2>${projects}` : ""}</div></div></body></html>`;
  }

  if (key === "sidebar") {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${name} — Resume</title><style>
*{box-sizing:border-box}body{margin:0;background:#e9eeee;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#1d2b2b;line-height:1.5}aside a{color:inherit;text-decoration:underline;text-underline-offset:2px}.page{max-width:900px;margin:${mode === "preview" ? "24px auto" : "0 auto"};display:grid;grid-template-columns:260px 1fr;background:#fff;box-shadow:0 2px 14px rgba(0,0,0,.12)}aside{background:#0f4c4c;color:#e6f3f3;padding:36px 24px}aside h1{font-size:26px;margin:0 0 4px;line-height:1.15;color:#fff}aside .r{color:#9fd3d0;margin:0 0 24px}aside h2{font-size:15px;border-bottom:1px solid #2f7373;padding-bottom:4px;margin:22px 0 8px;color:#e6f3f3}aside p,aside li{font-size:14px;margin:4px 0;color:#e6f3f3}aside ul{padding:0;list-style:none}main{padding:36px 32px;color:#1d2b2b}main h2{font-size:20px;color:#0f4c4c;border-bottom:2px solid #0f4c4c;padding-bottom:4px;margin:0 0 12px}h3{font-size:16px;margin:14px 0 0;color:#1d2b2b}.m{margin:0 0 4px;color:#5a6b6b;font-size:13px}ul{margin:6px 0 12px;padding-left:20px}li{margin:3px 0}section{margin-bottom:26px}@media(max-width:700px){.page{grid-template-columns:1fr;margin:0}}
</style></head><body><div class="page"><aside><h1>${name}</h1>${headline ? `<p class="r">${headline}</p>` : ""}<h2>Contact</h2>${basics.contact.length ? `<p>${basics.contact.map(contactHtml).join("</p><p>")}</p>` : ""}${skills.length ? `<h2>Skills</h2><ul>${skills.map((skill) => `<li>${skill}</li>`).join("")}</ul>` : ""}${education ? `<h2>Education</h2><p>${education.replace(/, /, "<br>")}</p>` : ""}</aside><main>${summary ? `<section><h2>Summary</h2><p>${summary}</p></section>` : ""}${
      experience
        ? `<section><h2>Experience</h2>${doc.experience
            .map((entry) => {
              const { meta, bullets } = splitEntry(entry);
              return `<h3>${escapeHtml(entry.heading)}</h3>${meta ? `<p class="m">${escapeHtml(meta)}</p>` : ""}${bullets.length ? `<ul>${bullets.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}`;
            })
            .join("")}</section>`
        : ""
    }${projects ? `<section><h2>Projects</h2>${projects}</section>` : ""}</main></div></body></html>`;
  }

  return "";
};

/**
 * Render a complete, self-contained HTML document (no scripts, no external
 * resources, system fonts only). All user text is HTML-escaped.
 * - "pdf": page margins are applied by the PDF endpoint.
 * - "preview": margins are reproduced with body padding for on-screen display.
 */
export function renderResumeHtml(
  doc: ResumeDocument,
  key: TemplateKey,
  mode: "pdf" | "preview" = "pdf",
): string {
  if (uploadedTemplateKeys.includes(key)) {
    const html =
      key === "modern-cards"
        ? renderModernCardsHtml(doc, mode)
        : renderUploadedTemplateHtml(doc, key, mode);
    if (mode === "preview") return html;
    const pageBackground = uploadedTemplatePageBackgrounds[key];
    if (!pageBackground) {
      throw new Error(`Missing PDF page background for template "${key}".`);
    }
    const printCanvasStyle =
      key === "dev-dark"
        ? "@media print{body{background:#161b22!important}.page{border:0;border-radius:0}}"
        : "";
    return html.replace(
      "</head>",
      `<style>@page{size:A4;margin:${PDF_PAGE_PADDING} 0;background:${pageBackground}}html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2{break-after:avoid;page-break-after:avoid}.entry{break-inside:avoid;page-break-inside:avoid}${printCanvasStyle}</style></head>`,
    );
  }
  const style = styles[key] ?? styles.minimal;
  const { basics } = doc;
  const photo = isValidProfilePhoto(basics.photo)
    ? `<img class="profile-photo" src="${escapeHtml(basics.photo)}" alt="Profile photo">`
    : "";
  const body = [
    `<header>${photo}<h1>${escapeHtml(basics.name || "Your Name")}</h1>`,
    basics.headline
      ? `<div class="headline">${escapeHtml(basics.headline)}</div>`
      : "",
    basics.contact.length
      ? `<div class="contact">${basics.contact.map(contactHtml).join(" | ")}</div>`
      : "",
    `</header>`,
    section("Summary", doc.summary ? `<p>${escapeHtml(doc.summary)}</p>` : ""),
    section(
      "Experience",
      doc.experience.map((e) => entryHtml(e, true)).join(""),
    ),
    section("Projects", doc.projects.map((e) => entryHtml(e, true)).join("")),
    section(
      "Education",
      doc.education.map((e) => entryHtml(e, false)).join(""),
    ),
    section(
      "Skills",
      doc.skills.length
        ? `<p>${doc.skills.map(escapeHtml).join(", ")}</p>`
        : "",
    ),
  ].join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(basics.name || "Resume")} — Resume</title><style>${css(style, mode, Boolean(photo))}</style></head><body>${body}</body></html>`;
}
