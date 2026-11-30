export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { readPdfText, PdfError, MAX_PDF_BYTES } from "@/lib/resume/extract";
import { parseResumeText } from "@/lib/resume/parse";
import { fetchAboutResumePdf } from "@/lib/resume/aboutPdf";
import { getResumeRow } from "@/lib/career/store";
import { saveRevision } from "@/lib/career/revisions";

/**
 * Builds a new résumé draft from a PDF: either one uploaded here (multipart "file") or the one already on the About page
 * (JSON { fromAbout: true }). Only the draft changes; the live page stays as it is until Publish.
 * An uploaded PDF is read in memory and not stored anywhere.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  let bytes: Uint8Array, source: string, sourcePdfUrl = "";
  try {
    if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      const file = (await request.formData()).get("file");
      if (!(file instanceof File)) return NextResponse.json({ error: "Choose a PDF file" }, { status: 400 });
      if (file.size > MAX_PDF_BYTES) return NextResponse.json({ error: "The PDF is larger than 5 MB." }, { status: 400 });
      bytes = new Uint8Array(await file.arrayBuffer());
      source = `Imported from uploaded PDF "${file.name.slice(0, 80)}"`;
    } else {
      const body = await request.json().catch(() => null);
      if (body?.fromAbout !== true) return NextResponse.json({ error: "Send a PDF file or { fromAbout: true }" }, { status: 400 });
      const pdf = await fetchAboutResumePdf();
      if (!pdf) return NextResponse.json({ error: "No résumé PDF found on the About page." }, { status: 404 });
      bytes = pdf.bytes; sourcePdfUrl = pdf.url; source = "Imported from the About page résumé";
    }

    const draft = parseResumeText(await readPdfText(bytes));
    const data = { draft: draft as unknown as Prisma.InputJsonValue, sourcePdfUrl };
    const existing = await getResumeRow();
    const resume = existing
      ? await prisma.webResume.update({ where: { id: existing.id }, data })
      : await prisma.webResume.create({ data });
    await saveRevision("resume", resume.id, { draft, keywords: resume.keywords }, source);
    return NextResponse.json({ draft, sourcePdfUrl });
  } catch (error) {
    if (error instanceof PdfError) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Résumé import error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
