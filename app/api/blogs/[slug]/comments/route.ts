export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// Commenter emails are private: they are stored for the admin only and never sent to the public.
const PUBLIC = { authorEmail: true } as const;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const blog = await prisma.blog.findUnique({ where: { slug }, select: { id: true } });
    if (!blog) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const comments = await prisma.comment.findMany({
      where: { blogId: blog.id, parentId: null, isApproved: true },
      omit: PUBLIC,
      include: {
        reactions: true,
        replies: {
          where: { isApproved: true },
          omit: PUBLIC,
          include: { reactions: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ comments });
  } catch (error) {
    console.error("Get comments error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = await request.json().catch(() => null);
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    const authorName = str(body?.authorName), authorEmail = str(body?.authorEmail), content = str(body?.content);
    const parentId = typeof body?.parentId === "string" && body.parentId ? body.parentId : null;

    if (!authorName?.trim() || !authorEmail?.trim() || !content?.trim()) {
      return NextResponse.json({ error: "Name, email, and content are required" }, { status: 400 });
    }
    if (!authorEmail.includes("@")) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }
    if (content.trim().length > 2000) {
      return NextResponse.json({ error: "Comment too long (max 2000 chars)" }, { status: 400 });
    }

    const blog = await prisma.blog.findUnique({ where: { slug }, select: { id: true } });
    if (!blog) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (authorName.trim().length > 100 || authorEmail.trim().length > 254) {
      return NextResponse.json({ error: "Name or email too long" }, { status: 400 });
    }
    // A reply must point at an approved top-level comment on this same post.
    if (parentId) {
      const parent = await prisma.comment.findFirst({ where: { id: parentId, blogId: blog.id, parentId: null, isApproved: true }, select: { id: true } });
      if (!parent) return NextResponse.json({ error: "Comment not found" }, { status: 400 });
    }

    const comment = await prisma.comment.create({
      data: {
        blogId: blog.id,
        authorName: authorName.trim(),
        authorEmail: authorEmail.toLowerCase().trim(),
        content: content.trim(),
        parentId,
      },
      omit: PUBLIC,
      include: { reactions: true, replies: { omit: PUBLIC } },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("Post comment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
