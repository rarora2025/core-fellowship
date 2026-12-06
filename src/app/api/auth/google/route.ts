import { NextResponse } from "next/server";

import { isBoardEmail, sessionFor, SignInError, USER_COOKIE, userCookie, userFromGoogle } from "@/lib/server/session";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";

/**
 * POST { credential } (the pass Google gave the browser) → signs them in and
 * says where to go next: the board for the people who run it, their portal
 * if they've applied, otherwise the application. DELETE → signs out.
 */
export async function POST(request: Request) {
  const { credential } = (await request.json().catch(() => ({}))) as { credential?: unknown };
  if (typeof credential !== "string" || credential.length > 5000) {
    return NextResponse.json({ ok: false, error: "That sign-in didn't work. Try again." }, { status: 400 });
  }
  try {
    const user = await userFromGoogle(credential);
    const value = sessionFor(user);
    if (!value) return NextResponse.json({ ok: false, error: "Sign-in isn't set up on this site yet." }, { status: 503 });
    const board = isBoardEmail(user.email);
    const applied = !!(await store.applicationIdForEmail(user.email));
    const res = NextResponse.json({ ok: true, board, next: board ? "/board" : applied ? "/portal" : "/apply/student" });
    res.cookies.set(USER_COOKIE, value, userCookie);
    return res;
  } catch (e) {
    if (e instanceof SignInError) return NextResponse.json({ ok: false, error: e.message }, { status: 401 });
    console.error("Google sign-in failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "Couldn't reach Google just now. Try again." }, { status: 502 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE, "", { ...userCookie, maxAge: 0 });
  return res;
}
