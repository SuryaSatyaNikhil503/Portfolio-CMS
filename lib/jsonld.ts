import type { ResumeData } from "@/lib/career/schemas";

/** JSON for a <script type="application/ld+json">, with "<" escaped so content can never close the tag. */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** schema.org ProfilePage + Person for the web résumé. No phone number, ever. */
export function resumeJsonLd(r: ResumeData, opts: { url: string; keywords: string[] }) {
  const current = r.experience[0];
  const school = r.education[0];
  const skills = r.skills.flatMap((s) => s.items).map((s) => s.replace(/\s*\(.*\)$/, "").trim());
  const knowsAbout = Array.from(new Set([...opts.keywords, ...skills])).slice(0, 40);
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: opts.url,
    mainEntity: {
      "@type": "Person",
      name: r.name,
      ...(current?.role ? { jobTitle: current.role } : {}),
      ...(current?.company ? { worksFor: { "@type": "Organization", name: current.company } } : {}),
      ...(school?.school ? { alumniOf: { "@type": "CollegeOrUniversity", name: school.school } } : {}),
      ...(r.location ? { address: { "@type": "PostalAddress", addressLocality: r.location.split(",")[0].trim(), ...(r.location.includes(",") ? { addressCountry: r.location.split(",").pop()!.trim() } : {}) } } : {}),
      ...(r.summary ? { description: r.summary } : {}),
      knowsAbout,
      ...(r.certifications.length ? { hasCredential: r.certifications.map((c) => ({ "@type": "EducationalOccupationalCredential", name: c })) } : {}),
      sameAs: r.links.map((l) => l.url),
    },
  };
}

/** schema.org BlogPosting for a post page (Google wants headline ≤ 110 characters). */
export function blogPostingJsonLd(
  b: { title: string; slug: string; excerpt: string; createdAt: Date; updatedAt: Date; tags: string[]; thumbnail: string },
  o: { site: string; author: string; image: string },
) {
  const url = `${o.site}/blogs/${b.slug}`;
  const headline = b.title.length > 110 ? b.title.slice(0, 107).trimEnd() + "…" : b.title;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline,
    ...(b.excerpt ? { description: b.excerpt } : {}),
    datePublished: b.createdAt.toISOString(),
    dateModified: b.updatedAt.toISOString(),
    author: { "@type": "Person", name: o.author, url: o.site },
    mainEntityOfPage: url,
    url,
    ...(b.thumbnail || o.image ? { image: b.thumbnail || o.image } : {}),
    ...(b.tags.length ? { keywords: b.tags.join(", ") } : {}),
  };
}
