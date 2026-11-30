# Hire page, web résumé, case studies, per-post SEO: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (owner said "go ahead and build it": native execution). Steps use `- [ ]`.

**Goal:** Admin-editable `/hire` and `/resume` (parsed from PDF, draft → publish, revisions), project case studies, blog JSON-LD/RSS/OG.
**Architecture:** Singleton Prisma rows with zod-validated JSON; pure parser in `lib/resume/`; server-rendered pages + small client animation islands; admin pages reuse existing admin CSS and `/api/upload`.
**Tech Stack:** Next 15.5, React 19, Prisma 7 (Postgres), zod 4, unpdf, vitest, next/og.
**Spec:** `docs/superpowers/specs/2026-11-30-hire-resume-casestudies-design.md`

## Global Constraints
- Additive schema only. Existing rows/fields unchanged; `Project.published @default(true)`.
- Never render a phone number publicly. Email only when `showEmail`.
- `app/layout.tsx`, existing `generateMetadata` titles/descriptions/canonicals, headings and links unchanged.
- All admin APIs: `requireAuth`; all admin pages: `requireAdminPage()` (server) or API-guarded (client).
- PDF ≤ 5 MB, must start with `%PDF-`. Calendly: `https://(www.)?(calendly.com|cal.com)/…`.
- Develop and test only against the local DB (`.env.development.local`, `DB_TARGET` unset).

## Review Focus
1. PDF with unknown headings / no experience section → parser returns partial draft, never throws; admin still editable. (Task 2 test `parses gracefully when sections are missing`.)
2. Résumé never published → `/resume` 404, not in sitemap; Hire page hides the résumé link. (Task 5 test in verify script.)
3. Phone number in PDF text → stripped from draft. (Task 2 test `drops phone numbers`.)
4. Unpublished project → absent from `/api/projects`, `/projects`, `/projects/[slug]` (404 unless admin), sitemap. (Task 6 verify.)
5. Restoring a revision of the wrong entity / unknown id → 400/404, no write. (Task 3 API check.)

---

### Task 1: Schema + zod content schemas
**Files:** Modify `prisma/schema.prisma`; Create `lib/career/schemas.ts`; Test `tests/careerSchemas.test.ts`
**Produces:** `hireSchema`, `resumeSchema`, `caseStudySchema` (zod) and types `HireData`, `ResumeData`, `CaseStudy`; models `HirePage`, `WebResume`, `ContentRevision`; `Project.caseStudy Json?`, `Project.published Boolean @default(true)`.
- [ ] Tests: valid Hire passes; `calendlyUrl: "http://evil.com"` fails; resume link `javascript:` fails; empty arrays allowed.
- [ ] Implement; `npx prisma db push` (local); tests pass.

### Task 2: PDF → draft parser
**Files:** Create `lib/resume/parse.ts`, `lib/resume/extract.ts`; Test `tests/resumeParse.test.ts`, fixture `tests/fixtures/resume.txt` (anonymised: fake phone/email)
**Produces:** `parseResumeText(text: string): ResumeData`; `extractPdfText(buf: Uint8Array): Promise<string>` (unpdf).
- [ ] Tests on fixture: name, headline, location "Hyderabad, India"; 1 experience entry with company "iQuadra Information Services", role "Software Developer", 9 bullets (wrapped lines joined); metrics found incl. "70%" and "57% → 98%"; 7 skill groups ("Languages" first); 2 certifications; education school/degree/2020–2024; no phone digits anywhere in output; `parses gracefully when sections are missing`.

### Task 3: Revisions + admin APIs
**Files:** Create `lib/career/revisions.ts`, `app/api/admin/hire/route.ts`, `app/api/admin/resume/route.ts`, `app/api/admin/resume/import/route.ts`, `app/api/admin/revisions/route.ts`
**Produces:** `saveRevision(entity: "hire"|"resume"|"project", entityId: string, snapshot: unknown, note: string)`. GET/PUT hire; GET/PUT resume (`{draft}`), POST resume `{action:"publish"}`; POST import (multipart `file` or JSON `{fromAbout:true}`); GET revisions `?entity=&entityId=`, POST `{id}` restore.
- [ ] Every PUT/publish/restore writes a revision. Import validates size + magic bytes, uploads PDF via `uploadToCloudinary` to RESUME folder, stores `sourcePdfUrl`, replaces draft only.

### Task 4: Admin UI
**Files:** Create `app/admin/hire/page.tsx`, `app/admin/resume/page.tsx`, `components/admin/RevisionList.tsx`; Modify `components/AdminSidebar.tsx` (group "Career": Hire page, Web résumé), `app/admin/projects/page.tsx` (case-study panel + published toggle)
- [ ] Forms with list editors (add/remove/reorder rows), Save, Publish, Preview link, History with Restore.

### Task 5: Public pages
**Files:** Create `app/hire/page.tsx`, `app/resume/page.tsx`, `components/career/*` (Label, RouteMap, Timeline, Manifest, CountUp), `app/career.css` imported by those pages; Modify `components/HomeContent.tsx` (pill → `<Link href="/hire">`), `app/sitemap.ts` (add /hire, /resume when published; skip unpublished projects)
- [ ] `/resume`: Person + ProfilePage JSON-LD, `<h1>` name, `<h2>` sections, print CSS, reduced-motion. `/hire`: available-from date = today + noticeDays.

### Task 6: Case studies on project pages + publish filter
**Files:** Modify `app/projects/[slug]/page.tsx`, `app/projects/page.tsx`, `app/api/projects/route.ts`, `app/api/projects/[slug]/route.ts`, `app/page.tsx` (if it lists projects); Create `components/career/CaseStudy.tsx`; seed script `scripts/seed-case-studies.ts` (drafts, unpublished, local by default)

### Task 7: Blog SEO
**Files:** Modify `app/blogs/[slug]/page.tsx` (BlogPosting JSON-LD in body; `openGraph.publishedTime/modifiedTime`; OG image fallback only when no thumbnail), `app/blogs/page.tsx` (RSS alternate); Create `app/rss.xml/route.ts`, `app/api/og/route.tsx`, `lib/jsonld.ts` (`safeJsonLd(obj): string` escaping `<`); Test `tests/jsonld.test.ts`

### Task 8: Verify + ship
- [ ] tsc, lint, vitest, build; security verify script + new checks; SEO guard local before/after (additions only); PR; on go-ahead migrate diff (CREATE/ADD only) → prod db push → merge → live checks.
