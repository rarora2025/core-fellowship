import { NextResponse } from "next/server";

import { SESSION_COOKIE, sessionCookie } from "@/lib/server/portal";

export const runtime = "nodejs";

/** "Not you? Sign out": forgets this browser's portal sign-in (their private link still works). */
export async function POST(request: Request) {
  const res = NextResponse.redirect(new URL("/", request.url), 303);
  res.cookies.set(SESSION_COOKIE, "", { ...sessionCookie, maxAge: 0 });
  return res;
}
