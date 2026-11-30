import { z } from "zod";

/** Shared shapes for the Hire page, the web résumé and project case studies (validated on every admin save). */

const text = (max: number) => z.string().trim().max(max);
const httpUrl = z.string().trim().max(500).refine((u) => {
  try { const p = new URL(u).protocol; return p === "https:" || p === "http:"; } catch { return false; }
}, "Must be an http(s) link");
const optionalHttpUrl = z.union([z.literal(""), httpUrl]);
const list = (max: number, itemMax = 120) => z.array(text(itemMax)).max(max);

/** Only https links on calendly.com or cal.com (exact host or a subdomain), or empty to hide the button. */
const bookingUrl = z.union([
  z.literal(""),
  z.string().trim().max(300).refine((u) => {
    try {
      const { protocol, hostname } = new URL(u);
      const ok = ["calendly.com", "cal.com"].some((d) => hostname === d || hostname.endsWith("." + d));
      return protocol === "https:" && ok;
    } catch { return false; }
  }, "Use an https://calendly.com/… or https://cal.com/… link"),
]);

export const hireSchema = z.object({
  headline: text(160),
  intro: text(1200),
  roles: list(12, 60),
  currentCity: text(60),
  relocateTo: list(12, 60),
  noticeDays: z.number().int().min(0).max(180),
  workModes: list(5, 30),
  calendlyUrl: bookingUrl,
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  showEmail: z.boolean(),
  published: z.boolean(),
});
export type HireData = z.infer<typeof hireSchema>;

const bullet = z.object({ text: text(600), metric: text(40).optional().default("") });

export const resumeSchema = z.object({
  name: text(100),
  headline: text(200),
  location: text(100),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  links: z.array(z.object({ label: text(40), url: httpUrl })).max(8),
  summary: text(1500),
  experience: z.array(z.object({
    company: text(120), role: text(120), location: text(100), start: text(30), end: text(30),
    bullets: z.array(bullet).max(20),
  })).max(15),
  skills: z.array(z.object({ group: text(60), items: list(40, 200) })).max(15),
  certifications: list(15, 200),
  education: z.array(z.object({ school: text(150), degree: text(200), start: text(30), end: text(30), notes: list(10, 400) })).max(6),
});
export type ResumeData = z.infer<typeof resumeSchema>;

export const caseStudySchema = z.object({
  context: text(2000),
  problem: text(2000),
  approach: text(4000),
  lessons: text(2000),
  metrics: z.array(z.object({ value: text(20), label: text(80) })).max(6),
  architectureImage: optionalHttpUrl,
  confidential: z.boolean(),
});
export type CaseStudy = z.infer<typeof caseStudySchema>;

export const emptyResume: ResumeData = { name: "", headline: "", location: "", email: "", links: [], summary: "", experience: [], skills: [], certifications: [], education: [] };
