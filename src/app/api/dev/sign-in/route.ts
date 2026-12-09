import { NextResponse } from "next/server";

import { isSchoolEmail } from "@/lib/applications/student";
import { developerAccess } from "@/lib/server/board";
import { sessionFor, USER_COOKIE, userCookie } from "@/lib/server/session";

export const runtime = "nodejs";

/**
 * For whoever is building the site: sign in as a student without Google, to
 * try the application and the portal. It only answers on `npm run dev`
 * opened as localhost (the same rule that leaves the board open there); on
 * the live site it is a 404, like any address that doesn't exist.
 *
 * POST { email, name? }
 */
export async function POST(request: Request) {
  if (!(await developerAccess())) return new NextResponse(null, { status: 404 });
  const { email, name } = (await request.json().catch(() => ({}))) as { email?: unknown; name?: unknown };
  if (typeof email !== "string" || !isSchoolEmail(email)) return NextResponse.json({ ok: false, error: "A Columbia or Barnard address." }, { status: 400 });
  const value = sessionFor({ email: email.trim().toLowerCase(), name: typeof name === "string" ? name.slice(0, 120) : "", verified: true });
  if (!value) return NextResponse.json({ ok: false }, { status: 503 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(USER_COOKIE, value, userCookie);
  return res;
}
