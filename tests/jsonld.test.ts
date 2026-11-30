import { describe, it, expect } from "vitest";
import { safeJsonLd, resumeJsonLd } from "@/lib/jsonld";
import { parseResumeText } from "@/lib/resume/parse";
import fs from "node:fs";
import path from "node:path";

describe("safeJsonLd", () => {
  it("cannot break out of the script tag", () => {
    const out = safeJsonLd({ a: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).a).toBe("</script><script>alert(1)</script>");
  });
});

describe("resumeJsonLd", () => {
  const r = parseResumeText(fs.readFileSync(path.join(__dirname, "fixtures/resume.txt"), "utf8"));
  const ld = resumeJsonLd(r, { url: "https://site.test/resume", keywords: ["Java", "Spring Boot"] }) as Record<string, any>;
  it("is a ProfilePage about a Person", () => {
    expect(ld["@type"]).toBe("ProfilePage");
    expect(ld.mainEntity["@type"]).toBe("Person");
    expect(ld.mainEntity.name).toBe("Surya Satya Nikhil");
  });
  it("carries job title, employer, school, skills and profiles", () => {
    const p = ld.mainEntity;
    expect(p.jobTitle).toBe("Software Developer");
    expect(p.worksFor.name).toBe("iQuadra Information Services");
    expect(p.alumniOf.name).toBe("Aditya Engineering College");
    expect(p.knowsAbout).toEqual(expect.arrayContaining(["Java", "Spring Boot", "PostgreSQL"]));
    expect(p.sameAs).toContain("https://github.com/SuryaSatyaNikhil503");
  });
  it("never includes a telephone", () => {
    expect(JSON.stringify(ld)).not.toMatch(/telephone/);
  });
});
