# ATS (Applicant Tracking System) Resume Checker: Rules & Implementation Guide

A complete rule set for checking whether a resume is ATS-friendly, with exactly **what to check**, **which words/patterns to look for**, and **how to score** it. Use it as the spec for your own ATS checker module.

---

## 1. How an ATS Works (Quick Context)

1. **Parse**: the ATS extracts raw text from PDF/DOCX.
2. **Segment**: it detects sections (Experience, Education, Skills...).
3. **Extract entities**: name, email, phone, companies, titles, dates, skills.
4. **Match**: it compares the resume against the Job Description (JD) keywords.
5. **Rank**: recruiters see a score or a ranked list.

> If step 1 or 2 fails (bad format), everything after it fails. So **format rules matter as much as keywords**.

---

## 2. Scoring Model (Suggested Weights)

| Category | Weight | Max Score |
|---|---|---|
| Parsability / File Format | 15% | 15 |
| Contact Information | 10% | 10 |
| Section Structure & Headings | 15% | 15 |
| Keyword Match with JD | 25% | 25 |
| Experience & Dates Quality | 10% | 10 |
| Bullet Quality (action verbs + metrics) | 10% | 10 |
| Skills Section | 5% | 5 |
| Length & Readability | 5% | 5 |
| Spelling / Grammar / Consistency | 5% | 5 |
| **Total** | **100%** | **100** |

**Grade bands:** 90-100 Excellent, 75-89 Good, 60-74 Needs Work, below 60 Poor.

---

## 3. Rules by Category

### 3.1 File Format & Parsability (15 pts)

| # | Rule | Check | Severity |
|---|---|---|---|
| F1 | Accepted file type | `.pdf` (text-based) or `.docx`. Avoid `.pages`, `.odt`, images (`.jpg`, `.png`) | Critical |
| F2 | PDF is text-based, not scanned | Extracted text length > ~200 chars; if near 0, it is an image PDF | Critical |
| F3 | No tables for layout | Detect `<w:tbl>` in DOCX, or table-like column alignment in PDF text | High |
| F4 | No multi-column layout | Text extraction order jumps around, or columns detected | High |
| F5 | No text boxes / shapes with text | DOCX: `<w:txbxContent>`, `<mc:AlternateContent>` | High |
| F6 | No images containing text (logos, skill bars, charts) | Count embedded images; flag skill rating graphics | Medium |
| F7 | No header/footer holding key info | Name/contact must NOT live only in header/footer (many ATS skip them) | High |
| F8 | Standard fonts | Arial, Calibri, Times New Roman, Helvetica, Garamond, Georgia, Cambria, Verdana | Low |
| F9 | Font size | Body 10-12 pt, headings 14-16 pt | Low |
| F10 | File size | Under 2 MB (ideally under 1 MB) | Low |
| F11 | File name | `FirstName_LastName_Role.pdf`; no spaces or special characters like `#`, `&`, `%` | Low |
| F12 | No password protection | File must open without a password | Critical |
| F13 | No special icons/emojis | Detect non-standard Unicode (emoji, Font Awesome glyphs) | Medium |

### 3.2 Contact Information (10 pts)

| # | Rule | What to check |
|---|---|---|
| C1 | Full name at top of page | First non-empty line is a name (2-4 words, alphabetic) |
| C2 | Email present and valid | Regex below |
| C3 | Phone present and valid | Regex below |
| C4 | Location (City, State/Country) | Full street address not needed |
| C5 | LinkedIn URL | `linkedin.com/in/...` |
| C6 | Portfolio / GitHub (for tech roles) | `github.com/...`, personal site |
| C7 | Professional email | Avoid `cooldude99@...`, `sexy...`, etc. |
| C8 | Contact info in body, not header | See F7 |

**Regex patterns**

```regex
# Email
[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}

# Phone (international-friendly)
(\+?\d{1,3}[\s-]?)?(\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,6}

# LinkedIn
(https?:\/\/)?(www\.)?linkedin\.com\/in\/[A-Za-z0-9\-_%]+\/?

# GitHub
(https?:\/\/)?(www\.)?github\.com\/[A-Za-z0-9\-_]+\/?

# URL (generic)
https?:\/\/[^\s]+
```

### 3.3 Section Headings & Structure (15 pts)

ATS maps headings to known fields. **Use standard names**: creative names ("My Journey", "Where I've Been") break section detection.

| Section | Accepted Headings (case-insensitive) | Required? |
|---|---|---|
| Summary | `Summary`, `Professional Summary`, `Profile`, `Objective`, `Career Objective` | Recommended |
| Experience | `Experience`, `Work Experience`, `Professional Experience`, `Employment History`, `Work History` | **Required** |
| Education | `Education`, `Academic Background`, `Qualifications`, `Academic Qualifications` | **Required** |
| Skills | `Skills`, `Technical Skills`, `Core Competencies`, `Key Skills`, `Skills & Tools` | **Required** |
| Projects | `Projects`, `Personal Projects`, `Academic Projects` | Recommended (tech/fresher) |
| Certifications | `Certifications`, `Licenses`, `Certificates` | Optional |
| Awards | `Awards`, `Achievements`, `Honors` | Optional |
| Publications | `Publications`, `Research` | Optional |
| Languages | `Languages` | Optional |

**Rules**

- S1: Required sections present: Experience, Education, Skills (fresher: Projects replaces Experience).
- S2: Headings on their own line, in **ALL CAPS or Title Case**, with no decorative characters (`*** SKILLS ***`).
- S3: Section order: Contact, Summary, Skills, Experience, Projects, Education, Certifications (Education goes first for freshers).
- S4: No duplicate sections.
- S5: No empty sections.

**Detection code idea**

```python
HEADINGS = {
    "experience": ["experience", "work experience", "professional experience", "employment history", "work history"],
    "education":  ["education", "academic background", "qualifications"],
    "skills":     ["skills", "technical skills", "core competencies", "key skills"],
    "summary":    ["summary", "professional summary", "profile", "objective"],
    "projects":   ["projects", "personal projects", "academic projects"],
}
```

### 3.4 Keyword Match with Job Description (25 pts)

This is the **highest-weighted** category.

**Steps**

1. Tokenize and normalize the JD (lowercase, strip punctuation).
2. Extract keywords:
   - Hard skills: languages, frameworks, tools, cloud, databases.
   - Soft skills: leadership, communication, collaboration.
   - Job titles, certifications, domain terms.
   - Remove stop words (`the`, `and`, `of`, `with`...).
3. Count frequency in the JD; frequent terms get higher weight.
4. Check presence in the resume (**exact + stemmed + synonym** match).
5. `keyword_score = matched_weighted / total_weighted * 25`

**What to check**

| # | Rule |
|---|---|
| K1 | Match JD **job title** exactly (or close) somewhere in the resume. |
| K2 | Include both **acronym and full form**: `JavaScript (JS)`, `Amazon Web Services (AWS)`, `CI/CD (Continuous Integration/Continuous Deployment)`. |
| K3 | Keyword appears in **context** (in Experience bullets), not only in the Skills list. |
| K4 | Avoid keyword stuffing: flag a term used more than about 8-10 times, or hidden white text. |
| K5 | Use exact JD wording for critical skills (`React.js` vs `ReactJS`: include both). |
| K6 | Must-have skills in the JD ("required", "must have") are weighted 2x vs "nice to have". |
| K7 | Years of experience are stated where the JD asks (`5+ years of Python`). |

**Synonym map (sample)**

```json
{
  "js": ["javascript", "ecmascript"],
  "ts": ["typescript"],
  "node": ["nodejs", "node.js"],
  "react": ["reactjs", "react.js"],
  "k8s": ["kubernetes"],
  "aws": ["amazon web services"],
  "gcp": ["google cloud platform", "google cloud"],
  "ml": ["machine learning"],
  "ai": ["artificial intelligence"],
  "ci/cd": ["continuous integration", "continuous deployment", "continuous delivery"],
  "db": ["database"],
  "postgres": ["postgresql"],
  "mongo": ["mongodb"],
  "oop": ["object oriented programming", "object-oriented"],
  "rest": ["restful", "rest api", "restful api"]
}
```

### 3.5 Experience & Dates (10 pts)

| # | Rule | What to check |
|---|---|---|
| E1 | Each role has **Job Title, Company, Dates** | 3 fields detected per entry |
| E2 | Consistent date format | One of `MMM YYYY`, `MM/YYYY`, `YYYY` throughout |
| E3 | Date ranges valid | `start <= end`; "Present"/"Current" allowed |
| E4 | No unexplained gaps over 6 months | Compute gaps between roles; flag them |
| E5 | Reverse-chronological order | Latest first |
| E6 | Job titles are standard | `Software Engineer`, not `Code Ninja` / `Rockstar Developer` |
| E7 | Company name spelled in full | Not abbreviations only |
| E8 | Total experience about 10-15 years back | Older roles can be trimmed |

**Date regex**

```regex
# Month YYYY - Month YYYY / Present
((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4})\s*[-–—to]+\s*((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|Present|Current|Now)

# MM/YYYY - MM/YYYY
\d{1,2}\/\d{4}\s*[-–—to]+\s*(\d{1,2}\/\d{4}|Present|Current)

# YYYY - YYYY
\b(19|20)\d{2}\s*[-–—to]+\s*((19|20)\d{2}|Present|Current)\b
```

### 3.6 Bullet Point Quality (10 pts)

| # | Rule | What to check |
|---|---|---|
| B1 | Starts with a **strong action verb** | First word is in the verb list below |
| B2 | Contains **quantified result** | Numbers, `%`, `$`, `₹`, `x`, `k`, `M` |
| B3 | Length 10-25 words | Flag under 6 or over 35 words |
| B4 | 3-6 bullets per role | Flag 1 or fewer, or 10 or more |
| B5 | Past tense for old roles, present for current | Tense check on the first verb |
| B6 | No first-person pronouns | Flag `I`, `my`, `me`, `we` |
| B7 | No filler or weak phrases | See "Weak Phrases" below |
| B8 | Standard bullet char | `•`, `-`, `*`; avoid exotic symbols |

**Strong action verbs (sample)**

```
Achieved, Architected, Automated, Built, Collaborated, Configured, Created, Decreased,
Delivered, Deployed, Designed, Developed, Drove, Enhanced, Engineered, Established,
Executed, Implemented, Improved, Increased, Integrated, Launched, Led, Managed, Migrated,
Mentored, Optimized, Orchestrated, Reduced, Refactored, Resolved, Scaled, Shipped,
Spearheaded, Streamlined, Transformed
```

**Weak phrases to flag**

```
responsible for, worked on, helped with, duties included, tasked with, assisted in,
involved in, participated in, familiar with, hard worker, team player, go-getter,
results-driven, self-motivated, detail-oriented, think outside the box, synergy
```

**Metric regex**

```regex
(\d+(\.\d+)?\s?(%|x|X|k|K|M|B|\+))|([$₹€£]\s?\d[\d,\.]*)|(\b\d{2,}\b)
```

### 3.7 Skills Section (5 pts)

| # | Rule |
|---|---|
| SK1 | Skills section exists with a standard heading. |
| SK2 | Skills are comma-separated or bulleted, with no graphics, rating bars, or star ratings. |
| SK3 | Group by category: `Languages: ... | Frameworks: ... | Databases: ... | Cloud/DevOps: ... | Tools: ...` |
| SK4 | 8-25 skills total (too few = weak, too many = stuffing). |
| SK5 | Skills are relevant to the JD (compute overlap %). |
| SK6 | No outdated or irrelevant skills (`MS Office` for senior dev, `Flash`, `Silverlight`). |
| SK7 | Do not list soft skills as the only skills. |

### 3.8 Length & Readability (5 pts)

| # | Rule | Threshold |
|---|---|---|
| L1 | Page count | Under 3 years: 1 page, 3-10 years: 1-2 pages, over 10 years: max 2 pages (3 only for academic/executive) |
| L2 | Word count | 400-800 words (1 page: 400-600, 2 pages: 600-1000) |
| L3 | Margins | 0.5"-1" all sides |
| L4 | Line spacing | 1.0-1.15 |
| L5 | Summary length | 2-4 lines (30-60 words) |
| L6 | Reading level | Flesch score about 40-60 (professional, not academic) |
| L7 | White space | No dense walls of text; max 5-6 lines per paragraph |

### 3.9 Spelling, Grammar & Consistency (5 pts)

| # | Rule |
|---|---|
| G1 | Zero spelling errors (use a dictionary plus a tech-term allowlist). |
| G2 | Consistent capitalization of tech terms (`JavaScript`, `GitHub`, `PostgreSQL`, `MongoDB`). |
| G3 | Consistent punctuation (bullets all end with a period, or none do). |
| G4 | Consistent date and bullet style across the resume. |
| G5 | No special characters that break parsing: `�`, smart quotes in odd places, `\u200b` (zero-width space). |
| G6 | No hidden text (white font on white background). |

---

## 4. Words / Phrases to Check (Quick Reference)

### Must-have words/sections
`Experience`, `Education`, `Skills`, `Summary`/`Profile`, plus the JD's job title and top 10 JD keywords.

### Red-flag words (avoid)
```
Curriculum Vitae, Resume (as a title), References available upon request,
Objective (outdated; prefer Summary), Rockstar, Ninja, Guru, Wizard,
Hard-working, Team player, Passionate (overused), Responsible for,
Etc., Salary expectation, Date of birth, Marital status, Photo, Religion, Nationality
```

> Personal data like DOB, marital status, photo, and religion should be removed for US/EU roles (discrimination/bias risk).

### Good section-level words
- **Summary**: role + years of experience + 2-3 core skills + one achievement.
- **Experience**: action verb + task + tool + **metric**.
- **Skills**: exact tool and technology names.

---

## 5. Implementation Guide

### 5.1 Pipeline

```
Upload Resume  ->  Extract Text  ->  Normalize  ->  Section Split
      |                                                   |
      v                                                   v
Format Checks   <-----------------------------   Rule Engines
      |                                                   |
      +---------------> Aggregate Score <-----------------+
                              |
                              v
                     JSON Report + Suggestions
```

### 5.2 Suggested Libraries

| Task | Python | Node.js |
|---|---|---|
| PDF text | `pdfplumber`, `PyMuPDF (fitz)`, `pdfminer.six` | `pdf-parse`, `pdfjs-dist` |
| DOCX parse | `python-docx`, `docx2txt` | `mammoth`, `docx` |
| NLP / tokens | `spaCy`, `NLTK` | `natural`, `compromise` |
| Keyword extraction | `scikit-learn` (TF-IDF), `KeyBERT`, `RAKE` | `keyword-extractor`, `tf-idf` |
| Similarity | `sentence-transformers` | `@xenova/transformers` |
| Spellcheck | `pyspellchecker`, `language_tool_python` | `nspell`, `cspell` |
| Date parsing | `dateparser` | `chrono-node` |
| OCR (fallback) | `pytesseract` | `tesseract.js` |

### 5.3 Python Skeleton

```python
import re
from dataclasses import dataclass, field

@dataclass
class Issue:
    rule_id: str
    severity: str        # critical | high | medium | low
    message: str
    suggestion: str = ""

@dataclass
class Report:
    score: float = 0
    breakdown: dict = field(default_factory=dict)
    issues: list = field(default_factory=list)

EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
PHONE = re.compile(r"(\+?\d{1,3}[\s-]?)?(\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,6}")
METRIC = re.compile(r"(\d+(\.\d+)?\s?(%|x|k|K|M|B|\+))|([$₹€£]\s?\d[\d,\.]*)")

ACTION_VERBS = {"achieved","built","designed","developed","implemented","improved",
                "led","optimized","reduced","launched","migrated","automated"}
WEAK = ["responsible for","worked on","helped with","duties included"]

def check_contact(text, report):
    pts = 10
    if not EMAIL.search(text):
        pts -= 4; report.issues.append(Issue("C2","critical","Email not found","Add a professional email"))
    if not PHONE.search(text):
        pts -= 3; report.issues.append(Issue("C3","high","Phone not found","Add a phone number"))
    if "linkedin.com/in/" not in text.lower():
        pts -= 1; report.issues.append(Issue("C5","low","LinkedIn missing","Add LinkedIn URL"))
    report.breakdown["contact"] = max(pts, 0)

def check_bullets(bullets, report):
    if not bullets:
        report.breakdown["bullets"] = 0
        return
    good_verb = sum(1 for b in bullets if b.split()[0].lower().rstrip("ed") in
                    {v.rstrip("ed") for v in ACTION_VERBS})
    with_metric = sum(1 for b in bullets if METRIC.search(b))
    weak = sum(1 for b in bullets if any(w in b.lower() for w in WEAK))
    score = 10 * (0.4 * good_verb/len(bullets) + 0.5 * with_metric/len(bullets)
                  + 0.1 * (1 - weak/len(bullets)))
    report.breakdown["bullets"] = round(score, 1)

def keyword_match(resume_text, jd_keywords):
    r = resume_text.lower()
    hits = [k for k in jd_keywords if k.lower() in r]
    missing = [k for k in jd_keywords if k.lower() not in r]
    return len(hits)/max(len(jd_keywords),1)*25, hits, missing
```

### 5.4 JavaScript / Node Snippet

```js
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const METRIC = /(\d+(\.\d+)?\s?(%|x|k|K|M|B|\+))|([$₹€£]\s?\d[\d,.]*)/;

function keywordScore(resume, jdKeywords) {
  const text = resume.toLowerCase();
  const hits = jdKeywords.filter(k => text.includes(k.toLowerCase()));
  const missing = jdKeywords.filter(k => !text.includes(k.toLowerCase()));
  return { score: (hits.length / jdKeywords.length) * 25, hits, missing };
}
```

### 5.5 Example JSON Output

```json
{
  "ats_score": 78,
  "grade": "Good",
  "breakdown": {
    "format": 13,
    "contact": 9,
    "sections": 14,
    "keywords": 17,
    "experience": 8,
    "bullets": 7,
    "skills": 4,
    "length": 4,
    "spelling": 2
  },
  "keywords": {
    "matched": ["python", "django", "aws", "docker"],
    "missing": ["kubernetes", "terraform", "ci/cd"]
  },
  "issues": [
    {"rule": "F3", "severity": "high", "message": "Table layout detected", "suggestion": "Use a single-column plain layout"},
    {"rule": "B2", "severity": "medium", "message": "6 of 14 bullets have no metrics", "suggestion": "Add numbers: %, time saved, users, revenue"}
  ]
}
```

---

## 6. Manual Quick Checklist (for Users)

- [ ] Single-column layout, no tables, text boxes, or graphics
- [ ] Standard font (Arial/Calibri), 10-12 pt
- [ ] Saved as text-based PDF or DOCX; file name `First_Last_Role.pdf`
- [ ] Name, email, phone, city, LinkedIn at the top (not in the header)
- [ ] Standard headings: Summary, Skills, Experience, Projects, Education
- [ ] Job title, company, and dates on every role, in consistent format
- [ ] Each bullet: action verb + task + tool + measurable result
- [ ] Top JD keywords included naturally (acronym and full form)
- [ ] Skills grouped by category, no rating bars
- [ ] 1-2 pages, no spelling errors, no personal data (DOB, photo, marital status)
- [ ] Copy-paste the PDF into Notepad to verify the text order is correct

> **Best manual test:** open the resume, press `Ctrl+A`, `Ctrl+C`, paste into a plain-text editor. If the text is jumbled, missing, or out of order, an ATS will struggle as well.

---

## 7. Important Notes for Your Implementation

1. **No universal ATS score exists.** Workday, Greenhouse, Lever, Taleo, iCIMS, etc. each parse differently. Your score is a **heuristic estimate**, so label it that way in the UI.
2. Most ATS **do not auto-reject** on a score alone; recruiters search by keywords and filters. Keyword coverage and clean parsing matter most.
3. Always show **actionable suggestions** next to every issue, not just a number.
4. Make weights and rule lists **configurable** (JSON/YAML) so you can tune them without code changes.
5. Keep the synonym map and the tech-skill dictionary **updatable** (for example from the O*NET or ESCO skill taxonomies).
6. Log every rule result so users can see exactly **why** they lost points.
7. Handle edge cases: scanned PDFs (OCR fallback), non-English resumes, and multi-page layouts.
