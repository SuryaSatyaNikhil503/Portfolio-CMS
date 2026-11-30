import prisma from "@/lib/prisma";
import { buildRss } from "@/lib/rss";

export const dynamic = "force-dynamic";

const site = process.env.NEXT_PUBLIC_SITE_URL || "https://suryasatyanikhil.vercel.app";

/** RSS feed of published posts, for feed readers, daily.dev and cross-posting tools. */
export async function GET() {
  const posts = await prisma.blog.findMany({
    where: { published: true },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { title: true, slug: true, excerpt: true, createdAt: true, updatedAt: true, tags: true },
  }).catch(() => []);
  const xml = buildRss(posts, { site, title: "Surya Satya Nikhil Gadhavajula: Blog", description: "Articles on system design, backend engineering and practical AI." });
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600, s-maxage=600" } });
}
