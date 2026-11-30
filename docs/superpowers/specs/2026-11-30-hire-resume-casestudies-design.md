# Hire page, web résumé, case studies and per-post SEO (approved 2026-11-30)

## Intent
Recruiters land on the "Open to new roles" pill and should, within seconds, see what roles the owner wants, where, how soon,
and book a call, then read a memorable, machine-readable web résumé themed on the owner's e-commerce/logistics work.
Everything on these pages is editable and auditable from the admin panel.

## Goals
- `/hire`: target roles (Software Engineer, Software Developer, SDE-2, Java Developer), current city Hyderabad, relocation
  to Bangalore, Chennai, Mumbai, Pune, 30-day notice (shown as a date), work modes, Calendly button, link to résumé.
- `/resume`: "shipment tracking" theme. Shipping-label header, status bar, roles as route stops, achievements as scan events
  with metric badges, skills as a package manifest, education as origin, certifications as stamps. Animations respect
  `prefers-reduced-motion`. Semantic server-rendered HTML; clean print stylesheet.
- Résumé content is parsed from an uploaded PDF into a **draft**, edited in admin, then **published**. It keeps its own copy:
  it never syncs to Experience or Skills.
- Every save of Hire, Résumé and case studies writes a `ContentRevision`; admin can view history and restore.
- Projects gain an optional case study (context, problem, approach, metrics, architecture image, lessons, confidential flag)
  and a `published` flag (existing rows default to true).
- Blog posts: `BlogPosting` JSON-LD, OG published/modified time, `/rss.xml`, generated OG image only when no thumbnail exists.

## Non-goals / anti-goals
- No phone number on any public page. Email only if toggled on.
- No third-party script on the Hire page (Calendly opens in a new tab).
- No change to existing metadata, headings or links (SEO guard must show additions only). `app/layout.tsx` untouched.
- No IP collection; no AI service required for parsing.

## Approaches
- PDF to data: **A (chosen)** server-side text extraction (`unpdf`) + heading-driven parser + admin review. B: Claude API
  (cost, key, third party). C: manual only (rejected: owner wants it built from the upload).
- Storage: **one `WebResume` row with `draft`/`published` JSON validated by zod (chosen)** vs a table per section (more
  joins and admin code for a single résumé, no benefit).

## Data (additive only)
- `HirePage` singleton: headline, intro, roles[], currentCity, relocateTo[], noticeDays, workModes[], calendlyUrl,
  email, showEmail, published, timestamps.
- `WebResume` singleton: sourcePdfUrl, draft Json, published Json?, keywords[], publishedAt?, timestamps.
- `ContentRevision`: entity, entityId, snapshot Json, note, createdAt (index on entity+createdAt).
- `Project`: `caseStudy Json?`, `published Boolean @default(true)`.

## Security
Admin APIs use `requireAuth`; zod on every body; PDF ≤ 5 MB with `%PDF` magic bytes; Calendly URL must be https on
calendly.com or cal.com; links must be http(s); unpublished projects hidden from public API, pages and sitemap.

## Verification
Parser unit tests on an anonymised copy of the real résumé; tsc, lint, vitest, build; black-box security script;
SEO guard; JSON-LD shape tests; manual check that Rich Results / ATS text extraction read the page.

## Deploy
Pull request. On owner go-ahead: `prisma migrate diff` must show only CREATE/ADD, then `db push` to production, then merge.

## Builder's calls
Exact visual details of the theme, component structure, admin form layout, tracking-ID format, revision retention (keep all).
