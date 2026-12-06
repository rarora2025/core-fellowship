import { NextResponse } from "next/server";

import { USER_COOKIE, userCookie } from "@/lib/server/session";

export const runtime = "nodejs";

/** "Not you? Sign out": forgets this browser's sign-in. */
export async function POST(request: Request) {
  const res = NextResponse.redirect(new URL("/", request.url), 303);
  res.cookies.set(USER_COOKIE, "", { ...userCookie, maxAge: 0 });
  return res;
}
