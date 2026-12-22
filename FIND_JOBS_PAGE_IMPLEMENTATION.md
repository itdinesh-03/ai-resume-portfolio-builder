# Find Jobs Page — Implementation Specification

## 1. Goal

Add a new **Find Jobs** page to the existing AI Resume & Portfolio Builder / job website. Do not rebuild or replace the existing application.

The page lets a candidate search for jobs by:
- Location: e.g. Ahmedabad, Gujarat
- Job role/title: e.g. Full-Stack Developer, Node.js Developer
- Technologies: Node.js, React, Python, Angular, Next.js, etc.
- Experience: e.g. 5+ years
- Optional filters: employment type, remote/on-site/hybrid, date posted, salary range

The system discovers matching vacancies from public company career pages and supported job feeds/APIs, normalizes them, removes duplicates, and displays them in the existing website.

**Important:** Search results should be presented as opportunities found on the original company career page. Do not imply that every company website can be crawled or that results are guaranteed to be complete or real-time.

## 2. Existing application integration

The existing project has been described as a Next.js App Router application with PostgreSQL and Prisma, authentication, candidate career profiles, resume generation, ATS checking, and job-description matching. Reuse those modules and conventions.

Before coding:
1. Inspect the current repository structure, routing, authentication, UI components, API conventions, Prisma schema, and job-related modules.
2. Identify existing job, company, user-profile, saved-job, and application models. Extend them where practical instead of creating duplicate tables.
3. Reuse the existing design system, navigation, session handling, notifications, and error handling.
4. Add a new route such as `/jobs` (or the route convention already used by the project).
5. Keep the feature behind the existing authentication rules if job search is currently authenticated.

Suggested modules (adapt names to the actual repository):

```text
app/
  (dashboard)/
    jobs/
      page.tsx
      loading.tsx
      error.tsx
components/
  jobs/
    JobSearchForm.tsx
    JobFilterSidebar.tsx
    JobResultsHeader.tsx
    JobCard.tsx
    JobDetailsDrawer.tsx
    SaveJobButton.tsx
    SearchEmptyState.tsx
    SearchStatus.tsx
lib/
  jobs/
    job-search.ts
    job-matching.ts
    job-normalizer.ts
    job-deduplication.ts
  career-sources/
    source-registry.ts
    adapters/
      greenhouse.ts
      lever.ts
      ashby.ts
      generic-careers.ts
  validation/
    job-search.ts
app/api/jobs/
  search/route.ts
  saved/route.ts
  [jobId]/route.ts
  sources/route.ts
workers/
  career-source-sync.ts
prisma/
  schema.prisma
```

Do not create every suggested file blindly. Follow the current repository structure and use existing equivalents.

## 3. User experience and page layout

### 3.1 Navigation

Add **Find Jobs** to the existing dashboard navigation. Keep existing Dashboard, My Resume, ATS Checker, Saved Jobs, Applications, and Profile navigation items intact.

### 3.2 Search area

At the top of the page show:
- Page heading: `Find Jobs that match your skills`
- Supporting text: `Discover opportunities from company career pages.`
- Location input with autocomplete; default may use the candidate's saved preferred location if one exists.
- Job role input with suggestions and support for multiple role titles.
- Technology multi-select chips.
- Experience selector.
- Employment type selector.
- Remote-work toggle.
- Search Jobs button.

Example search:
- Location: Ahmedabad, Gujarat
- Role: Full-Stack Developer
- Technologies: Node.js, React, Python
- Experience: 5+ years
- Employment: Full-time
- Work mode: Any (or Remote only)

Allow users to edit and clear filters. Do not hard-code Ahmedabad or the example technologies as the only supported values.

### 3.3 Results summary and filters

After search, show:
- Total matching jobs
- Number of companies represented
- Last refreshed / data freshness indicator
- Sort: newest, relevance, company name
- Filters: date posted, work mode, experience, technology, employment type, salary (only when salary data exists)

Use pagination or cursor-based “Load more”. Do not load thousands of records into the browser at once.

### 3.4 Job card

Each result card should show:
- Job title
- Company name and logo (only if a valid logo is available)
- Location / remote status
- Experience range (if supplied)
- Salary range (if supplied; otherwise omit)
- Posted date (if supplied by the source)
- Technology / skill tags
- Source label, e.g. `Company careers page`
- Data checked/updated date
- Save/unsave action
- `View job` action linking to the original vacancy URL

Never fabricate salary, experience, posted date, company logo, or job description. Show `Not specified` only where it helps; otherwise omit optional fields.

### 3.5 Job details

Clicking a card may open a side drawer or details page with:
- Full normalized description, where permitted
- Responsibilities and requirements, if available
- Skills detected by the system, clearly marked as extracted
- Original source URL and company careers page
- First seen / last checked timestamps
- Apply button that opens the original application page in a new tab

The external application page remains the source of truth. Do not submit applications automatically.

### 3.6 Page states

Implement:
- Initial state with search guidance
- Loading state / skeleton cards
- Results state
- No-results state with suggestions to broaden role, location, or technology filters
- Partial-source failure state (show successful results and explain some sources could not be checked)
- Error state with retry
- Stale-data state with last-checked timestamp
- Empty saved-jobs state

## 4. Career-page discovery strategy

A company career page is not one universal format. Use a source-adapter approach rather than one scraper for every website.

### Preferred source order

1. **Official public job-board APIs / feeds** exposed by the company's applicant tracking system (ATS).
2. Public structured career feeds supported by providers such as Greenhouse, Lever, and Ashby, where the employer's board identifier and public endpoint are available.
3. Company career pages with publicly accessible job listings and structured data (for example, `JobPosting` JSON-LD).
4. A carefully limited generic HTML parser only for approved, accessible pages where the structure is stable.

For every source, store:
- Company name and official domain
- Careers page URL
- Source type / ATS provider
- Public board identifier or feed configuration, if applicable
- Enabled/disabled status
- Last successful sync and last error
- Crawl frequency and source-specific rate limit

### Source onboarding

Create an admin-only workflow to add a company source:
1. Enter company name and official domain.
2. Enter its public careers URL.
3. Detect supported ATS provider where possible.
4. Validate that the public job listing endpoint/page is accessible.
5. Preview a small number of parsed vacancies.
6. Admin confirms mapping and enables the source.
7. Schedule syncs with conservative rate limits.

Do not assume every company can be discovered automatically. Start with a curated list of companies and expand it over time.

### Responsible collection rules

- Respect the website's terms, robots directives, rate limits, and applicable law.
- Prefer documented public APIs and feeds over HTML scraping.
- Do not bypass login walls, CAPTCHA, paywalls, anti-bot protections, or access controls.
- Do not use private endpoints or impersonate users.
- Use a descriptive user agent and conservative request frequency.
- Cache results; avoid repeatedly requesting the same page.
- Store the original job URL and source attribution.
- Provide a source removal / disable mechanism.
- If a source disallows automated collection, do not crawl it; use a permitted feed or omit it.

## 5. Data processing pipeline

```text
Admin-approved company sources
          |
          v
Scheduled sync worker / manual refresh
          |
          v
Source adapter (ATS API, feed, JSON-LD, approved HTML)
          |
          v
Raw source record + source metadata
          |
          v
Normalization and validation
          |
          v
Duplicate detection / job upsert
          |
          v
PostgreSQL job index
          |
          v
Candidate filters + relevance matching
          |
          v
Find Jobs page results
          |
          v
Original company application URL
```

### 5.1 Normalize job records

Map source-specific fields into a common structure:
- external ID
- title
- company
- description
- location text and normalized city/region/country where possible
- workplace type
- employment type
- salary minimum / maximum / currency / period
- experience minimum / maximum, if explicitly provided
- skills / technologies
- posted date
- original job URL
- source URL and source type
- first seen, last seen, last checked
- active/expired status

Keep source payload or a safe subset for debugging, with retention limits. Sanitize HTML before rendering.

### 5.2 Duplicate detection

Use a layered strategy:
1. Exact key: `(source_id, external_job_id)`.
2. Canonical URL match after removing tracking parameters.
3. Fallback fingerprint: normalized company + normalized title + normalized location.
4. Optional similarity check for likely duplicates across different sources.

Do not merge two jobs solely because their titles are similar. Preserve source references when multiple sources point to the same vacancy. Record why a duplicate was merged.

### 5.3 Expired jobs

When a job disappears from a source:
- Mark it as `possibly_expired` after a missed sync; do not immediately delete it.
- Mark it `expired` after a configurable confirmation period or source-specific signal.
- Hide expired jobs from default results.
- Keep saved-job history and show an expired label to the candidate.

## 6. Matching and filtering

Use deterministic filters first; use AI only to improve ranking or extract skills.

### Hard filters
- Location: match normalized city/region, with an optional radius if coordinates are available.
- Role: title keyword / synonym match.
- Technologies: match extracted skill tags.
- Experience: compare candidate requested range with explicit job range where present.
- Employment type and work mode.
- Active status.

### Relevance score (example)

```text
score =
  0.35 * role_title_match +
  0.30 * technology_match +
  0.20 * location_match +
  0.10 * experience_match +
  0.05 * freshness_score
```

Normalize each component to 0–1 and tune weights using real search feedback. If a field is missing from the source, do not treat it as a confirmed match. Show a clear match explanation such as `Matches 4 of your 5 selected skills`.

AI may:
- Extract skills from job descriptions.
- Map synonyms (e.g. `Node` to `Node.js`) with confidence.
- Summarize descriptions.
- Rank semantically similar roles.

AI must not invent missing job fields. Store extracted skills with provenance and confidence. Keep a non-AI keyword fallback.

## 7. Suggested database design

Adapt this to existing Prisma models; avoid duplicate user/company/job tables.

### Company
- `id`
- `name`
- `domain` (unique where appropriate)
- `logoUrl` (nullable)
- `createdAt`, `updatedAt`

### CareerSource
- `id`
- `companyId`
- `careersUrl`
- `provider` (GREENHOUSE, LEVER, ASHBY, JSON_LD, APPROVED_HTML, OTHER)
- `boardIdentifier` (nullable)
- `configuration` (JSON, validated and access-controlled)
- `isEnabled`
- `lastSyncedAt`
- `lastSuccessfulSyncAt`
- `lastError` (sanitized)
- `createdAt`, `updatedAt`

### Job
- `id`
- `companyId`
- `careerSourceId`
- `externalJobId` (nullable)
- `title`
- `description` (nullable)
- `locationText` (nullable)
- `city`, `region`, `country` (nullable)
- `workplaceType` (nullable)
- `employmentType` (nullable)
- `salaryMin`, `salaryMax` (nullable)
- `salaryCurrency`, `salaryPeriod` (nullable)
- `experienceMinYears`, `experienceMaxYears` (nullable)
- `skills` (JSON or normalized relation)
- `postedAt` (nullable)
- `originalUrl`
- `canonicalUrl`
- `fingerprint`
- `status` (ACTIVE, POSSIBLY_EXPIRED, EXPIRED)
- `firstSeenAt`, `lastSeenAt`, `lastCheckedAt`
- `createdAt`, `updatedAt`

Recommended unique/index rules:
- Unique `(careerSourceId, externalJobId)` when external ID is non-null.
- Index `status`, `city`, `region`, `postedAt`, `companyId`.
- Index normalized title / canonical URL / fingerprint as appropriate.
- Use PostgreSQL full-text search for basic text search; add vector search only if semantic matching is needed and justified.

### SavedJob
- `id`
- `userId`
- `jobId`
- `savedAt`
- Unique `(userId, jobId)`

### JobSearch (optional)
- `id`
- `userId`
- `filters` (JSON)
- `createdAt`
- `lastRunAt`

### SourceSyncRun
- `id`
- `careerSourceId`
- `startedAt`, `completedAt`
- `status`
- `jobsFetched`, `jobsCreated`, `jobsUpdated`, `duplicatesFound`
- `errorSummary`

## 8. API design

Follow existing API conventions and validation library.

### `GET /api/jobs/search`

Query parameters:
- `location`
- `role` (repeatable or comma-separated)
- `technologies` (repeatable)
- `experienceMin`
- `experienceMax`
- `employmentType`
- `workplaceType`
- `postedWithin`
- `sort`
- `cursor`
- `limit`

Response example:

```json
{
  "items": [
    {
      "id": "job_123",
      "title": "Senior Full-Stack Developer",
      "company": { "name": "Example Technologies" },
      "location": "Ahmedabad, Gujarat",
      "workplaceType": "HYBRID",
      "employmentType": "FULL_TIME",
      "skills": ["Node.js", "React", "Python"],
      "salary": null,
      "postedAt": null,
      "sourceLabel": "Company careers page",
      "originalUrl": "https://company.example/careers/job-123",
      "lastCheckedAt": "2026-12-22T06:00:00.000Z",
      "match": {
        "score": 0.87,
        "matchedSkills": ["Node.js", "React", "Python"]
      }
    }
  ],
  "nextCursor": null,
  "total": 1,
  "sourcesChecked": 24,
  "sourcesWithErrors": 2,
  "lastUpdatedAt": "2026-12-22T06:00:00.000Z"
}
```

The values above are illustrative only; never return fabricated production records.

### Other endpoints

- `GET /api/jobs/:jobId` — job details.
- `POST /api/jobs/:jobId/save` — save a job.
- `DELETE /api/jobs/:jobId/save` — remove a saved job.
- `GET /api/jobs/saved` — current user's saved jobs.
- `POST /api/jobs/search-history` — optionally store a search.
- `GET /api/admin/career-sources` — list sources (admin only).
- `POST /api/admin/career-sources` — create/validate a source (admin only).
- `PATCH /api/admin/career-sources/:id` — enable/disable or update source (admin only).
- `POST /api/admin/career-sources/:id/sync` — enqueue a sync (admin only).

Validate and sanitize all inputs. Apply authentication, authorization, pagination, rate limiting, and safe error responses.

## 9. Background jobs and scheduling

Do not fetch dozens or hundreds of company websites synchronously when a candidate clicks Search.

Recommended flow:
- A background worker syncs enabled career sources on a schedule.
- Search API queries the local normalized database and returns quickly.
- An admin can request a manual source refresh.
- Candidate search may optionally enqueue a refresh for stale sources, but must not wait for all crawls to finish.
- Use a queue already present in the project. If none exists, select a queue compatible with the current deployment (for example Redis-backed BullMQ) and configure retries, backoff, concurrency, and dead-letter/error handling.
- Apply per-domain concurrency limits.
- Record sync metrics and failures.

Suggested initial schedule: sync frequently for high-priority sources and less frequently for low-priority sources; choose intervals based on source rules and observed change frequency rather than assuming all sites can be checked every few minutes.

## 10. Security, privacy, and reliability

- Keep source credentials (if any) out of client code and logs. Prefer public endpoints requiring no credentials.
- Validate source URLs and block private/internal IP ranges to prevent SSRF.
- Restrict redirects and revalidate destination hosts.
- Set request timeouts, response-size limits, content-type checks, and HTML sanitization.
- Protect admin source-management endpoints with role-based authorization.
- Rate-limit search and manual refresh endpoints.
- Avoid storing unnecessary personal data in search logs.
- Do not expose raw provider payloads or internal errors to users.
- Monitor source failures, parsing changes, queue depth, sync duration, and stale data.
- Provide a way to disable a broken or disallowed source immediately.

## 11. Implementation phases

### Phase 1 — Repository audit and UI shell
- Inspect current project and identify reusable components/models.
- Add Find Jobs route and navigation item.
- Build responsive search form, filters, job cards, and loading/empty/error states.
- Use seeded development fixtures only in local development; label them as sample data.

### Phase 2 — Database and search API
- Extend Prisma schema and run migrations.
- Implement normalized job search endpoint.
- Implement filters, sort, pagination, and saved jobs.
- Connect UI to real database records.

### Phase 3 — Career source adapters
- Build adapter interface.
- Implement one or two permitted ATS providers first.
- Add admin source onboarding and preview.
- Add normalization, validation, and duplicate detection.
- Test adapters with recorded fixtures and live public test boards where permitted.

### Phase 4 — Background sync
- Add queue worker, schedules, retry/backoff, per-domain limits, and sync logs.
- Add expiration detection and freshness indicators.
- Ensure candidate search never depends on synchronous crawling.

### Phase 5 — Matching and AI enhancements
- Add skill extraction and synonym mapping.
- Add explainable relevance scoring.
- Integrate candidate profile skills and preferred location only with user consent / existing profile settings.
- Evaluate false matches and tune ranking.

### Phase 6 — QA and release
- Responsive desktop/tablet/mobile testing.
- Authentication and admin permission tests.
- Search/filter/pagination/save-job tests.
- Adapter parsing and duplicate tests.
- Source outage / partial failure tests.
- Security tests for SSRF, HTML sanitization, rate limits, and unsafe URLs.
- Add logs, monitoring, and deployment configuration.
- Release behind a feature flag if the current product uses feature flags.

## 12. Acceptance criteria

The feature is ready when:
1. Find Jobs appears in the existing navigation and uses the existing authentication/layout.
2. A candidate can search by location, role, technologies, experience, employment type, and work mode.
3. Results are read from the normalized database, not collected synchronously during page rendering.
4. Every result has a working original vacancy URL and source attribution.
5. Missing salary, experience, or posted-date fields are not fabricated.
6. Duplicate source records do not create duplicate visible cards.
7. Users can save and unsave jobs and view their saved list.
8. Filters, sorting, and pagination work together.
9. Partial source failures do not hide successful results.
10. Expired jobs are handled and freshness is visible.
11. Admins can validate, enable, disable, and sync career sources.
12. Tests cover API validation, matching, deduplication, source adapters, and authorization.

## 13. Example candidate search

A candidate enters:

```text
Location: Ahmedabad, Gujarat
Role: Full-Stack Developer
Technologies: Node.js, React, Python
Experience: 5+ years
Employment type: Full-time
Work mode: Any
```

Expected behavior:
1. The UI sends the filters to `GET /api/jobs/search`.
2. The API searches active normalized jobs in PostgreSQL.
3. It applies location, role, skills, experience, and employment filters.
4. It ranks results by relevance and freshness.
5. It returns paginated results and source freshness metadata.
6. The page displays matching cards and links each card to the company's original vacancy/application page.
7. If no results match, the UI suggests broadening the search (for example, include nearby locations or remove one technology filter).

## 14. Developer handoff prompt

Use this prompt with your coding agent after opening the existing repository:

> Inspect the complete existing job website repository before making changes. Implement the new Find Jobs page described in `FIND_JOBS_PAGE_IMPLEMENTATION.md`. Preserve the current architecture, styling, authentication, database conventions, and existing functionality. Reuse existing job, company, user, saved-job, and profile models where possible. Do not rebuild the application or introduce duplicate models unnecessarily.
>
> First report the current architecture and the exact files you plan to modify. Then implement the page, API, database migration, source-adapter interface, at least one permitted public ATS integration, background sync workflow, deduplication, filters, pagination, saved jobs, and tests. Do not perform broad synchronous scraping during a user search. Respect source terms, robots directives, rate limits, and access controls. Never bypass CAPTCHA, login, or anti-bot protection. Use real source data only; do not fabricate job listings, salary, dates, or company details. Add clear source attribution and original application links. Run lint, type checks, migrations, and tests, and provide a summary of changed files, setup steps, environment variables, and any source integrations that still require configuration.

## 15. Important product limitation

A search for “all jobs on all company websites” cannot be guaranteed: career sites use different systems, some have no public feed, and some restrict automated access. A realistic launch is a curated and expanding set of permitted company sources, with clear source coverage and last-checked timestamps. This produces a more trustworthy feature than claiming universal coverage.
