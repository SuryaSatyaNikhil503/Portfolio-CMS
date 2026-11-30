export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { hireSchema } from "@/lib/career/schemas";
import { defaultHire, getHire } from "@/lib/career/store";
import { saveRevision } from "@/lib/career/revisions";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const hire = await getHire();
  return NextResponse.json({ hire: hire ?? { id: null, ...defaultHire } });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;
  const parsed = hireSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data", issues: parsed.error.issues }, { status: 400 });
  }
  try {
    const existing = await getHire();
    const hire = existing
      ? await prisma.hirePage.update({ where: { id: existing.id }, data: parsed.data })
      : await prisma.hirePage.create({ data: parsed.data });
    await saveRevision("hire", hire.id, parsed.data, parsed.data.published ? "Saved (published)" : "Saved (hidden)");
    return NextResponse.json({ hire });
  } catch (error) {
    console.error("Save hire page error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
