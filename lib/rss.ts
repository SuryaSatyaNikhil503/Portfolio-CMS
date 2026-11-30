export type RssPost = { title: string; slug: string; excerpt: string; createdAt: Date; updatedAt: Date; tags: string[] };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** RSS 2.0 feed of published posts (newest first as given). */
export function buildRss(posts: RssPost[], o: { site: string; title: string; description: string }): string {
  const items = posts.map((p) => {
    const url = `${o.site}/blogs/${p.slug}`;
    return [
      "<item>",
      `<title>${esc(p.title)}</title>`,
      `<link>${url}</link>`,
      `<guid isPermaLink="true">${url}</guid>`,
      `<pubDate>${p.createdAt.toUTCString()}</pubDate>`,
      p.excerpt ? `<description>${esc(p.excerpt)}</description>` : "",
      ...p.tags.map((t) => `<category>${esc(t)}</category>`),
      "</item>",
    ].filter(Boolean).join("");
  });
  const last = posts[0]?.updatedAt ?? new Date();
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>',
    `<title>${esc(o.title)}</title>`,
    `<link>${o.site}/blogs</link>`,
    `<description>${esc(o.description)}</description>`,
    "<language>en</language>",
    `<lastBuildDate>${last.toUTCString()}</lastBuildDate>`,
    `<atom:link href="${o.site}/rss.xml" rel="self" type="application/rss+xml"/>`,
    ...items,
    "</channel></rss>",
  ].join("\n");
}
