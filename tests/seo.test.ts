import { describe, it, expect } from "vitest";
import { pageMeta } from "@/lib/seo";

describe("pageMeta", () => {
  const m = pageMeta({ path: "/about", title: "About", description: "Learn more about me." }, "https://site.test") as Record<string, any>;
  it("keeps the page title and description (the layout template still adds the name)", () => {
    expect(m.title).toBe("About");
    expect(m.description).toBe("Learn more about me.");
  });
  it("points the canonical at the page itself, not the homepage", () => {
    expect(m.alternates.canonical).toBe("https://site.test/about");
  });
  it("gives link previews the page's own URL, title and description, keeping site name and type", () => {
    expect(m.openGraph).toEqual({ type: "website", url: "https://site.test/about", title: "About | Surya Satya Nikhil Gadhavajula", description: "Learn more about me.", siteName: "Surya Satya Nikhil Gadhavajula" });
    expect(m.twitter).toEqual({ card: "summary_large_image", title: "About | Surya Satya Nikhil Gadhavajula", description: "Learn more about me." });
  });
  it("can carry extra alternates such as an RSS feed", () => {
    const b = pageMeta({ path: "/blogs", title: "Blogs", description: "d", types: { "application/rss+xml": [{ url: "/rss.xml", title: "Blog RSS feed" }] } }, "https://site.test") as Record<string, any>;
    expect(b.alternates).toEqual({ canonical: "https://site.test/blogs", types: { "application/rss+xml": [{ url: "/rss.xml", title: "Blog RSS feed" }] } });
  });
});
