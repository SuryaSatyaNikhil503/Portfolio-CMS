import { z } from "zod";
import { caseStudySchema } from "./schemas";

const link = z.union([z.literal(""), z.string().trim().max(500).refine((u) => { try { return ["http:", "https:"].includes(new URL(u).protocol); } catch { return false; } }, "Must be an http(s) link")]);

/** Only these fields can be written to a project; everything is validated. `slug` is accepted on create only. */
export const projectInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes").max(120).optional(),
  thumbnail: link.optional(),
  techStack: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  githubLink: link.optional(),
  liveDemoLink: link.optional(),
  description: z.record(z.string(), z.unknown()).optional(),
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  caseStudy: caseStudySchema.nullable().optional(),
});
export const projectUpdateSchema = projectInputSchema.omit({ slug: true }).partial();
export type ProjectInput = z.infer<typeof projectInputSchema>;
