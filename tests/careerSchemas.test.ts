import { describe, it, expect } from "vitest";
import { hireSchema, resumeSchema, caseStudySchema } from "@/lib/career/schemas";

const hire = {
  headline: "Open to Software Engineer and SDE-2 roles",
  intro: "Backend engineer for e-commerce and logistics.",
  roles: ["Software Engineer", "Software Developer", "SDE-2", "Java Developer"],
  currentCity: "Hyderabad",
  relocateTo: ["Bangalore", "Chennai", "Mumbai", "Pune"],
  noticeDays: 30,
  workModes: ["On-site", "Hybrid"],
  calendlyUrl: "https://calendly.com/someone/30min",
  email: "me@example.com",
  showEmail: false,
  published: true,
};

describe("hireSchema", () => {
  it("accepts a valid hire page", () => {
    expect(hireSchema.safeParse(hire).success).toBe(true);
  });
  it("accepts cal.com and an empty booking link", () => {
    expect(hireSchema.safeParse({ ...hire, calendlyUrl: "https://cal.com/me" }).success).toBe(true);
    expect(hireSchema.safeParse({ ...hire, calendlyUrl: "" }).success).toBe(true);
  });
  it("rejects a booking link that is not https calendly.com or cal.com", () => {
    expect(hireSchema.safeParse({ ...hire, calendlyUrl: "http://calendly.com/me" }).success).toBe(false);
    expect(hireSchema.safeParse({ ...hire, calendlyUrl: "https://evil.com/calendly.com" }).success).toBe(false);
    expect(hireSchema.safeParse({ ...hire, calendlyUrl: "https://calendly.com.evil.io/x" }).success).toBe(false);
  });
  it("rejects a negative or absurd notice period", () => {
    expect(hireSchema.safeParse({ ...hire, noticeDays: -1 }).success).toBe(false);
    expect(hireSchema.safeParse({ ...hire, noticeDays: 400 }).success).toBe(false);
  });
});

const resume = {
  name: "Surya Satya Nikhil",
  headline: "Software Developer",
  location: "Hyderabad, India",
  email: "",
  links: [{ label: "GitHub", url: "https://github.com/x" }],
  summary: "Summary.",
  experience: [{ company: "Acme", role: "Dev", location: "Hyderabad", start: "Jan 2024", end: "Present", bullets: [{ text: "Did a thing", metric: "70%" }] }],
  skills: [{ group: "Languages", items: ["Java"] }],
  certifications: ["AWS Certified Cloud Practitioner"],
  education: [{ school: "College", degree: "B.Tech", start: "2020", end: "2024", notes: [] }],
};

describe("resumeSchema", () => {
  it("accepts a valid resume with empty arrays", () => {
    expect(resumeSchema.safeParse(resume).success).toBe(true);
    expect(resumeSchema.safeParse({ ...resume, experience: [], skills: [], certifications: [], education: [], links: [] }).success).toBe(true);
  });
  it("rejects a javascript: link", () => {
    expect(resumeSchema.safeParse({ ...resume, links: [{ label: "x", url: "javascript:alert(1)" }] }).success).toBe(false);
  });
});

describe("caseStudySchema", () => {
  it("accepts metrics and rejects a non-http architecture image", () => {
    const cs = { context: "c", problem: "p", approach: "a", lessons: "l", metrics: [{ value: "70%", label: "less surcharge" }], architectureImage: "https://res.cloudinary.com/x.png", confidential: true };
    expect(caseStudySchema.safeParse(cs).success).toBe(true);
    expect(caseStudySchema.safeParse({ ...cs, architectureImage: "data:image/png;base64,xx" }).success).toBe(false);
  });
});
