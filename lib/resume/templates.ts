import type { ResumeDocument, ResumeEntry, TemplateKey } from "./types";
import { isValidProfilePhoto } from "./profile";

/** Page margin applied by the PDF endpoint (preview mode reproduces it with body padding). */
export const PDF_MARGIN = "15mm";

export type TemplateInfo = { key: TemplateKey; name: string; description: string; bestFor: string };

export const templates: TemplateInfo[] = [
  { key: "minimal", name: "Minimal", description: "Clean sans-serif, thin rules, maximum whitespace.", bestFor: "Any role, first resumes" },
  { key: "modern", name: "Modern", description: "Brand-green accents with a bold left bar on headings.", bestFor: "Product, design, marketing" },
  { key: "executive", name: "Executive", description: "Serif type and formal section rules.", bestFor: "Senior and leadership roles" },
  { key: "technical", name: "Technical", description: "Monospace details and compact spacing for dense experience.", bestFor: "Software and data roles" },
  { key: "classic", name: "Classic", description: "Traditional Times layout that fits more on one page.", bestFor: "Academic, finance, legal" },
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
  minimal: { font: "Arial, Helvetica, sans-serif", size: 14.7, accent: "#374151", align: "left", heading: "rule", gap: 20 },
  modern: { font: "Arial, Helvetica, sans-serif", size: 14.7, accent: "#215c43", align: "left", heading: "bar", gap: 20 },
  executive: { font: "Georgia, 'Times New Roman', serif", size: 14.7, accent: "#1f2a44", align: "left", heading: "double", gap: 22 },
  technical: { font: "ui-monospace, Menlo, Consolas, 'Courier New', monospace", size: 14.7, accent: "#0f766e", align: "left", heading: "rule", gap: 16 },
  classic: { font: "'Times New Roman', Times, serif", size: 14.7, accent: "#111111", align: "left", heading: "plain", gap: 16 },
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
  double: "h2{border-top:1px solid var(--accent);border-bottom:1px solid var(--accent);padding:4px 0}",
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
    ? entry.lines.length ? `<ul>${entry.lines.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>` : ""
    : entry.lines.map((l) => `<p class="detail">${escapeHtml(l)}</p>`).join("");
  return `<div class="entry"><h3>${escapeHtml(entry.heading)}</h3>${lines}</div>`;
};

const section = (title: string, body: string) => (body ? `<section><h2>${title}</h2>${body}</section>` : "");

const contactHtml = (value: string) => {
  const escaped = escapeHtml(value);
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return `<a href="mailto:${escaped}">${escaped}</a>`;
  }
  if (/^(?:https?:\/\/)?(?:www\.)?[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(value)) {
    const href = value.startsWith("http://") || value.startsWith("https://") ? value : `https://${value}`;
    return `<a href="${escapeHtml(href)}">${escaped}</a>`;
  }
  return escaped;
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
  const style = styles[key] ?? styles.minimal;
  const { basics } = doc;
  const photo = isValidProfilePhoto(basics.photo)
    ? `<img class="profile-photo" src="${escapeHtml(basics.photo)}" alt="Profile photo">`
    : "";
  const body = [
    `<header>${photo}<h1>${escapeHtml(basics.name || "Your Name")}</h1>`,
    basics.headline ? `<div class="headline">${escapeHtml(basics.headline)}</div>` : "",
    basics.contact.length ? `<div class="contact">${basics.contact.map(contactHtml).join(" | ")}</div>` : "",
    `</header>`,
    section("Summary", doc.summary ? `<p>${escapeHtml(doc.summary)}</p>` : ""),
    section("Experience", doc.experience.map((e) => entryHtml(e, true)).join("")),
    section("Projects", doc.projects.map((e) => entryHtml(e, true)).join("")),
    section("Education", doc.education.map((e) => entryHtml(e, false)).join("")),
    section("Skills", doc.skills.length ? `<p>${doc.skills.map(escapeHtml).join(", ")}</p>` : ""),
  ].join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(basics.name || "Resume")} — Resume</title><style>${css(style, mode, Boolean(photo))}</style></head><body>${body}</body></html>`;
}
