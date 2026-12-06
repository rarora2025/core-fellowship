import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

import { judgeInterest } from "@/lib/server/interest-ai";
import { currentUser } from "@/lib/server/session";

export const runtime = "nodejs";

/**
 * Top 1% interest, as the application asks it: what the AI makes of the
 * chain so far (see `judgeInterest`). Without a key, or when the AI gives
 * nothing, this answers { ai: false } and the page counts one level a step.
 */

// A small guard against someone hammering this from one address.
const hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length <= 20;
}

export async function POST(request: Request) {
  const none = NextResponse.json({ ai: false });
  // Signed-in applicants only, so nobody else can run up the AI bill.
  if (!(await currentUser())) return NextResponse.json({ ai: false }, { status: 401 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ ai: false }, { status: 429 });
  const body = (await request.json().catch(() => ({}))) as { chain?: unknown };
  try {
    const judged = await judgeInterest(body.chain);
    return judged ? NextResponse.json({ ai: true, ...judged }) : none;
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ ai: false }, { status: 429 });
    console.error("Interest AI failed", e instanceof Anthropic.APIError ? e.status : e);
    return none;
  }
}
