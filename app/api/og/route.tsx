import { ImageResponse } from "next/og";
import prisma from "@/lib/prisma";
import { getPublishedHire, getPublishedResume } from "@/lib/career/store";

export const dynamic = "force-dynamic";

const INK = "#0d1220", COBALT = "#2f4bff", CORAL = "#ff5a36", BG = "#e8ecf4";

/** 1200×630 share images: ?type=blog&slug=…, ?type=resume, ?type=hire. Only published content is drawn. */
export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const type = sp.get("type");
  let kicker = "Surya Satya Nikhil Gadhavajula", title = "Software Developer", foot = "";

  if (type === "blog") {
    const slug = sp.get("slug") ?? "";
    const b = await prisma.blog.findFirst({ where: { slug, published: true }, select: { title: true, readingTime: true, tags: true } }).catch(() => null);
    if (!b) return new Response("Not found", { status: 404 });
    kicker = "Blog"; title = b.title; foot = [b.readingTime, ...b.tags.slice(0, 3)].filter(Boolean).join("  ·  ");
  } else if (type === "resume") {
    const r = await getPublishedResume();
    if (!r) return new Response("Not found", { status: 404 });
    kicker = "Résumé"; title = r.data.name; foot = r.data.headline;
  } else if (type === "hire") {
    const h = await getPublishedHire();
    if (!h) return new Response("Not found", { status: 404 });
    kicker = "Open to new roles"; title = h.roles.join(" · "); foot = `${h.currentCity}${h.relocateTo.length ? ` → ${h.relocateTo.join(", ")}` : ""}  ·  ${h.noticeDays}-day notice`;
  } else {
    return new Response("Unknown type", { status: 400 });
  }

  const size = title.length > 70 ? 54 : title.length > 40 ? 66 : 80;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG, padding: 48 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", background: "#fff", border: `6px solid ${INK}`, borderRadius: 12, boxShadow: `14px 14px 0 ${COBALT}`, padding: "44px 52px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, color: INK, fontWeight: 700 }}>
            <span>{kicker}</span>
            <span style={{ color: CORAL, border: `4px solid ${CORAL}`, borderRadius: 8, padding: "4px 14px", fontSize: 26 }}>suryasatyanikhil</span>
          </div>
          <div style={{ display: "flex", fontSize: size, lineHeight: 1.08, fontWeight: 800, color: INK, letterSpacing: -2 }}>{title.slice(0, 140)}</div>
          <div style={{ display: "flex", fontSize: 28, color: "#4b5672" }}>{foot.slice(0, 120)}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
