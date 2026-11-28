# CV / Resume Rules: Complete Checklist

Page size, text size, formatting, structure, content and ATS rules, plus how the CareerCraft templates compare.

## 1. Page size and layout

- **A4:** 210 × 297 mm (8.27 × 11.69 in, 595 × 842 pt, 794 × 1123 px at 96 dpi). Use it for India, the UK, Europe and most of the world.
- **US Letter:** 8.5 × 11 in. Use it only for US and Canada applications.
- **Margins:** 15–25 mm (0.6–1 in) on all sides. Never go below 10 mm, because printers clip the edges.
- **Orientation:** portrait only.
- **Columns:** single column is safest for ATS. If you use two columns, keep the main content in the wide column.
- **Alignment:** left-aligned text. Avoid justified text, which creates uneven gaps.
- **Whitespace:** leave 10–14 pt between sections and 3–6 pt between entries.
- **Length:**
  - 1 page for freshers and under 10 years of experience.
  - 2 pages for 10+ years or senior roles.
  - Academic CVs can be longer.
  - Never leave page 2 with only 2–3 lines.

## 2. Font and text size

| Element | Size |
| --- | --- |
| Body text | 10–12 pt (11 pt is ideal) |
| Name | 18–26 pt |
| Section headings | 12–14 pt |
| Job title / company line | 11–12 pt (bold) |
| Contact line | 10–11 pt |
| Absolute minimum | 10 pt |

- **Typefaces:** use 1 family, or 2 at most (one for headings, one for body).
  - Safe sans-serif: Arial, Calibri, Helvetica, Verdana, Tahoma.
  - Safe serif: Times New Roman, Georgia, Cambria, Garamond.
- **Line spacing:** 1.0–1.15 in Word, or CSS `line-height` of 1.3–1.5.
- **Avoid:** decorative or script fonts, and anything non-standard that isn't embedded in the PDF.

## 3. Text formatting

- **Bold:** only for your name, section headings, job titles and company names.
- **Italics:** sparingly, for dates or locations.
- **Underline:** only for hyperlinks.
- **ALL CAPS:** only for section headings, never for sentences.
- **Colour:**
  - Body text in black or dark grey.
  - One accent colour at most, with a contrast ratio of at least 4.5:1 against white.
  - It must still read correctly in black and white.
- **Bullets:** simple round or dash bullets, 3–6 per role, each 1–2 lines (under about 25 words).
- **Symbols:** no emojis, icons, star ratings, skill bars or progress charts. ATS cannot read them, and they carry no real information.

## 4. Structure and section order

1. Name, headline and contact details.
2. Summary (2–3 lines).
3. Experience in reverse-chronological order.
4. Projects (important for developers and freshers).
5. Education. Place it before Experience if you are a fresher.
6. Skills, Certifications, Awards, Languages.

- **Headings:** use standard labels such as "Experience", "Education", "Skills" and "Projects". Avoid creative names like "My Journey".
- **Time span:** cover the last 10–15 years. Older roles can be a single line.
- **Skills section:** group by category, such as Languages, Frameworks, Tools and Cloud.

## 5. Contact details

- Full name, city and country (a full street address is not needed), phone with country code (+91…), professional email, and LinkedIn, GitHub or portfolio links.
- **Email:** use a professional address, such as name@domain.
- **Links:** show them as readable text, and make them clickable in the PDF.
- **Photo, date of birth, marital status, religion and nationality:**
  - Omit them for the US, UK, Canada and Australia, where they can cause bias or legal issues.
  - Some countries (Germany, parts of Asia and the Middle East) expect a photo or personal details.
  - Follow the local norm for the country you're applying to.

## 6. Content writing rules

- **Bullets:** start with a strong action verb (Built, Led, Reduced, Designed).
- **Numbers:** quantify results with real numbers only, such as "reduced load time by 40%". Never invent metrics.
- **Tense:** past tense for past roles, present tense for your current role.
- **Pronouns:** no "I", "me" or "my".
- **Dates:** one consistent format, such as "Jan 2023 – Present" or "01/2023 – Present".
- **Acronyms:** spell out first use, e.g. "Continuous Integration (CI)".
- **Tailoring:** adjust keywords to each job description, but only with skills you genuinely have.
- **Proofreading:** no typos or spelling mistakes, and consistent punctuation (use full stops either on all bullets or on none).
- **Avoid:** clichés ("hard-working", "team player") and long paragraphs.

## 7. ATS (Applicant Tracking System) rules

- Use a text-based PDF (you can select and copy the text) or DOCX, never a scanned image.
- Put contact details in the body, not in a header or footer, because many systems skip those.
- Avoid tables, text boxes, graphics, charts and columns.
- Use standard section names and a simple chronological layout.
- Include exact keywords from the job description where they are true.
- Don't embed text inside images (logos or skill graphics).

## 8. File rules

- **Format:** PDF unless the employer asks for DOCX.
- **File name:** `Firstname-Lastname-Resume.pdf` (not "resume final v3.pdf").
- **Size:** under 1–2 MB.
- **Fonts:** embedded in the PDF.
- **Final check:** open the finished PDF and confirm the text selects and the links work.

## 9. Final quality checklist

- ☐ Fits A4 with consistent margins.
- ☐ Body text is at least 10 pt.
- ☐ No page-break issues, such as a heading stranded at the bottom of a page.
- ☐ Same date format and bullet style throughout.
- ☐ No unexplained gaps in your timeline.
- ☐ Reads well in black and white.
- ☐ Someone else has proofread it.

## 10. How the current CareerCraft templates compare

The templates set sizes in pixels, and 13 px is about 9.75 pt, so some are slightly under the 10 pt body-text minimum.

| Template | Body size | Verdict |
| --- | --- | --- |
| Minimal | 13 px ≈ 9.75 pt | Slightly small |
| Modern | 13 px ≈ 9.75 pt | Slightly small |
| Executive | 13.5 px ≈ 10.1 pt | OK |
| Technical | 12 px = 9 pt | Too small |
| Classic | 13.5 px ≈ 10.1 pt | OK |

Everything else (A4 page size, margins, single column, standard headings, selectable text, no icons) already follows the rules above. Suggested fix: raise the base sizes to 14–14.7 px (10.5–11 pt) in `lib/resume/templates.ts` and re-export the project.
