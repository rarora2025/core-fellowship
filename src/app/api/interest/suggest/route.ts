import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

import { interestLimits } from "@/content/profile";

export const runtime = "nodejs";

/**
 * Top 1% interest: given what a student has typed so far
 * (["NFL", "animation"]), suggest a few narrower next steps
 * ("Krillion", "play-breakdown videos"…). Only the interest words are
 * sent to Claude, never a name, email or anything else about the student.
 *
 * Needs ANTHROPIC_API_KEY. Without it this answers with no suggestions,
 * and the student just types each step themselves.
 */

const SYSTEM = `You help a college student pin down the most specific version of something they love, for a short application.
You get the chain so far, from broad to specific (for example: NFL → animation).
Suggest 4 next steps that are one level more specific than the last item: real, concrete things that exist (a niche, a style, a creator, a scene, a technique, a community).
Each suggestion is 1 to 4 words, no punctuation at the end, no emoji, no repeats of the chain, and they should be clearly different from each other.
If the chain is already a deep cut (very niche), still offer 4 even more specific angles.
Never ask about or mention the student. If the input isn't an interest, return an empty list.`;

const SCHEMA = {
  type: "object",
  properties: {
    suggestions: { type: "array", items: { type: "string" }, maxItems: 5 },
  },
  required: ["suggestions"],
  additionalProperties: false,
};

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

let client: Anthropic | null = null;

export async function POST(request: Request) {
  const none = NextResponse.json({ suggestions: [] });
  if (!process.env.ANTHROPIC_API_KEY) return none;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowed(ip)) return NextResponse.json({ suggestions: [] }, { status: 429 });

  const body = (await request.json().catch(() => ({}))) as { chain?: unknown };
  const chain = Array.isArray(body.chain)
    ? body.chain
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.replace(/\s+/g, " ").trim().slice(0, interestLimits.length))
        .filter(Boolean)
        .slice(0, interestLimits.steps)
    : [];
  if (!chain.length) return none;

  client ??= new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 1024,
      // If the model declines, Anthropic retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `Chain so far: ${chain.join(" → ")}` }],
    });
    if (response.stop_reason === "refusal") return none;
    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return none;
    const parsed = JSON.parse(text.text) as { suggestions?: unknown };
    const seen = new Set(chain.map((c) => c.toLowerCase()));
    const suggestions = (Array.isArray(parsed.suggestions) ? parsed.suggestions : [])
      .filter((s): s is string => typeof s === "string")
      .map((s) => s.replace(/\s+/g, " ").trim().slice(0, interestLimits.length))
      .filter((s) => s && !seen.has(s.toLowerCase()))
      .slice(0, 4);
    return NextResponse.json({ suggestions });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return NextResponse.json({ suggestions: [] }, { status: 429 });
    console.error("Interest suggestions failed", e instanceof Anthropic.APIError ? e.status : e);
    return none;
  }
}
