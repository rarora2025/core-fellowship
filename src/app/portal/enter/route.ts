import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** The old private links. Signing in is with Google now, so they lead to the portal, which asks for that. */
export async function GET(request: Request) {
  return NextResponse.redirect(new URL("/portal", request.url));
}
