export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { emptyResume, resumeSchema } from "@/lib/career/schemas";
import { asResume, getResumeRow } from "@/lib/career/store";
import { saveRevision } from "@/lib/career/revisions";

const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
const saveBody = z.object({ draft: resumeSchema, keywords: z.array(z.string().trim().min(1).max(40)).max(30) });
const actionBody = z.object({ action: z.enum(["publish", "unpublish"]) });

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const row = await getResumeRow();
  return NextResponse.json({
    resume: row
      ? { ...row, draft: asResume(row.draft) }
      : { id: null, draft: emptyResume, published: null, keywords: [], publishedAt: null, sourcePdfUrl: "" },
  });
}

/** Save the draft (the live page does not change until Publish). */
export async function PUT(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const parsed = saveBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data", issues: parsed.error.issues }, { status: 400 });
  }
  const { draft, keywords } = parsed.data;
  const existing = await getResumeRow();
  const resume = existing
    ? await prisma.webResume.update({ where: { id: existing.id }, data: { draft: json(draft), keywords } })
    : await prisma.webResume.create({ data: { draft: json(draft), keywords } });
  await saveRevision("resume", resume.id, { draft, keywords }, "Draft saved");
  return NextResponse.json({ resume });
}

/** Publish the current draft, or take the page down. */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const parsed = actionBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  const existing = await getResumeRow();
  if (!existing) return NextResponse.json({ error: "Save a draft first" }, { status: 400 });

  if (parsed.data.action === "unpublish") {
    const resume = await prisma.webResume.update({ where: { id: existing.id }, data: { published: Prisma.DbNull, publishedAt: null } });
    await saveRevision("resume", resume.id, { draft: existing.draft, keywords: existing.keywords }, "Unpublished");
    return NextResponse.json({ resume });
  }
  const draft = resumeSchema.safeParse(existing.draft);
  if (!draft.success) return NextResponse.json({ error: "The draft has invalid fields; open it and save again." }, { status: 400 });
  if (!draft.data.name) return NextResponse.json({ error: "Add your name before publishing." }, { status: 400 });
  const resume = await prisma.webResume.update({ where: { id: existing.id }, data: { published: json(draft.data), publishedAt: new Date() } });
  await saveRevision("resume", resume.id, { draft: draft.data, keywords: existing.keywords }, "Published");
  return NextResponse.json({ resume });
}

