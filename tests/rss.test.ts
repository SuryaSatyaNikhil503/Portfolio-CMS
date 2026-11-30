import { describe, it, expect } from "vitest";
import { buildRss } from "@/lib/rss";
import { blogPostingJsonLd } from "@/lib/jsonld";

const site = "https://site.test";
const posts = [
  { title: "Idempotency & <retries>", slug: "idem", excerpt: "Why \"twice\" is fine", createdAt: new Date("2026-11-01T10:00:00Z"), updatedAt: new Date("2026-11-02T10:00:00Z"), tags: ["APIs"] },
  { title: "Second", slug: "two", excerpt: "", createdAt: new Date("2026-10-01T10:00:00Z"), updatedAt: new Date("2026-10-01T10:00:00Z"), tags: [] },
];

describe("buildRss", () => {
  const xml = buildRss(posts, { site, title: "Blog", description: "Posts" });
  it("is an RSS 2.0 channel with one item per post", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml.match(/<item>/g)).toHaveLength(2);
  });
  it("escapes titles and descriptions", () => {
    expect(xml).toContain("<title>Idempotency &amp; &lt;retries&gt;</title>");
    expect(xml).toContain("Why &quot;twice&quot; is fine");
    expect(xml).not.toContain("<retries>");
  });
  it("uses absolute links, guids and RFC-822 dates", () => {
    expect(xml).toContain(`<link>${site}/blogs/idem</link>`);
    expect(xml).toContain(`<guid isPermaLink="true">${site}/blogs/idem</guid>`);
    expect(xml).toContain("<pubDate>Sun, 01 Nov 2026 10:00:00 GMT</pubDate>");
    expect(xml).toContain(`<atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml"/>`);
  });
});

describe("blogPostingJsonLd", () => {
  const ld = blogPostingJsonLd({ ...posts[0], thumbnail: "" }, { site, author: "Surya Satya Nikhil Gadhavajula", image: `${site}/api/og?type=blog&slug=idem` }) as Record<string, any>;
  it("describes the post as a BlogPosting with dates, author and image", () => {
    expect(ld["@type"]).toBe("BlogPosting");
    expect(ld.headline).toBe("Idempotency & <retries>");
    expect(ld.datePublished).toBe("2026-11-01T10:00:00.000Z");
    expect(ld.dateModified).toBe("2026-11-02T10:00:00.000Z");
    expect(ld.author).toEqual({ "@type": "Person", name: "Surya Satya Nikhil Gadhavajula", url: site });
    expect(ld.mainEntityOfPage).toBe(`${site}/blogs/idem`);
    expect(ld.image).toBe(`${site}/api/og?type=blog&slug=idem`);
    expect(ld.keywords).toBe("APIs");
  });
  it("keeps headlines within Google's 110 characters", () => {
    const long = blogPostingJsonLd({ ...posts[0], title: "x".repeat(200), thumbnail: "" }, { site, author: "A", image: "" }) as Record<string, any>;
    expect(long.headline.length).toBeLessThanOrEqual(110);
  });
});
