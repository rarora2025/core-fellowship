import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

import { sanitizeNotes } from "@/lib/interview-notes";
import { sanitizeProfile } from "@/lib/profile";
import { onBoard } from "@/lib/server/board";
import { aiReady, readArchetype } from "@/lib/server/interview-ai";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";
export const maxDuration = 60;

/** The AI's read of one applicant's interview notes: the four strengths, and why. Board only. It saves nothing. */
export async function POST(request: Request) {
  if (!(await onBoard())) return NextResponse.json({ ok: false, error: "Sign in to the board first." }, { status: 401 });
  if (!aiReady()) return NextResponse.json({ ok: false, error: "The AI isn't set up here, so the archetype stays as it is." }, { status: 503 });
  const body = (await request.json().catch(() => null)) as { id?: unknown; notes?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";
  if (!(await store.getApplication(id))) return NextResponse.json({ ok: false, error: "No such applicant." }, { status: 404 });
  try {
    const applied = sanitizeProfile(await store.readProfile(id)).diamond?.shape ?? null;
    const read = await readArchetype(sanitizeNotes(body?.notes), applied);
    return NextResponse.json({ ok: true, read });
  } catch (e) {
    console.error("Archetype not read", e instanceof Anthropic.APIError ? e.status : e);
    return NextResponse.json({ ok: false, error: "The AI couldn't read the notes just now. Your notes are saved." }, { status: 502 });
  }
}
