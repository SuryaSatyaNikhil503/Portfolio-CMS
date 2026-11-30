import type { Metadata } from "next";

const NAME = "Surya Satya Nikhil Gadhavajula";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://yoursite.com";

/**
 * Metadata for a top-level page with its own canonical and link-preview tags.
 * A page that only sets title/description inherits the layout's canonical and Open Graph tags, which point at the
 * homepage; that tells search engines the page is a duplicate of "/". Next.js replaces (not merges) `alternates`,
 * `openGraph` and `twitter` per page, so all their fields are restated here.
 */
export function pageMeta(
  p: { path: string; title: string; description: string; types?: NonNullable<Metadata["alternates"]>["types"] },
  site: string = SITE,
): Metadata {
  const url = `${site}${p.path}`;
  const full = `${p.title} | ${NAME}`;
  return {
    title: p.title,
    description: p.description,
    alternates: { canonical: url, ...(p.types ? { types: p.types } : {}) },
    openGraph: { type: "website", url, title: full, description: p.description, siteName: NAME },
    twitter: { card: "summary_large_image", title: full, description: p.description },
  };
}
