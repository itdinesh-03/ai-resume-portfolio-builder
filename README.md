This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## CareerCraft

CareerCraft is an AI-oriented resume and portfolio MVP built with Next.js. It includes a public marketing site, career profile editor, resume drafts and version history, ATS keyword guidance, PDF export, portfolio customization, and public portfolio routes.

## Application routes

- `/app` — dashboard
- `/app/profile` — master career profile
- `/app/templates` — resume template gallery
- `/app/templates/new` — new resume editor and PDF export
- `/app/templates/[resumeId]` — edit a saved resume
- `/app/templates/ats` — transparent ATS heuristic
- `/app/resumes` — saved resume library with edit and delete actions
- `/app/jobs` — Find Jobs search and saved jobs
- `/app/adzuna-jobs` — existing Adzuna job matching and application tracker
- `/app/portfolio` — dynamic portfolio preview, section visibility, resume selection, and publishing
- `/p/[username]` — public portfolio

Profile and saved resume drafts remain in browser local storage, namespaced by signed-in account on each browser. Publishing a portfolio stores a snapshot of the selected content in PostgreSQL so the public `/p/[username]` route works for visitors on other devices. You can feature one saved resume at a time; selecting one shows only that resume using its saved template. Choose “No featured resume” to show the customized profile sections instead. If no resume exists, the portfolio page links to resume creation. Contact details are private by default.

Run `npm run auth:migrate` after configuring PostgreSQL to create the authentication, public portfolio, and subscription tables. Changes to the profile or selected resumes appear publicly after confirming **Update portfolio**.

## Job search

The authenticated workspace has two separate job tools:

- `/app/jobs` — Find Jobs searches normalized listings from approved public Greenhouse, Lever, and Ashby boards, supports filters, sorting, pagination, saved jobs, and original-vacancy links.
- `/app/adzuna-jobs` — the existing Adzuna-based profile matching and application tracker. Its API and server implementation are separate from Find Jobs.

Find Jobs does not create sample listings and does not crawl websites during candidate searches. To set it up:

1. Configure `DATABASE_URL`, `AUTH_SECRET`, and `AUTH_URL`, then run `npm run auth:migrate`.
2. Run `npm run find-jobs:migrate` to create the Find Jobs source, normalized listing, and saved-job tables.
3. Configure a random `FIND_JOBS_SYNC_SECRET` of at least 32 characters and set `FIND_JOBS_SYNC_URL` to the deployed app origin (or use `NEXT_PUBLIC_APP_URL`). Schedule `npm run find-jobs:sync` with the deployment's cron/scheduler to refresh enabled sources. Sync requests use bounded public API calls; candidate searches query only the local database.

The supported feeds are Greenhouse, Lever, and Ashby public job-board APIs. Source identifiers are curated by an administrator; the feature does not promise universal career-site coverage. It stores source attribution and original URLs, avoids displaying missing salary/experience/date fields, and marks listings expired only after repeated successful syncs no longer find them. If no sources are configured, the page shows an empty state rather than fabricated jobs.

The existing Adzuna job tool continues to use `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, and optionally `ADZUNA_COUNTRY` (two-letter country code, default `in`). Those settings and endpoints are not used by Find Jobs. The Adzuna profile analyzer additionally needs the existing `AI_PROVIDER`, `AI_API_KEY`, and `AI_MODEL` configuration.

## Pro subscriptions

Pro subscriptions use Stripe-hosted Checkout and the Stripe billing portal. Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `STRIPE_PRO_PRICE_ID` in `.env.local`; the Price ID must be a recurring monthly Stripe Price for the $12 Pro plan. Set `NEXT_PUBLIC_APP_URL` (or `AUTH_URL`) to the app's public origin. Run `npm run auth:migrate` to create the subscription table, configure the Stripe customer portal, then configure a webhook at `/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, and `customer.subscription.deleted`. Pro status is synchronized from verified webhook events.

Free accounts can save up to three resume drafts and export PDFs. Pro accounts can save unlimited drafts and publish portfolios. Existing Free-plan resumes can still be edited and exported after reaching the draft limit.

## AI resume suggestions

The career profile and resume editors can request rewrites for summaries, experience, and project content. In the profile editor, suggestions rewrite the professional summary or an individual experience/project description using the professional headline as context. In the resume editor, suggestions rewrite the selected experience or project section using the target role and optional job description. Suggestions use the provider selected with `AI_PROVIDER` (`gemini`, `openai`, or `anthropic`), with `AI_API_KEY` and `AI_MODEL` configured on the server. Add these values to `.env.local` and restart the development server. Keep the key private: do not prefix it with `NEXT_PUBLIC_` or commit it.

For example, configure Gemini like this, replacing the key with a newly generated one:

```env
AI_PROVIDER=gemini
AI_API_KEY=your-gemini-api-key
AI_MODEL=gemini-3-flash-preview
```

For OpenAI or Anthropic, set `AI_PROVIDER=openai` or `AI_PROVIDER=anthropic`, then provide a matching API key and a model available to that account. Only one provider is active at a time.

When a user requests a rewrite, the app sends only the selected text and relevant role context to the configured provider. Suggestions are not applied automatically; the user reviews and applies them. Profile changes must be saved, and resume changes must be saved to the resume. The request uses an authenticated server route, and the API key never goes to the browser. Provider privacy and billing terms apply to data sent to that provider.

## Authentication

Email/password sign-up and sign-in use Better Auth with PostgreSQL-backed users and sessions. `/app/**`, `/api/database`, portfolio management, and PDF export require a valid session; published public portfolios remain publicly accessible. Configure `DATABASE_URL`, `AUTH_SECRET` (at least 32 characters; `AUTH_SECRET` is also accepted), and `AUTH_URL` (`AUTH_URL` is also accepted) in `.env.local`, then run `npm run auth:migrate` to create the required tables.

## HTML-to-PDF conversion

The converter uses Chromium's print renderer, including print styles and backgrounds. Documents with explicit A4 page layouts keep their A4 page breaks; other HTML is scaled to fit one A4 page. Install Chrome or Chromium on the server; if it is not at a detected Linux path, set `CHROME_EXECUTABLE_PATH` to the browser executable. The PDF endpoint runs in Node.js and does not bundle a browser.

## PostgreSQL

Set `DATABASE_URL` in `.env.local`, for example:

```env
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/next-app"
```

After starting the app, verify the connection at `GET /api/database`.

## Resume templates

Fifteen distinct template designs live in `lib/resume/templates.ts`. Each renders the same `ResumeDocument` (see `lib/resume/types.ts`), so switching templates never loses content. Standard section labels are used where applicable (`Summary`, `Skills`, `Experience`, `Projects`, and `Education`), while each template keeps its own visual design. Choose ATS Plain when a simple layout is preferred for parsing. All user text is HTML-escaped, output uses no scripts, and the preview and PDF come from the same renderer.

- Gallery: `/templates` (choosing a card selects that template in the editor).
- Standalone samples: `resume-templates/*.html` (open in a browser and print to PDF; their designs are preserved and section labels match the app templates).
- To add a template: add an entry to `templates` and `styles` in `lib/resume/templates.ts` and extend the `TemplateKey` type.
- PDF margins are selected by template and passed to `/api/html-to-pdf`.
