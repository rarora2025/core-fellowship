import { NextResponse } from "next/server";

import { sessionFor, SignInError, USER_COOKIE, userCookie, userFromEmail } from "@/lib/server/session";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";

// A small guard against someone trying address after address from one place.
const hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length <= 10;
}

/**
 * POST { email } → starts an application with a typed Columbia or Barnard
 * email, no Google. For now, while Google sign-in isn't the only way in.
 * It only ever starts a new application: an email that has already applied
 * has to come back through Google, which proves whose it is.
 */
export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ ok: false, error: "Too many tries. Wait a few minutes." }, { status: 429 });
  const { email } = (await request.json().catch(() => ({}))) as { email?: unknown };
  try {
    const user = userFromEmail(typeof email === "string" ? email : "");
    if (await store.applicationIdForEmail(user.email)) {
      return NextResponse.json({ ok: false, error: "That email has already applied. Use Continue with Google to open your portal." }, { status: 409 });
    }
    const value = sessionFor(user);
    if (!value) return NextResponse.json({ ok: false, error: "Sign-in isn't set up on this site yet." }, { status: 503 });
    const res = NextResponse.json({ ok: true, next: "/apply/student" });
    res.cookies.set(USER_COOKIE, value, userCookie);
    return res;
  } catch (e) {
    if (e instanceof SignInError) return NextResponse.json({ ok: false, error: e.message }, { status: 400 });
    console.error("Email start failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "That didn't work. Try again." }, { status: 500 });
  }
}
