export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { caseStudySchema, hireSchema, resumeSchema } from "@/lib/career/schemas";
import { REVISION_ENTITIES, listRevisions, saveRevision } from "@/lib/career/revisions";

const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const sp = request.nextUrl.searchParams;
  const entity = z.enum(REVISION_ENTITIES).safeParse(sp.get("entity"));
  const entityId = sp.get("entityId");
  if (!entity.success || !entityId) return NextResponse.json({ error: "entity and entityId are required" }, { status: 400 });
  return NextResponse.json({ revisions: await listRevisions(entity.data, entityId) });
}

/** Restore: writes the chosen version back (validated again) and records the restore as a new version. */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string") return NextResponse.json({ error: "id is required" }, { status: 400 });
  const rev = await prisma.contentRevision.findUnique({ where: { id: body.id } });
  if (!rev) return NextResponse.json({ error: "Version not found" }, { status: 404 });
  const note = `Restored version from ${rev.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC`;

  try {
    if (rev.entity === "hire") {
      const data = hireSchema.parse(rev.snapshot);
      await prisma.hirePage.update({ where: { id: rev.entityId }, data });
      await saveRevision("hire", rev.entityId, data, note);
    } else if (rev.entity === "resume") {
      const snap = z.object({ draft: resumeSchema, keywords: z.array(z.string()).default([]) }).parse(rev.snapshot);
      await prisma.webResume.update({ where: { id: rev.entityId }, data: { draft: json(snap.draft), keywords: snap.keywords } });
      await saveRevision("resume", rev.entityId, snap, note + " (into the draft; publish to make it live)");
    } else if (rev.entity === "project") {
      const snap = z.object({ caseStudy: caseStudySchema.nullable(), published: z.boolean() }).parse(rev.snapshot);
      await prisma.project.update({ where: { id: rev.entityId }, data: { caseStudy: snap.caseStudy ? json(snap.caseStudy) : Prisma.DbNull, published: snap.published } });
      await saveRevision("project", rev.entityId, snap, note);
    } else {
      return NextResponse.json({ error: "Unknown version type" }, { status: 400 });
    }
    return NextResponse.json({ restored: true });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: "That version no longer fits the current format" }, { status: 400 });
    if ((error as { code?: string })?.code === "P2025") return NextResponse.json({ error: "The item no longer exists" }, { status: 404 });
    console.error("Restore error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
