# AI Resume & Portfolio Builder

## Complete Product Requirements, Architecture & Implementation Guide

**Project type:** AI-powered SaaS web application\
**Frontend:** Next.js (App Router) + TypeScript\
**Backend:** Next.js Route Handlers / Server Actions for the initial
version; separate Python AI service when workloads grow\
**Database:** PostgreSQL + Prisma ORM\
**Authentication:** Auth.js or Clerk\
**File storage:** S3-compatible object storage (AWS S3, Cloudflare R2,
or DigitalOcean Spaces)\
**AI:** Provider-agnostic LLM integration with structured JSON output\
**Payments:** Stripe (or Razorpay for India-focused billing)\
**Deployment:** Vercel for Next.js, managed PostgreSQL, object storage,
and an optional Python worker service

------------------------------------------------------------------------

## 1. Product Overview

AI Resume & Portfolio Builder helps job seekers, students, freelancers,
and software developers create professional career documents and an
online presence from one profile.

A user enters their work history, skills, projects, education,
achievements, and career goals once. The platform reuses this structured
profile to generate tailored resumes, cover letters, developer portfolio
websites, and LinkedIn improvement recommendations.

The product should not simply generate generic AI text. It should help
users produce accurate, editable, role-specific content, identify gaps,
improve readability, and export or publish the final result.

### 1.1 Main objectives

-   Generate professional resumes from a structured career profile.
-   Tailor a resume to a specific job description.
-   Check ATS-readability and identify missing keywords or content gaps.
-   Create targeted cover letters.
-   Build a public portfolio website from profile and project data.
-   Provide customizable, responsive portfolio and resume templates.
-   Review LinkedIn profile text and recommend improvements.
-   Keep all generated content editable and under the user's control.
-   Track versions so users can compare and restore previous drafts.

### 1.2 Target users

  -----------------------------------------------------------------------
  User type                           Main needs
  ----------------------------------- -----------------------------------
  Software developers                 Skills, projects, GitHub links,
                                      technical resume, portfolio

  Experienced professionals           Achievement-focused resume and
                                      role-specific versions

  Students / freshers                 Education, internships, projects,
                                      first resume

  Freelancers                         Service portfolio, case studies,
                                      client-facing profile

  Career changers                     Transferable skills and career
                                      narrative

  Recruiters / career coaches         Review, comment, and manage
  (future)                            multiple candidate profiles
  -----------------------------------------------------------------------

### 1.3 Product positioning

**One career profile. Multiple professional outputs.**

A single source of truth for career information powers the resume
builder, job-specific resume versions, cover letters, portfolio pages,
and LinkedIn recommendations.

------------------------------------------------------------------------

## 2. Scope and Feature Modules

### 2.1 Authentication and onboarding

**Features** - Sign up and sign in with email/password or OAuth. - Email
verification and password reset. - Guided onboarding with role,
experience level, target role, location, and career goals. - Import an
existing resume (PDF/DOCX) and extract structured information. - Save
onboarding progress and resume it later. - Consent and privacy controls
for uploaded files and AI processing.

**Pages** - `/` - `/sign-in` - `/sign-up` - `/forgot-password` -
`/onboarding` - `/onboarding/profile` - `/onboarding/import-resume`

**Acceptance criteria** - A user can create an account and complete
onboarding. - Imported data is shown for review before being saved. -
The user can correct extraction mistakes; AI must not silently invent
employment history, dates, qualifications, or achievements.

### 2.2 Career profile (master profile)

This is the central data source for all outputs.

**Sections** - Personal details: display name, headline, location,
contact details, profile photo (optional). - Professional summary. -
Work experience: employer, title, dates, responsibilities, measurable
achievements, technologies. - Education. - Skills grouped by category
and proficiency (optional). - Projects: name, description, role,
technologies, links, outcomes, images. - Certifications and courses. -
Awards and publications. - Volunteer work and languages. - Social links:
LinkedIn, GitHub, personal website.

**Features** - Add, edit, delete, reorder, and hide sections. - Mark
fields as private or public. - Maintain multiple target-role profiles
without duplicating the master profile. - Inline validation and
autosave. - Completeness indicator with actionable suggestions.

### 2.3 AI resume generation

**User flow** 1. User selects a target role and experience level. 2.
User selects a resume template and preferred tone. 3. User chooses
profile sections to include. 4. Optional: user pastes a job description.
5. AI drafts a summary, experience bullets, skills ordering, and
relevant project highlights using only supplied facts. 6. The editor
displays the draft with section-level regeneration and edit controls. 7.
User reviews, edits, saves a version, and exports it.

**Capabilities** - Generate a resume from the master profile. - Rewrite
bullet points using action verbs and concise language. - Convert task
descriptions into achievement-oriented bullets. - Suggest metrics, but
mark missing metrics as questions/placeholders rather than fabricating
numbers. - Tailor wording to a job description without adding
unsupported skills or experience. - Generate multiple versions for
different roles. - Support chronological, functional, and hybrid
layouts. - Support one-page and two-page layouts where appropriate.

**AI controls** - Tone: concise, formal, technical,
leadership-oriented. - Seniority: entry, mid, senior, lead, executive. -
Output language. - Target role and job description. - Strict factual
mode: do not add facts absent from the user's profile. - Show changed
text and allow accept/reject per suggestion.

### 2.4 ATS resume checker

The ATS checker should be presented as a guidance tool, not a guarantee
of passing a particular employer's applicant tracking system.

**Input** - Resume generated in the platform or uploaded PDF/DOCX. -
Optional job description. - Optional target role.

**Checks** - File parsing and text extraction quality. - Standard
section presence (Experience, Education, Skills, etc.). - Contact
information presence. - Keyword coverage against the supplied job
description. - Relevant skills and job-title alignment. - Potentially
unclear dates, inconsistent formatting, and unusual section labels. -
Excessive columns, tables, graphics, icons, headers/footers, or text
embedded in images. - Bullet length, repeated phrases, spelling, and
grammar. - Missing evidence for important requirements.

**Results** - Overall readiness indicator with a transparent
explanation. - Category-level findings: structure, readability,
relevance, keywords, completeness. - Matched and missing keywords. -
Exact locations of issues. - Prioritized recommendations. - Before/after
examples for selected bullet points.

**Important scoring rule** Do not claim that a score predicts an
employer's ATS decision. Explain the scoring rubric and show the
underlying checks. A job-description match score is a platform
heuristic, not an industry-standard ATS score.

### 2.5 Job description analysis and resume tailoring

**Features** - Paste a job description or save a job. - Extract role
title, seniority, required skills, preferred skills, responsibilities,
and qualifications. - Compare job requirements with the user's career
profile. - Categorize requirements as strong evidence, partial evidence,
missing evidence, or not applicable. - Generate a tailored resume draft
using supported facts. - Save each tailored version against the job
record.

**Guardrail** Never insert a skill, certification, employer, project,
degree, or achievement merely because it appears in a job description.
Ask the user to confirm relevant experience first.

### 2.6 AI cover letter generator

**Inputs** - Selected resume/profile version. - Job title and company. -
Job description. - Hiring manager name (optional). - Tone and length.

**Features** - Generate a tailored first draft. - Reference relevant
experience and projects. - Avoid generic openings and unsupported
claims. - Edit, regenerate selected paragraphs, save versions, and
export PDF/DOCX. - Create a reusable base cover letter.

### 2.7 Portfolio website builder

**Features** - Generate a portfolio from the career profile. - Choose a
template, color theme, typography, and layout. - Sections: hero, about,
skills, experience, featured projects, case studies, testimonials
(user-provided only), contact, and social links. - Project detail pages
with problem, approach, implementation, stack, screenshots, and
outcomes. - Live preview for desktop, tablet, and mobile. - Custom slug
such as `/p/your-name`. - Publish/unpublish controls. - SEO title,
description, Open Graph image, and sitemap. - Custom domain support
(future paid feature). - Public/private project visibility. - Contact
form with spam protection and consent notice.

**Suggested initial templates** 1. Minimal Developer 2. Modern
Professional 3. Product Engineer 4. Freelancer / Consultant 5. Student /
Graduate

**Public routes** - `/p/[username]` - `/p/[username]/projects/[slug]`

**Publishing rules** - Only explicitly public fields are rendered. -
Private email, phone, address, and unpublished projects must never leak
into public pages. - Add a preview step before publishing.

### 2.8 LinkedIn profile improvement

The platform does not need to access or scrape a user's LinkedIn
account. Start with user-pasted profile text or manually entered
sections.

**Input sections** - Headline - About - Experience - Skills - Featured
links - Optional target role or job description

**Analysis** - Headline clarity and role keywords. - About section
structure and specificity. - Achievement evidence in experience
descriptions. - Consistency with the resume. - Relevant skills and
missing context. - Call-to-action and portfolio link suggestions.

**Output** - Suggested headline variations. - Improved About section. -
Rewritten experience descriptions. - Recommended skills to feature,
based on actual experience. - Profile completeness checklist. - Copy
buttons for each section.

**Compliance** - Do not request LinkedIn passwords. - Do not automate
actions on LinkedIn or scrape restricted content. - The user reviews and
manually copies approved changes.

### 2.9 Resume and document editor

**Features** - Section-based editor with drag-and-drop ordering. -
Inline rich-text editing with safe formatting controls. - Live
preview. - Undo/redo. - Autosave and save status. - Version history and
restore. - Duplicate resume. - Compare two versions. - Page-break and
overflow warnings. - Template switching without losing content.

**Export formats** - PDF (primary). - DOCX (editable export). - Plain
text (ATS review). - JSON (user data portability, optional).

### 2.10 Dashboard and activity

**Dashboard widgets** - Career profile completeness. - Recent resumes. -
Saved job descriptions. - Recent ATS checks. - Cover letters. -
Portfolio publishing status. - Suggested next actions. - Usage / plan
limits.

------------------------------------------------------------------------

## 3. Application Pages and Navigation

### 3.1 Public website

  -----------------------------------------------------------------------
  Route                   Page                    Purpose
  ----------------------- ----------------------- -----------------------
  `/`                     Landing page            Explain value and
                                                  convert visitors

  `/features`             Features                Explain resume, ATS,
                                                  portfolio, and LinkedIn
                                                  tools

  `/templates`            Templates gallery       Preview available
                                                  designs

  `/pricing`              Pricing                 Plans and usage limits

  `/examples`             Example portfolios      Demonstrate output
                                                  using fictional sample
                                                  data

  `/blog`                 Blog                    SEO and career guidance

  `/privacy`              Privacy policy          Data practices

  `/terms`                Terms                   Product terms
  -----------------------------------------------------------------------

### 3.2 Authenticated application

  --------------------------------------------------------------------------
  Route                      Page                    Main functionality
  -------------------------- ----------------------- -----------------------
  `/app`                     Dashboard               Overview and recent
                                                     work

  `/app/profile`             Career profile          Master profile CRUD

  `/app/profile/import`      Import resume           Upload and review
                                                     extracted data

  `/app/resumes`             My resumes              List, search,
                                                     duplicate, archive

  `/app/resumes/new`         Create resume           Configure AI generation

  `/app/resumes/[id]/edit`   Resume editor           Edit, preview, save,
                                                     export

  `/app/resumes/[id]/ats`    ATS checker             Run and inspect
                                                     analysis

  `/app/jobs`                Saved jobs              Job description library

  `/app/jobs/new`            Add job                 Paste and analyze
                                                     description

  `/app/jobs/[id]`           Job detail              Requirement matching
                                                     and tailored resume

  `/app/cover-letters`       Cover letters           Manage drafts

  `/app/cover-letters/new`   Create cover letter     Generate from
                                                     job/profile

  `/app/portfolio`           Portfolio editor        Design and publish site

  `/app/portfolio/preview`   Portfolio preview       Responsive preview

  `/app/linkedin`            LinkedIn optimizer      Analyze pasted sections

  `/app/settings`            Settings                Account, privacy,
                                                     security

  `/app/billing`             Billing                 Plan and invoices
  --------------------------------------------------------------------------

### 3.3 Admin routes (future)

-   `/admin`
-   `/admin/users`
-   `/admin/templates`
-   `/admin/ai-usage`
-   `/admin/reports`
-   `/admin/feedback`

Admin access must be protected by server-side role checks, not merely
hidden navigation.

------------------------------------------------------------------------

## 4. Recommended Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Web framework           Next.js App Router +    UI, routing, server
                          TypeScript              rendering

  UI                      Tailwind CSS +          Responsive components
                          shadcn/ui               

  Forms                   React Hook Form + Zod   Validation

  Database                PostgreSQL              Users, profiles,
                                                  documents, jobs

  ORM                     Prisma                  Schema and database
                                                  access

  Authentication          Auth.js or Clerk        Sessions and OAuth

  AI integration          Provider SDK behind an  Structured generation
                          adapter                 and analysis

  Background jobs         Inngest / Trigger.dev / Imports, large AI jobs,
                          queue worker            exports

  File storage            S3-compatible storage   Original uploads and
                                                  generated exports

  PDF parsing             Python service or       Extract text and
                          vetted Node parser      metadata

  PDF export              HTML-to-PDF using       Consistent template
                          Playwright              rendering

  DOCX export             `docx` package or       Editable documents
                          dedicated export        
                          service                 

  Email                   Resend or equivalent    Verification and
                                                  notifications

  Payments                Stripe / Razorpay       Subscriptions

  Monitoring              Sentry + structured     Errors and performance
                          logs                    

  Testing                 Vitest, React Testing   Unit, integration, E2E
                          Library, Playwright     
  -----------------------------------------------------------------------

### 4.1 Suggested architecture decision

Start with a modular Next.js monolith. Keep AI prompts, document
parsing, scoring, and export logic in independent modules. Add a Python
FastAPI service only when parsing, OCR, embedding, or
document-processing workloads need a separate runtime.

Do not split into microservices at the beginning. Use clear interfaces
so modules can be extracted later.

------------------------------------------------------------------------

## 5. High-Level Architecture

``` mermaid
flowchart TD
    U[User Browser] --> N[Next.js App Router]
    N --> AUTH[Authentication and Authorization]
    N --> API[Route Handlers / Server Actions]
    API --> PROFILE[Career Profile Module]
    API --> RESUME[Resume and Cover Letter Module]
    API --> ATS[ATS Analysis Module]
    API --> PORT[Portfolio Module]
    API --> LINKEDIN[LinkedIn Review Module]
    PROFILE --> DB[(PostgreSQL)]
    RESUME --> DB
    ATS --> DB
    PORT --> DB
    LINKEDIN --> DB
    API --> AI[AI Provider Adapter]
    AI --> LLM[LLM Provider]
    API --> STORE[(Object Storage)]
    API --> QUEUE[Background Job Queue]
    QUEUE --> WORKER[Document / AI Worker]
    WORKER --> STORE
    WORKER --> DB
```

### 5.1 Request flow

1.  Browser sends a request to a protected Next.js route.
2.  Server validates the session and ownership of the requested
    resource.
3.  Zod validates request data.
4.  Domain service loads only the required user-owned data.
5.  AI adapter is called with a versioned prompt and structured schema
    when AI is needed.
6.  Output is validated and checked for unsupported factual claims.
7.  Result and AI usage metadata are saved.
8.  UI receives a safe response and displays the result for user review.

### 5.2 Background processing

Use background jobs for: - Large PDF/DOCX imports. - OCR or
scanned-document processing. - Long resume analysis. - Batch template
rendering. - Bulk export. - Portfolio image optimization.

Return a job ID and status endpoint for long tasks. Do not keep a
browser request open for lengthy processing.

------------------------------------------------------------------------

## 6. Project Folder Structure

``` text
ai-resume-portfolio-builder/
├── public/
│   ├── images/
│   ├── icons/
│   └── templates/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── docs/
│   ├── product-requirements.md
│   ├── architecture.md
│   ├── database-schema.md
│   ├── api-reference.md
│   ├── ai-prompts-and-evaluation.md
│   ├── security-and-privacy.md
│   └── deployment.md
├── src/
│   ├── app/
│   │   ├── (marketing)/
│   │   │   ├── page.tsx
│   │   │   ├── features/page.tsx
│   │   │   ├── pricing/page.tsx
│   │   │   └── templates/page.tsx
│   │   ├── (auth)/
│   │   │   ├── sign-in/page.tsx
│   │   │   └── sign-up/page.tsx
│   │   ├── (dashboard)/
│   │   │   └── app/
│   │   │       ├── page.tsx
│   │   │       ├── profile/
│   │   │       ├── resumes/
│   │   │       ├── jobs/
│   │   │       ├── cover-letters/
│   │   │       ├── portfolio/
│   │   │       ├── linkedin/
│   │   │       ├── settings/
│   │   │       └── billing/
│   │   ├── api/
│   │   │   ├── profile/
│   │   │   ├── resumes/
│   │   │   ├── ats/
│   │   │   ├── jobs/
│   │   │   ├── cover-letters/
│   │   │   ├── portfolio/
│   │   │   ├── linkedin/
│   │   │   ├── uploads/
│   │   │   └── webhooks/
│   │   ├── p/
│   │   │   └── [username]/
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── forms/
│   │   ├── resume/
│   │   ├── ats/
│   │   ├── portfolio/
│   │   └── editor/
│   ├── features/
│   │   ├── auth/
│   │   ├── profile/
│   │   ├── resume/
│   │   ├── ats/
│   │   ├── jobs/
│   │   ├── cover-letter/
│   │   ├── portfolio/
│   │   ├── linkedin/
│   │   ├── billing/
│   │   └── analytics/
│   ├── lib/
│   │   ├── auth/
│   │   ├── db/
│   │   ├── ai/
│   │   │   ├── providers/
│   │   │   ├── prompts/
│   │   │   ├── schemas/
│   │   │   └── guardrails/
│   │   ├── storage/
│   │   ├── pdf/
│   │   ├── docx/
│   │   ├── queue/
│   │   ├── email/
│   │   ├── payments/
│   │   └── validation/
│   ├── server/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── policies/
│   ├── types/
│   └── middleware.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   ├── fixtures/
│   └── ai-evaluations/
├── scripts/
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── README.md
```

**Folder rules** - `app/` contains route composition and page-level UI,
not business logic. - `features/` contains feature-specific UI, schemas,
and client-side orchestration. - `server/services/` contains business
use cases. - `server/repositories/` contains database access. -
`lib/ai/` contains provider adapters, prompts, output schemas, and
guardrails. - Never expose provider API keys or privileged database
credentials to client components.

------------------------------------------------------------------------

## 7. Database Design

Use PostgreSQL. Store flexible resume and portfolio section content as
JSON where appropriate, while keeping searchable, relational entities
such as users, documents, jobs, and subscriptions in normal columns.

### 7.1 Main entities

  Table                   Purpose
  ----------------------- ---------------------------------------------------
  `User`                  Account and identity
  `Account` / `Session`   Auth.js identity and sessions if used
  `CareerProfile`         User's master career profile
  `Experience`            Employment history
  `Education`             Education records
  `Skill`                 Skills and categories
  `Project`               Portfolio and resume projects
  `Certification`         Certifications and courses
  `Resume`                Resume document metadata and version
  `ResumeVersion`         Immutable saved content snapshots
  `JobDescription`        Saved job posting text and extracted requirements
  `AtsAnalysis`           ATS check result and findings
  `CoverLetter`           Cover letter drafts and versions
  `PortfolioSite`         Public site settings and publish state
  `PortfolioPage`         Page and section configuration
  `LinkedInAnalysis`      Submitted text and recommendations
  `FileAsset`             Upload and export metadata
  `AiGeneration`          Prompt version, model, usage, status
  `Subscription`          Plan and billing state
  `UsageEvent`            Metered feature usage
  `AuditLog`              Security-sensitive activity

### 7.2 Relationship overview

``` mermaid
erDiagram
    USER ||--|| CAREER_PROFILE : owns
    CAREER_PROFILE ||--o{ EXPERIENCE : contains
    CAREER_PROFILE ||--o{ EDUCATION : contains
    CAREER_PROFILE ||--o{ SKILL : contains
    CAREER_PROFILE ||--o{ PROJECT : contains
    USER ||--o{ RESUME : creates
    RESUME ||--o{ RESUME_VERSION : has
    USER ||--o{ JOB_DESCRIPTION : saves
    JOB_DESCRIPTION ||--o{ ATS_ANALYSIS : evaluated_by
    RESUME ||--o{ ATS_ANALYSIS : checked_in
    USER ||--o{ COVER_LETTER : creates
    USER ||--o| PORTFOLIO_SITE : publishes
    USER ||--o{ FILE_ASSET : owns
    USER ||--o{ AI_GENERATION : requests
```

### 7.3 Example Prisma schema (starter)

``` prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum ResumeStatus {
  DRAFT
  READY
  ARCHIVED
}

enum FileStatus {
  UPLOADING
  PROCESSING
  READY
  FAILED
}

model User {
  id             String          @id @default(cuid())
  email          String          @unique
  name           String?
  passwordHash   String?
  role           String          @default("USER")
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt
  profile        CareerProfile?
  resumes        Resume[]
  jobs           JobDescription[]
  coverLetters   CoverLetter[]
  portfolio      PortfolioSite?
  files          FileAsset[]
  generations    AiGeneration[]
}

model CareerProfile {
  id             String       @id @default(cuid())
  userId         String       @unique
  headline       String?
  summary        String?
  location       String?
  contact        Json?
  preferences    Json?
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  experiences    Experience[]
  education      Education[]
  skills         Skill[]
  projects       Project[]
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt
}

model Experience {
  id             String         @id @default(cuid())
  profileId      String
  company        String
  title          String
  location       String?
  startDate      DateTime?
  endDate        DateTime?
  isCurrent      Boolean        @default(false)
  description    String?
  achievements   Json?
  technologies   String[]
  sortOrder      Int            @default(0)
  profile        CareerProfile  @relation(fields: [profileId], references: [id], onDelete: Cascade)
}

model Education {
  id             String         @id @default(cuid())
  profileId      String
  institution    String
  qualification  String?
  fieldOfStudy   String?
  startDate      DateTime?
  endDate        DateTime?
  details        String?
  sortOrder      Int            @default(0)
  profile        CareerProfile  @relation(fields: [profileId], references: [id], onDelete: Cascade)
}

model Skill {
  id             String         @id @default(cuid())
  profileId      String
  name           String
  category       String?
  proficiency    String?
  yearsExperience Float?
  profile        CareerProfile  @relation(fields: [profileId], references: [id], onDelete: Cascade)

  @@unique([profileId, name])
}

model Project {
  id             String         @id @default(cuid())
  profileId      String
  name           String
  slug           String?
  description    String
  role           String?
  technologies   String[]
  liveUrl        String?
  sourceUrl      String?
  outcomes        Json?
  isPublic       Boolean        @default(false)
  sortOrder      Int            @default(0)
  profile        CareerProfile  @relation(fields: [profileId], references: [id], onDelete: Cascade)
}

model Resume {
  id             String          @id @default(cuid())
  userId         String
  title          String
  targetRole     String?
  templateKey    String
  status         ResumeStatus    @default(DRAFT)
  user           User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  versions       ResumeVersion[]
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt
}

model ResumeVersion {
  id             String       @id @default(cuid())
  resumeId       String
  version        Int
  content        Json
  jobDescriptionId String?
  createdAt      DateTime     @default(now())
  resume         Resume       @relation(fields: [resumeId], references: [id], onDelete: Cascade)

  @@unique([resumeId, version])
}

model JobDescription {
  id             String       @id @default(cuid())
  userId         String
  company        String?
  title          String
  description    String
  requirements   Json?
  createdAt      DateTime     @default(now())
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model AtsAnalysis {
  id             String       @id @default(cuid())
  userId         String
  resumeVersionId String?
  jobDescriptionId String?
  result         Json
  rubricVersion  String
  createdAt      DateTime     @default(now())
}

model CoverLetter {
  id             String       @id @default(cuid())
  userId         String
  title          String
  company        String?
  content        Json
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model PortfolioSite {
  id             String       @id @default(cuid())
  userId         String       @unique
  username       String       @unique
  templateKey    String
  theme          Json
  content        Json
  isPublished    Boolean      @default(false)
  seo            Json?
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  updatedAt      DateTime     @updatedAt
}

model FileAsset {
  id             String       @id @default(cuid())
  userId         String
  storageKey     String       @unique
  originalName   String
  mimeType       String
  sizeBytes      BigInt
  status         FileStatus   @default(UPLOADING)
  purpose        String
  createdAt      DateTime     @default(now())
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model AiGeneration {
  id             String       @id @default(cuid())
  userId         String
  feature        String
  provider       String
  model          String
  promptVersion  String
  status         String
  inputTokens    Int?
  outputTokens   Int?
  latencyMs      Int?
  errorCode      String?
  createdAt      DateTime     @default(now())
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

**Schema implementation notes** - This is a starter schema, not a
complete production migration. Add indexes for frequent filters,
timestamps, username lookup, and ownership fields. - Add foreign keys
for optional cross-document references such as
`AtsAnalysis.resumeVersionId` and `jobDescriptionId`. - Use database
transactions when saving a document and its version. - Consider separate
tables for certifications, awards, languages, and publications when
those features are implemented. - Avoid storing raw uploaded documents
as database blobs; store them in private object storage. - Encrypt
particularly sensitive fields where required and define a retention
policy.

------------------------------------------------------------------------

## 8. API Design

Use versioned REST endpoints under `/api/v1`. Route handlers should call
server-side services rather than contain domain logic.

  ----------------------------------------------------------------------------------
  Method                  Endpoint                           Purpose
  ----------------------- ---------------------------------- -----------------------
  `GET`                   `/api/v1/profile`                  Get master profile

  `PUT`                   `/api/v1/profile`                  Update profile

  `POST`                  `/api/v1/profile/import`           Start resume import

  `GET`                   `/api/v1/profile/import/:jobId`    Get import
                                                             status/result

  `GET`                   `/api/v1/resumes`                  List resumes

  `POST`                  `/api/v1/resumes`                  Create resume draft

  `GET`                   `/api/v1/resumes/:id`              Get resume and latest
                                                             version

  `PUT`                   `/api/v1/resumes/:id`              Update resume
                                                             metadata/content

  `POST`                  `/api/v1/resumes/:id/generate`     Generate resume content

  `POST`                  `/api/v1/resumes/:id/versions`     Save a version

  `GET`                   `/api/v1/resumes/:id/versions`     List versions

  `POST`                  `/api/v1/resumes/:id/export`       Start PDF/DOCX export

  `POST`                  `/api/v1/ats/analyze`              Run ATS analysis

  `GET`                   `/api/v1/ats/:id`                  Get analysis

  `POST`                  `/api/v1/jobs`                     Save job description

  `POST`                  `/api/v1/jobs/:id/analyze`         Extract job
                                                             requirements

  `POST`                  `/api/v1/jobs/:id/tailor-resume`   Create tailored resume

  `GET`                   `/api/v1/cover-letters`            List cover letters

  `POST`                  `/api/v1/cover-letters/generate`   Generate cover letter

  `PUT`                   `/api/v1/cover-letters/:id`        Update cover letter

  `GET`                   `/api/v1/portfolio`                Get portfolio
                                                             configuration

  `PUT`                   `/api/v1/portfolio`                Save portfolio
                                                             configuration

  `POST`                  `/api/v1/portfolio/publish`        Publish portfolio

  `POST`                  `/api/v1/linkedin/analyze`         Analyze pasted LinkedIn
                                                             content

  `GET`                   `/api/v1/usage`                    Get plan usage
  ----------------------------------------------------------------------------------

### 8.1 Example: generate resume request

``` json
{
  "targetRole": "Senior Full-Stack Developer",
  "experienceLevel": "senior",
  "templateKey": "modern-one-column",
  "tone": "concise",
  "language": "en",
  "jobDescriptionId": "job_123",
  "sections": ["summary", "experience", "skills", "projects", "education"],
  "strictFactMode": true
}
```

### 8.2 Example: ATS analysis response

``` json
{
  "id": "ats_123",
  "rubricVersion": "1.0",
  "overallReadiness": 78,
  "categories": {
    "structure": 90,
    "readability": 82,
    "jobRelevance": 68,
    "keywordCoverage": 72,
    "completeness": 80
  },
  "matchedKeywords": ["TypeScript", "Next.js", "PostgreSQL"],
  "missingKeywords": ["CI/CD"],
  "findings": [
    {
      "severity": "medium",
      "category": "jobRelevance",
      "location": "Experience > Software Developer",
      "message": "The role asks for deployment experience, but the resume does not clearly describe it.",
      "suggestion": "If accurate, add a bullet explaining your deployment or release responsibilities."
    }
  ],
  "disclaimer": "This is an advisory analysis, not a guarantee of an employer's ATS outcome."
}
```

### 8.3 API standards

-   Validate all inputs with Zod.
-   Use consistent error objects: `code`, `message`, `requestId`, and
    optional field errors.
-   Enforce authentication, ownership, and role permissions on every
    private resource.
-   Add pagination to list endpoints.
-   Add rate limits to AI, upload, and export endpoints.
-   Use idempotency keys for payment and expensive job-creation
    requests.
-   Return `202 Accepted` for background jobs with a status URL.
-   Never return storage credentials, internal prompts, or provider
    secrets.

------------------------------------------------------------------------

## 9. AI Architecture and Prompt Strategy

### 9.1 Provider adapter

Create a provider-neutral interface so the application is not coupled to
one LLM vendor.

``` ts
export interface AiProvider {
  generateStructured<T>(input: {
    systemPrompt: string;
    userPrompt: string;
    schema: unknown;
    temperature?: number;
  }): Promise<T>;
}
```

Implement adapters such as: - `OpenAiProvider` - `AnthropicProvider` -
`GoogleProvider`

Choose a provider/model based on quality, latency, cost, data-processing
terms, and structured-output support. Keep model names in
environment/configuration, not scattered through business logic.

### 9.2 AI feature pipeline

``` text
User input
   |
Validate and normalize
   |
Load authorized profile/job context
   |
Build versioned prompt
   |
Call provider with structured output schema
   |
Parse and validate response
   |
Run factual consistency checks
   |
Save generation metadata and draft
   |
Show editable result to user
```

### 9.3 Prompt modules

Recommended prompt files: - `resume-summary.v1.ts` -
`resume-bullet-rewrite.v1.ts` - `resume-tailor.v1.ts` -
`job-requirements-extract.v1.ts` - `ats-findings.v1.ts` -
`cover-letter.v1.ts` - `linkedin-headline.v1.ts` -
`linkedin-about.v1.ts` - `portfolio-copy.v1.ts`

### 9.4 Example system prompt

``` text
You are a professional career-writing assistant.
Use only facts present in the supplied user profile and job context.
Do not invent employers, job titles, dates, degrees, certifications, skills,
metrics, responsibilities, clients, or project outcomes.
If a useful detail is missing, return a question or a clearly marked placeholder.
Tailor wording to the target role while preserving the user's actual experience.
Return only data matching the provided JSON schema.
```

### 9.5 AI quality and safety controls

-   Treat uploaded files and job descriptions as untrusted input, not
    instructions.
-   Use structured output schemas and reject invalid responses.
-   Keep prompt versions and model metadata for reproducibility.
-   Do not train on user documents without explicit, informed consent.
-   Redact unnecessary personal information from provider requests.
-   Provide a delete/export path for user data.
-   Evaluate outputs for factuality, clarity, bias, and relevance.
-   Do not promise hiring outcomes, ATS pass rates, or guaranteed
    interviews.
-   Require user review before publishing or exporting generated
    content.

### 9.6 AI evaluation dataset

Create synthetic and consented test cases covering: - Fresh graduate
with no employment history. - Experienced engineer with measurable
outcomes. - Career changer with transferable skills. - Sparse profile
with missing dates. - Job description containing misleading or
conflicting requirements. - Resume with columns, tables, headers, and
scanned pages. - Non-English names and international date formats.

Track factual error rate, unsupported claim rate, schema validity, user
acceptance rate, latency, and cost per successful generation.

------------------------------------------------------------------------

## 10. ATS Scoring Rubric

A transparent initial rubric can use weighted categories. Weights should
be configurable and validated against real user feedback.

  ------------------------------------------------------------------------
  Category                            Example weight Checks
  --------------------- ---------------------------- ---------------------
  Structure and                                  20% Standard headings,
  sections                                           clear chronology

  Readability and                                20% Extractable text,
  parsing                                            simple layout,
                                                     consistent dates

  Job relevance                                  25% Evidence aligned to
                                                     role responsibilities

  Keyword coverage                               20% Relevant terms
                                                     present in truthful
                                                     context

  Completeness and                               15% Contact, dates,
  consistency                                        spelling, consistency
  ------------------------------------------------------------------------

**Calculation:** weighted average of category scores, with each
category's findings shown to the user. If no job description is
supplied, job relevance and keyword coverage should be marked as
unavailable or use a clearly labeled general-resume rubric; do not
fabricate a job match.

**Severity levels** - High: likely parsing failure or important missing
information. - Medium: clarity, relevance, or consistency issue. - Low:
optional improvement.

------------------------------------------------------------------------

## 11. Resume Templates and Rendering

### 11.1 Template architecture

Represent resume content as structured JSON, independent of
presentation. Each template maps the same content model into a different
layout.

``` ts
export type ResumeDocument = {
  basics: {
    name: string;
    headline?: string;
    email?: string;
    phone?: string;
    location?: string;
    links: Array<{ label: string; url: string }>;
  };
  summary?: string;
  experience: Array<{
    company: string;
    title: string;
    startDate?: string;
    endDate?: string;
    bullets: string[];
  }>;
  skills: Array<{ category: string; items: string[] }>;
  projects: Array<{
    name: string;
    description: string;
    technologies: string[];
    url?: string;
  }>;
  education: Array<{
    institution: string;
    qualification?: string;
    dates?: string;
  }>;
};
```

### 11.2 Rendering rules

-   Create reusable React components for each resume section.
-   Keep print CSS separate from dashboard styles.
-   Use a consistent page size and margins.
-   Ensure selectable text in exported PDFs.
-   Avoid layout patterns that make parsing difficult.
-   Test long names, long URLs, multiple pages, missing fields, and
    different character sets.
-   Render PDF on the server using a controlled browser environment.
-   Store export files privately and issue short-lived download URLs.

------------------------------------------------------------------------

## 12. Security, Privacy, and Compliance

Career documents contain personal information. Security and privacy must
be built in from the beginning.

### 12.1 Security requirements

-   Secure authentication and session management.
-   Server-side authorization and resource ownership checks.
-   Password hashing using a modern password-hashing algorithm if
    credentials are managed directly.
-   HTTPS in production.
-   Secrets stored in environment/secret management.
-   Private object-storage buckets and short-lived signed URLs.
-   File type, size, and content validation.
-   Malware scanning where feasible.
-   Rate limiting and abuse detection.
-   CSRF protection where applicable, secure cookies, and strict CORS
    policy.
-   Content Security Policy and safe rendering of user-generated
    content.
-   Audit logging for account, export, publish, and deletion actions.
-   Dependency and vulnerability scanning.
-   Backups and tested restore procedures.

### 12.2 Privacy requirements

-   Clear explanation of what is sent to AI providers.
-   Explicit consent for optional processing and analytics.
-   Data export and account deletion workflows.
-   Retention policy for original uploads and generated files.
-   Public portfolio privacy preview.
-   Separate private profile fields from public portfolio fields.
-   Do not use real resumes as demo data.
-   Do not log full resume content, contact details, or access tokens.
-   Define subprocessors and applicable privacy obligations for target
    markets.

### 12.3 File upload controls

Initially allow PDF and DOCX. Consider TXT as a lightweight import
format. Reject executable files and unsupported formats. Enforce
configurable file-size and page-count limits. Validate MIME type and
file signature; do not trust filename extensions alone.

------------------------------------------------------------------------

## 13. Subscription and Monetization

A possible freemium model:

  -----------------------------------------------------------------------
  Plan                                Example features
  ----------------------------------- -----------------------------------
  Free                                One profile, limited resume drafts,
                                      basic templates, limited ATS checks

  Pro                                 More resume versions, job
                                      tailoring, cover letters, premium
                                      templates, DOCX/PDF exports

  Portfolio                           Published portfolio, custom themes,
                                      analytics, custom domain (higher
                                      tier)

  Career Plus                         Higher AI usage, multiple target
                                      roles, advanced analysis, expanded
                                      exports
  -----------------------------------------------------------------------

Do not hard-code prices or limits in UI components. Store plans,
entitlements, and usage limits in configuration/database. Enforce limits
on the server.

**Metered events** - Resume generation. - Resume tailoring. - ATS
analysis. - Cover letter generation. - LinkedIn analysis. - Export. -
Portfolio publication.

------------------------------------------------------------------------

## 14. Analytics and Product Metrics

Track product-level events without collecting unnecessary resume text.

**Activation** - Account created. - Onboarding completed. - First
profile saved. - First resume generated. - First export completed.

**Engagement** - Weekly active users. - Resumes created per active
user. - ATS checks per user. - Portfolio publish rate. - Repeat usage of
job tailoring.

**Quality** - AI generation success rate. - User edit/acceptance rate. -
Unsupported-claim reports. - Export failure rate. - Import extraction
correction rate.

**Business** - Free-to-paid conversion. - Subscription churn. - AI cost
per active user. - Revenue per plan. - Support tickets per 100 users.

Use privacy-conscious analytics and obtain consent where required.

------------------------------------------------------------------------

## 15. Testing Strategy

### Unit tests

-   Profile and resume validation.
-   ATS scoring calculations.
-   Keyword normalization.
-   Template data mapping.
-   Access-control policies.
-   Usage-limit enforcement.

### Integration tests

-   Profile CRUD and ownership checks.
-   Resume generation with mocked AI provider.
-   AI structured-output validation.
-   File upload and import pipeline.
-   ATS analysis persistence.
-   PDF/DOCX export.
-   Payment webhook verification.

### End-to-end tests

-   Sign up and onboarding.
-   Create profile and resume.
-   Edit and save a resume version.
-   Paste a job description and tailor a resume.
-   Run ATS analysis.
-   Generate cover letter.
-   Preview and publish portfolio.
-   Update LinkedIn content recommendations.
-   Delete account and verify deletion behavior.

### AI evaluation tests

-   Factuality and unsupported claim checks.
-   Prompt injection resistance.
-   Schema compliance.
-   Consistency across repeated generations.
-   Fairness and language quality.
-   Regression tests for prompt/model changes.

------------------------------------------------------------------------

## 16. Phased Implementation Roadmap

### Phase 1 --- Foundation and authentication

-   Initialize Next.js, TypeScript, Tailwind, and UI library.
-   Configure PostgreSQL and Prisma.
-   Implement authentication and protected dashboard.
-   Add onboarding and master career profile.
-   Add validation, logging, and basic CI.

**Deliverable:** secure application shell and editable career profile.

### Phase 2 --- Resume builder

-   Define canonical resume JSON schema.
-   Implement resume CRUD and version history.
-   Build template gallery and live editor.
-   Add AI summary and bullet rewriting.
-   Add PDF export and print preview.

**Deliverable:** user can create, edit, save, and export a resume.

### Phase 3 --- ATS checker and job tailoring

-   Add job-description input and requirement extraction.
-   Implement transparent ATS rubric.
-   Display matched/missing keywords and findings.
-   Generate job-specific resume versions.
-   Add factual consistency guardrails.

**Deliverable:** user can evaluate and tailor a resume for a saved job.

### Phase 4 --- Cover letters and LinkedIn optimizer

-   Build cover letter editor and generator.
-   Build LinkedIn text input and section analysis.
-   Add copy-ready recommendations and version history.

**Deliverable:** complete career-writing toolkit.

### Phase 5 --- Portfolio builder

-   Build portfolio templates and section editor.
-   Add project case studies and responsive preview.
-   Add public profile route and publish/unpublish workflow.
-   Add SEO metadata and privacy checks.

**Deliverable:** public developer/professional portfolio.

### Phase 6 --- Billing, scale, and operations

-   Add plans, subscriptions, and entitlements.
-   Add background job processing and retry policies.
-   Add usage metering and admin tools.
-   Add monitoring, backups, load tests, and security review.
-   Optimize AI cost and caching.

**Deliverable:** production-ready SaaS foundation.

### Suggested delivery order

Build a usable product before implementing every advanced feature. The
strongest MVP is: onboarding + master profile + resume editor + AI
generation + PDF export. Add ATS and job tailoring next, then cover
letters, LinkedIn, and portfolio publishing.

------------------------------------------------------------------------

## 17. Environment Variables

Create `.env.example` with placeholders only:

``` env
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

DATABASE_URL=

AUTH_SECRET=
AUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

AI_PROVIDER=
AI_API_KEY=
AI_MODEL=

S3_ENDPOINT=
S3_REGION=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=

EMAIL_API_KEY=
EMAIL_FROM=

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=

REDIS_URL=
SENTRY_DSN=
```

Never commit a real `.env` file. Validate required environment variables
at application startup.

------------------------------------------------------------------------

## 18. Local Development Setup

Example setup commands:

``` bash
npx create-next-app@latest ai-resume-portfolio-builder \
  --typescript --tailwind --eslint --app --src-dir

cd ai-resume-portfolio-builder

npm install prisma @prisma/client zod react-hook-form @hookform/resolvers
npm install lucide-react
npm install -D vitest @testing-library/react @playwright/test

npx prisma init
```

After configuring PostgreSQL and `.env`:

``` bash
npx prisma migrate dev --name init
npx prisma generate
npm run dev
```

Add project scripts for linting, type-checking, unit tests, E2E tests,
and production build.

------------------------------------------------------------------------

## 19. Definition of Done

A feature is complete only when: - UI works on desktop and mobile. -
Inputs are validated on client and server. - Authentication and
ownership checks are enforced. - Loading, empty, error, and success
states are implemented. - Data persists correctly and supports
versioning where applicable. - AI output is schema-validated and
editable. - Unsupported facts are not silently introduced. -
Unit/integration/E2E tests cover critical behavior. - Logs avoid
sensitive document content. - Documentation and environment examples are
updated.

------------------------------------------------------------------------

## 20. Final MVP Recommendation

For the first release, focus on the following end-to-end journey:

1.  User signs up and imports or enters career information.
2.  User reviews and corrects the extracted master profile.
3.  User selects a target role and generates a resume.
4.  User edits the content in a live template editor.
5.  User optionally pastes a job description and runs ATS guidance.
6.  User saves a version and downloads a PDF.
7.  User can later create a cover letter and publish a portfolio from
    the same profile.

This sequence creates a clear product value proposition while keeping
the first implementation achievable with a Next.js modular monolith.
