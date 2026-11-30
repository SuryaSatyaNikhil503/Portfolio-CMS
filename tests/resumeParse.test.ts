import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { parseResumeText } from "@/lib/resume/parse";
import { resumeSchema } from "@/lib/career/schemas";

const text = fs.readFileSync(path.join(__dirname, "fixtures/resume.txt"), "utf8");
const r = parseResumeText(text);

describe("parseResumeText (real résumé, anonymised)", () => {
  it("reads the header", () => {
    expect(r.name).toBe("Surya Satya Nikhil");
    expect(r.headline).toBe("Software Developer | Full Stack and AI Engineering");
    expect(r.location).toBe("Hyderabad, India");
    expect(r.email).toBe("candidate@example.com");
  });

  it("turns profile links into https links", () => {
    expect(r.links).toEqual([
      { label: "LinkedIn", url: "https://linkedin.com/in/gssnikhil" },
      { label: "GitHub", url: "https://github.com/SuryaSatyaNikhil503" },
      { label: "Portfolio", url: "https://suryasatyanikhil.vercel.app" },
    ]);
  });

  it("joins the wrapped summary into one paragraph", () => {
    expect(r.summary.startsWith("Software Developer with close to 3 years")).toBe(true);
    expect(r.summary.endsWith("owns the outcome.")).toBe(true);
    expect(r.summary).not.toContain("\n");
  });

  it("reads the experience entry with all 9 bullets, wrapped lines joined", () => {
    expect(r.experience).toHaveLength(1);
    const e = r.experience[0];
    expect(e).toMatchObject({ company: "iQuadra Information Services", role: "Software Developer", location: "Hyderabad, India", start: "Jan 2024", end: "Present" });
    expect(e.bullets).toHaveLength(9);
    expect(e.bullets[0].text.endsWith("not backed by source evidence.")).toBe(true);
    expect(e.bullets.every((b) => !b.text.includes("\n") && !b.text.startsWith("•"))).toBe(true);
  });

  it("pulls a headline metric out of each achievement where there is one", () => {
    const m = r.experience[0].bullets.map((b) => b.metric);
    expect(m[0]).toBe("96 tests");
    expect(m[1]).toBe("<1s load");
    expect(m[2]).toBe("182 tests");
    expect(m[3]).toBe("57% → 98%");
    expect(m[4]).toBe("70%");
    expect(m[5]).toBe("60%");
    expect(m[6]).toBe("85%+");
  });

  it("groups skills, keeping parenthesised lists together and joining wrapped lines", () => {
    expect(r.skills.map((s) => s.group)).toEqual(["Languages", "AI Engineering", "AI-Assisted Full Stack Delivery", "Backend and APIs", "Databases", "Cloud and DevOps", "Practices"]);
    expect(r.skills[1].items).toContain("Kiro");
    expect(r.skills[3].items).toContain("WebSockets");
    expect(r.skills[5].items[0]).toBe("AWS (Lambda, API Gateway, S3, EC2, CloudFront, CDK, CodePipeline, CloudWatch, SNS, EventBridge, Secrets Manager)");
  });

  it("reads certifications and education", () => {
    expect(r.certifications).toEqual(["AWS Certified Cloud Practitioner (Amazon Web Services)", "Idea Originator and Co-author, GENIUS, a SaaS platform exploring practical GenAI capabilities"]);
    expect(r.education).toHaveLength(1);
    expect(r.education[0]).toMatchObject({ school: "Aditya Engineering College", degree: "Bachelor of Technology, Computer Science and Engineering", start: "2020", end: "2024" });
    expect(r.education[0].notes[0].startsWith("Key Achievements: Runner up at Smart India Hackathon 2023")).toBe(true);
  });

  it("drops phone numbers everywhere", () => {
    expect(JSON.stringify(r)).not.toMatch(/9000000000/);
    expect(JSON.stringify(parseResumeText("A B\nDev | Pune\nPhone: +91 90000 00000 Email: a@b.co"))).not.toMatch(/90000/);
  });

  it("produces data the résumé schema accepts", () => {
    expect(resumeSchema.safeParse(r).success).toBe(true);
  });
});

describe("parseResumeText on unfamiliar input", () => {
  it("parses gracefully when sections are missing", () => {
    const x = parseResumeText("Jane Doe\nBackend Engineer\nSome text with no headings at all.");
    expect(x.name).toBe("Jane Doe");
    expect(x.experience).toEqual([]);
    expect(resumeSchema.safeParse(x).success).toBe(true);
  });
  it("returns an empty résumé for empty text", () => {
    expect(parseResumeText("").name).toBe("");
  });
});
