export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { projectInputSchema } from "@/lib/career/projectInput";
import { saveRevision } from "@/lib/career/revisions";

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      omit: { description: true, caseStudy: true },
    });
    return NextResponse.json({ projects });
  } catch (error) {
    console.error("Get projects error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    if (auth instanceof NextResponse) return auth;

    const parsed = projectInputSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data", issues: parsed.error.issues }, { status: 400 });
    }
    const { caseStudy, description, ...rest } = parsed.data;
    const slug = rest.slug || rest.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    const project = await prisma.project.create({
      data: {
        ...rest,
        slug,
        ...(description !== undefined ? { description: description as Prisma.InputJsonValue } : {}),
        caseStudy: caseStudy ? (caseStudy as Prisma.InputJsonValue) : Prisma.DbNull,
      },
    });
    await saveRevision("project", project.id, { caseStudy: caseStudy ?? null, published: project.published }, "Created");
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "P2002") return NextResponse.json({ error: "A project with this slug already exists" }, { status: 400 });
    console.error("Create project error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
