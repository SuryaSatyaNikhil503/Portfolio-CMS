import prisma from "@/lib/prisma";
import { emptyResume, hireSchema, resumeSchema, type HireData, type ResumeData } from "./schemas";

/** Defaults shown in the admin before the first save (owner's stated preferences). */
export const defaultHire: HireData = {
  headline: "Open to Software Engineer, SDE-2 and Java Developer roles",
  intro: "",
  roles: ["Software Engineer", "Software Developer", "SDE-2", "Java Developer"],
  currentCity: "Hyderabad",
  relocateTo: ["Bangalore", "Chennai", "Mumbai", "Pune"],
  noticeDays: 30,
  workModes: [],
  calendlyUrl: "",
  email: "",
  showEmail: false,
  published: false,
};

export async function getHire() {
  return prisma.hirePage.findFirst();
}

/** The public view of the Hire page, or null when it is not published. */
export async function getPublishedHire(): Promise<HireData | null> {
  const row = await prisma.hirePage.findFirst().catch(() => null);
  if (!row?.published) return null;
  const parsed = hireSchema.safeParse(row);
  return parsed.success ? parsed.data : null;
}

export async function getResumeRow() {
  return prisma.webResume.findFirst();
}

/** Draft as stored, made safe to edit even if older data is incomplete. */
export function asResume(v: unknown): ResumeData {
  const parsed = resumeSchema.safeParse(v);
  return parsed.success ? parsed.data : { ...emptyResume, ...(typeof v === "object" && v ? (v as object) : {}) } as ResumeData;
}

/** The published résumé, or null. */
export async function getPublishedResume(): Promise<{ data: ResumeData; keywords: string[]; publishedAt: Date | null; updatedAt: Date } | null> {
  const row = await prisma.webResume.findFirst().catch(() => null);
  if (!row?.published) return null;
  const parsed = resumeSchema.safeParse(row.published);
  return parsed.success ? { data: parsed.data, keywords: row.keywords, publishedAt: row.publishedAt, updatedAt: row.updatedAt } : null;
}

/** Which career pages are live, for the site navigation (cheap: two one-column reads). */
export async function getCareerLinks(): Promise<{ hire: boolean; resume: boolean }> {
  const [h, r] = await Promise.all([
    prisma.hirePage.findFirst({ select: { published: true } }).catch(() => null),
    prisma.webResume.findFirst({ select: { published: true } }).catch(() => null),
  ]);
  return { hire: !!h?.published, resume: r?.published != null };
}
