import { NextResponse } from "next/server";

import { BOARD_COOKIE, boardCookie } from "@/lib/server/board";
import { USER_COOKIE, userCookie } from "@/lib/server/session";

export const runtime = "nodejs";

/** Sign out: forgets this browser's Google sign-in and the board password, then goes home. */
export async function POST(request: Request) {
  const res = NextResponse.redirect(new URL("/", request.url), 303);
  res.cookies.set(USER_COOKIE, "", { ...userCookie, maxAge: 0 });
  res.cookies.set(BOARD_COOKIE, "", { ...boardCookie, maxAge: 0 });
  return res;
}
