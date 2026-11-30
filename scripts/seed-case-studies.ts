// Adds three DRAFT case-study projects written from the résumé (client unnamed). Safe to re-run: existing slugs are skipped.
// Local by default. Production is an explicit opt-in:  DB_TARGET=production npx tsx scripts/seed-case-studies.ts
import path from "node:path";
import dotenv from "dotenv";

if (process.env.DB_TARGET !== "production") {
  dotenv.config({ path: path.resolve(process.cwd(), ".env.development.local") });
}
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

import { PrismaClient, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { caseStudySchema, type CaseStudy } from "../lib/career/schemas";

const prisma = new PrismaClient({ adapter: new PrismaPg(new Pool({ connectionString: process.env.POSTGRES_PRISMA_URL })) });

const drafts: { title: string; slug: string; techStack: string[]; caseStudy: CaseStudy }[] = [
  {
    title: "Serverless pricing engine for large-format orders",
    slug: "serverless-pricing-engine",
    techStack: ["Python", "AWS Lambda", "API Gateway", "Feature flags"],
    caseStudy: {
      context: "An e-commerce shipping platform where checkout asks a pricing service for the shipping cost of every order.",
      problem: "The pricing formula mispriced every large-format order, and pricing sits on the checkout path, so any fix had to be accurate without ever blocking a customer from paying.",
      approach: "Replaced the formula with a nearest-neighbour lookup over real pricing data.\nRan it as a serverless service on AWS Lambda behind API Gateway.\nShipped it behind a feature flag so it could be switched on gradually and off instantly.\nAdded a timeout with a safe fallback, so checkout always gets a price even if the engine is slow.\nCovered it with 90 unit tests and 92 integration tests before taking live traffic.",
      lessons: "",
      metrics: [{ value: "0", label: "checkout-blocking incidents in production" }, { value: "182", label: "unit and integration tests" }],
      architectureImage: "",
      confidential: true,
    },
  },
  {
    title: "Order recognition: from 57% to 98%",
    slug: "order-recognition-alias-resolution",
    techStack: [],
    caseStudy: {
      context: "Orders arrive from dozens of online storefronts, each naming the same products in its own way.",
      problem: "A silent product-identification defect had gone unnoticed for months: many orders were not matched to the right product.",
      approach: "Traced the mismatches back to how storefronts name products.\nDesigned a multi-level alias resolution layer that tries the most specific match first and widens step by step.\nKept a safe fallback for orders that still cannot be matched, instead of guessing.",
      lessons: "",
      metrics: [{ value: "57% → 98%", label: "accurate order recognition" }, { value: "Dozens", label: "storefronts covered" }],
      architectureImage: "",
      confidential: true,
    },
  },
  {
    title: "Agentic AI status reporting tool",
    slug: "agentic-status-reporting",
    techStack: ["GitHub API", "Jira API", "LLM output validation"],
    caseStudy: {
      context: "Status reports across a large engineering estate, built on my own initiative.",
      problem: "AI-written status reports are only useful if every statement is true, and generated text can sound right while not being backed by the source data.",
      approach: "Separated evidence gathering from writing: the tool first collects facts from GitHub and Jira, then writes.\nAdded a validation step that discards any statement not backed by source evidence.\nTested it against live GitHub and Jira data across 250+ repositories.",
      lessons: "",
      metrics: [{ value: "96", label: "automated tests passing on live data" }, { value: "250+", label: "repositories covered" }],
      architectureImage: "",
      confidential: true,
    },
  },
];

async function main() {
  const host = new URL(process.env.POSTGRES_PRISMA_URL ?? "postgres://unknown").hostname;
  console.log(`Target database host: ${host}`);
  for (const d of drafts) {
    caseStudySchema.parse(d.caseStudy);
    const exists = await prisma.project.findUnique({ where: { slug: d.slug }, select: { id: true } });
    if (exists) { console.log(`skip ${d.slug} (exists)`); continue; }
    const p = await prisma.project.create({
      data: { title: d.title, slug: d.slug, techStack: d.techStack, published: false, caseStudy: d.caseStudy as unknown as Prisma.InputJsonValue },
    });
    await prisma.contentRevision.create({ data: { entity: "project", entityId: p.id, snapshot: { caseStudy: d.caseStudy, published: false } as unknown as Prisma.InputJsonValue, note: "Draft created from résumé" } });
    console.log(`draft ${d.slug}`);
  }
}

main().finally(() => prisma.$disconnect());
