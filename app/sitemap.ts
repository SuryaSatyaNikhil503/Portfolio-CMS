// Rendered on every request, so a post you publish appears in the sitemap immediately (it used to be frozen at deploy time).
export const dynamic = "force-dynamic";

import { MetadataRoute } from "next";
import prisma from "@/lib/prisma";
import { getPublishedHire, getPublishedResume } from "@/lib/career/store";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://suryasatyanikhil.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/skills`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/experience`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/projects`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/blogs`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
  ];

  let blogPages: MetadataRoute.Sitemap = [];
  let projectPages: MetadataRoute.Sitemap = [];

  try {
    const blogs = await prisma.blog.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    });
    blogPages = blogs.map((blog) => ({
      url: `${siteUrl}/blogs/${blog.slug}`,
      lastModified: blog.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

    const projects = await prisma.project.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
    });
    projectPages = projects.map((project) => ({
      url: `${siteUrl}/projects/${project.slug}`,
      lastModified: project.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    }));
  } catch {
    // If DB is unreachable, still return static pages
  }

  // Career pages appear only while published.
  const careerPages: MetadataRoute.Sitemap = [];
  const [hire, resume] = await Promise.all([getPublishedHire().catch(() => null), getPublishedResume().catch(() => null)]);
  if (hire) careerPages.push({ url: `${siteUrl}/hire`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 });
  if (resume) careerPages.push({ url: `${siteUrl}/resume`, lastModified: resume.updatedAt, changeFrequency: "monthly", priority: 0.8 });

  return [...staticPages, ...careerPages, ...blogPages, ...projectPages];
}
