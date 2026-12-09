import { NextResponse } from "next/server";

import { linkedinSearchAvailable, searchLinkedIn } from "@/lib/server/linkedin-search";
import { currentUser } from "@/lib/server/session";

export const runtime = "nodejs";
// The search can take several seconds.
export const maxDuration = 30;

// Each lookup is a paid search, so one address only gets a handful.
const hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length <= 12;
}

/** POST { name, gradYear, major } → { available, results } */
export async function POST(request: Request) {
  if (!(await currentUser())) return NextResponse.json({ available: false, results: [] }, { status: 401 });
  if (!linkedinSearchAvailable()) return NextResponse.json({ available: false, results: [] });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ available: true, results: [] }, { status: 429 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.slice(0, 80) : "";
  if (name.trim().split(/\s+/).length < 1 || !name.trim()) {
    return NextResponse.json({ available: true, results: [] });
  }
  try {
    const results = await searchLinkedIn({
      name,
      gradYear: typeof body.gradYear === "string" ? body.gradYear.slice(0, 20) : undefined,
      major: typeof body.major === "string" ? body.major.slice(0, 60) : undefined,
    });
    return NextResponse.json({ available: true, results });
  } catch {
    return NextResponse.json({ available: true, results: [] });
  }
}
