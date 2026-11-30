export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { setAuthCookie } from "@/lib/auth";

// Compared against when the email is unknown, so a wrong email takes as long as a wrong password
// and response timing cannot reveal whether an account exists. (Cost 12, same as scripts/seed-admin.ts;
// the hash of a random throwaway string nobody knows.)
const DUMMY_HASH = "$2b$12$6kw8kRcqow5pbHU4qsO3uerRZaZyWovPSb1BwlObRCTHYdi6iJsVm";

// Slows password guessing. In memory and per server instance, so it is a first line of defence and not a
// replacement for a platform firewall rate limit. Keyed by email; it never stores IP addresses.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60_000;
const failures = new Map<string, { n: number; t: number }>();
function locked(key: string): boolean {
  const f = failures.get(key);
  if (!f) return false;
  if (Date.now() - f.t > WINDOW_MS) { failures.delete(key); return false; }
  return f.n >= MAX_FAILURES;
}
function recordFailure(key: string) {
  const now = Date.now();
  const f = failures.get(key);
  if (!f || now - f.t > WINDOW_MS) failures.set(key, { n: 1, t: now });
  else f.n++;
  if (failures.size > 5000) {
    // Prune instead of clearing, so spraying junk emails can't reset the counter for a real account.
    for (const [k, v] of failures) if (now - v.t > WINDOW_MS) failures.delete(k);
    // Still full: drop one-off misses (what a spray produces) and keep emails with repeated failures.
    for (const [k, v] of failures) { if (failures.size <= 5000) break; if (k !== key && v.n <= 1) failures.delete(k); }
  }
}

const noStore = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: noStore });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password || email.length > 254 || password.length > 256) {
      return fail("Email and password are required", 400);
    }
    if (locked(email)) return fail("Too many attempts. Try again in 15 minutes.", 429);

    const user = await prisma.user.findUnique({ where: { email } });
    const isMatch = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
    if (!user || !isMatch || user.role !== "admin") {
      recordFailure(email);
      return fail("Invalid credentials", 401);
    }
    failures.delete(email);

    // The session token travels only in the HttpOnly Set-Cookie header. It is never put in the
    // response body, so page JavaScript (including any injected script) cannot read it.
    await setAuthCookie({ userId: user.id, email: user.email, role: user.role });

    return NextResponse.json({ success: true }, { headers: noStore });
  } catch (error) {
    console.error("Login error:", error instanceof Error ? error.message : "unknown");
    return fail("Internal server error", 500);
  }
}
