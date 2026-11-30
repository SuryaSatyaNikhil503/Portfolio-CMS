export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth, getAuthUser } from "@/lib/auth";
import { projectUpdateSchema } from "@/lib/career/projectInput";
import { saveRevision } from "@/lib/career/revisions";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const project = await prisma.project.findUnique({ where: { slug } });
    // Drafts are only readable by the admin (the edit form loads them through here).
    if (!project || (!project.published && !(await getAuthUser().catch(() => null)))) {
      return NextResponse.json(
        { error: "Project not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ project });
  } catch (error) {
    console.error("Get project error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await requireAuth(request);
    if (auth instanceof NextResponse) return auth;

    const { slug } = await params;
    const parsed = projectUpdateSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data", issues: parsed.error.issues }, { status: 400 });
    }
    const { caseStudy, description, ...rest } = parsed.data;

    const project = await prisma.project.update({
      where: { slug },
      data: {
        ...rest,
        ...(description !== undefined ? { description: description as Prisma.InputJsonValue } : {}),
        ...(caseStudy !== undefined ? { caseStudy: caseStudy ? (caseStudy as Prisma.InputJsonValue) : Prisma.DbNull } : {}),
      },
    });
    // History covers the case study and the published switch (the fields this feature added).
    if (caseStudy !== undefined || rest.published !== undefined) {
      await saveRevision("project", project.id, { caseStudy: project.caseStudy ?? null, published: project.published }, rest.published === undefined ? "Saved" : project.published ? "Saved (published)" : "Saved (draft)");
    }

    return NextResponse.json({ project });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2025") return NextResponse.json({ error: "Project not found" }, { status: 404 });
    console.error("Update project error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const auth = await requireAuth(request);
    if (auth instanceof NextResponse) return auth;

    const { slug } = await params;

    await prisma.project.delete({ where: { slug } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete project error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
