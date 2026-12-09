import { NextResponse } from "next/server";

import { sanitizeNotes } from "@/lib/interview-notes";
import { onBoard } from "@/lib/server/board";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";

/** Save the board's interview notes for one applicant. Board only. */
export async function POST(request: Request) {
  if (!(await onBoard())) return NextResponse.json({ ok: false, error: "Sign in to the board first." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { id?: unknown; notes?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";
  if (!(await store.getApplication(id))) return NextResponse.json({ ok: false, error: "No such applicant." }, { status: 404 });
  try {
    const notes = sanitizeNotes(body?.notes);
    await store.saveNotes(id, notes);
    return NextResponse.json({ ok: true, notes });
  } catch (e) {
    console.error("Interview notes not saved", e instanceof Error ? e.message : e);
    return NextResponse.json({ ok: false, error: "Couldn't save. Has interview-notes.sql been run in Supabase?" }, { status: 500 });
  }
}
