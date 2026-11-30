import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { redirect } from "next/navigation";
import prisma from "./prisma";

const TOKEN_NAME = "portfolio_token";
const TOKEN_TTL_SECONDS = 60 * 60 * 24; // 1 day: a stolen cookie stops working sooner
const JWT_ALG = "HS256" as const;

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET environment variable is not defined");
  return secret;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, getJwtSecret(), { algorithm: JWT_ALG, expiresIn: TOKEN_TTL_SECONDS });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    // Pin the algorithm so a token signed any other way (or with "none") is always rejected.
    return jwt.verify(token, getJwtSecret(), { algorithms: [JWT_ALG] }) as JWTPayload;
  } catch {
    return null;
  }
}

export async function setAuthCookie(payload: JWTPayload): Promise<void> {
  const token = signToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(TOKEN_NAME, token, {
    httpOnly: true, // page JavaScript (and any injected script) can never read it
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "strict", // never sent on requests started by another site (CSRF)
    maxAge: TOKEN_TTL_SECONDS,
    path: "/",
    priority: "high",
  });
}

export async function removeAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(TOKEN_NAME);
}

export async function getAuthUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  // A signed token is not enough on its own: the account must still exist and be an admin.
  const user = await prisma.user.findUnique({ where: { id: payload.userId }, select: { role: true } });
  return user?.role === "admin" ? payload : null;
}

/**
 * Guard for server-rendered admin pages. Middleware only checks the token's signature and expiry;
 * this also confirms the account still exists and is an admin, so deleting or demoting the user
 * revokes page access immediately. Called in each page (not the layout), because Next.js can skip
 * re-rendering a layout on client-side navigation.
 */
export async function requireAdminPage(): Promise<JWTPayload> {
  const user = await getAuthUser();
  // "expired" tells middleware to clear the cookie instead of bouncing back to /admin (no redirect loop).
  if (!user) redirect("/admin/login?expired=1");
  return user;
}

export async function requireAuth(
  request: NextRequest
): Promise<JWTPayload | NextResponse> {
  const token = request.cookies.get(TOKEN_NAME)?.value;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
  });
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return payload;
}
