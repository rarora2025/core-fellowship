"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { DiamondShape } from "@/components/profile/diamond-card";
import { sideOrder, sides } from "@/content/profile";
import { RING, archetypeAt, archetypes, type ArchetypeKey, type Diamond } from "@/lib/archetype";
import {
  decisions,
  diamondFromShape,
  hasWriting,
  interviewPrompts,
  shapeForArchetype,
  startingShape,
  type InterviewNotes,
} from "@/lib/interview-notes";
import { cn } from "@/lib/utils";

/**
 * The pieces the board uses for interview notes, shared by an applicant's
 * panel and the full-screen interview page: the notes themselves, the
 * archetype with its "adjust after the interview" sliders, and the saving.
 */

type Saving = "" | "saving" | "saved" | "failed";

/** Interview notes as edited on this page. Each change is saved a moment after the typing stops. */
export function useNotes(initial: () => Record<string, InterviewNotes>) {
  const [notesBy, setNotesBy] =
    React.useState<Record<string, InterviewNotes>>(initial);
  const [saving, setSaving] = React.useState<Saving>("");
  // The AI is reading someone's notes (by applicant), and what it said if it couldn't.
  const [reading, setReading] = React.useState("");
  const [aiError, setAiError] = React.useState("");
  const latest = React.useRef(notesBy);
  latest.current = notesBy;
  const router = useRouter();
  // Something was saved while this was on screen: the board's other tabs are told on the way out.
  const saved = React.useRef(false);
  const waiting = React.useRef<
    Record<
      string,
      { timer: ReturnType<typeof setTimeout>; notes: InterviewNotes }
    >
  >({});
  const send = React.useCallback(
    (id: string, notes: InterviewNotes, keepalive = false) => {
      delete waiting.current[id];
      return fetch("/api/board/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, notes }),
        keepalive,
      })
        .then((r) => {
          if (r.ok) saved.current = true;
          setSaving(r.ok ? "saved" : "failed");
        })
        .catch(() => setSaving("failed"));
    },
    [],
  );
  const editNotes = React.useCallback(
    (id: string, notes: InterviewNotes) => {
      setNotesBy((all) => ({ ...all, [id]: notes }));
      setSaving("saving");
      clearTimeout(waiting.current[id]?.timer);
      waiting.current[id] = {
        notes,
        timer: setTimeout(() => void send(id, notes), 700),
      };
    },
    [send],
  );
  // Leaving the page with something unsaved: send it on the way out.
  React.useEffect(() => {
    const flush = () =>
      Object.entries(waiting.current).map(([id, w]) => {
        clearTimeout(w.timer);
        return send(id, w.notes, true);
      });
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      const sends = flush();
      // Pages the browser kept (the other tabs) are thrown away, so they show these notes.
      if (saved.current || sends.length) void Promise.allSettled(sends).then(() => router.refresh());
    };
  }, [send, router]);
  /**
   * The Save button: save now, then let the AI read the notes and move the
   * archetype. A shape one of you set by hand is left alone.
   */
  const save = React.useCallback(
    async (id: string, override?: InterviewNotes) => {
      clearTimeout(waiting.current[id]?.timer);
      const notes = override ?? latest.current[id];
      if (!notes) return;
      // Asked to hand the archetype back to the AI with nothing written: say so, and leave it as it is.
      if (override && !hasWriting(override)) {
        setAiError("Write some notes first, then the AI can read them.");
        return;
      }
      if (override) setNotesBy((all) => ({ ...all, [id]: override }));
      setAiError("");
      setSaving("saving");
      await send(id, notes);
      if (notes.shapeBy === "you" || !hasWriting(notes)) return;
      setReading(id);
      try {
        const r = await fetch("/api/board/archetype", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, notes }),
        });
        const b = (await r.json().catch(() => ({}))) as {
          read?: { shape: InterviewNotes["shape"]; reason: string } | null;
          error?: string;
        };
        if (!r.ok || !b.read) {
          setAiError(b.error ?? "The AI couldn't read the notes just now. Your notes are saved.");
          return;
        }
        // Whatever was typed while it was reading is kept; only the shape changes.
        const now = latest.current[id] ?? notes;
        if (now.shapeBy === "you") return;
        const next: InterviewNotes = b.read.shape
          ? {
              ...now,
              shape: b.read.shape,
              shapeBy: "ai",
              reason: b.read.reason,
              prev: now.shapeBy === "ai" && now.prev ? now.prev : { shape: now.shape, shapeBy: now.shape ? "you" : "" },
            }
          : { ...now, shape: null, shapeBy: "", reason: "", prev: null };
        setNotesBy((all) => ({ ...all, [id]: next }));
        if (!b.read.shape) setAiError(b.read.reason);
        await send(id, next);
      } catch {
        setAiError("The AI couldn't read the notes just now. Your notes are saved.");
      } finally {
        setReading("");
      }
    },
    [send],
  );
  return { notesBy, editNotes, saving, save, reading, aiError };
}

export const savingWords = (saving: Saving) =>
  saving === "saving"
    ? "Saving…"
    : saving === "saved"
      ? "Notes saved"
      : saving === "failed"
        ? "Couldn't save your notes"
        : "";

export function SavingPill({ saving }: { saving: Saving }) {
  if (!saving) return null;
  return (
    <p
      role="status"
      className={cn(
        "fixed bottom-4 right-4 z-[60] rounded-full px-3.5 py-1.5 text-[13px]",
        saving === "failed"
          ? "bg-destructive text-white"
          : "bg-foreground text-background",
      )}
    >
      {savingWords(saving)}
    </p>
  );
}

const noteBox =
  "w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-[14.5px] leading-relaxed outline-none transition-colors placeholder:text-subtle-foreground focus-visible:border-cta/60 focus-visible:ring-[3px] focus-visible:ring-ring/40";

/**
 * What the board writes during and after the interview: the call (Fellow or
 * not now), the three things every interview is for, free notes, and the
 * Granola summary. It saves by itself as you type.
 */
export function InterviewSection({
  notes,
  onNotes,
  ready,
  onSave,
  busy = "",
  compact = false,
}: {
  notes: InterviewNotes;
  onNotes: (n: InterviewNotes) => void;
  /** The Save button: saves now, and the AI then reads the notes into the archetype. */
  onSave: () => void;
  busy?: "" | "saving" | "reading";
  /** Shorter boxes, so the whole section fits a pop-up without scrolling. */
  compact?: boolean;
  ready: boolean;
}) {
  const set = <K extends keyof InterviewNotes>(
    key: K,
    value: InterviewNotes[K],
  ) => onNotes({ ...notes, [key]: value });
  if (!ready)
    return (
      <section className="grid gap-3">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Interview
        </h3>
        <p className="rounded-xl bg-muted/60 px-3.5 py-3 text-[14px] text-muted-foreground">
          Notes aren&apos;t switched on yet. Run{" "}
          <span className="font-medium text-foreground">
            supabase/interview-notes.sql
          </span>{" "}
          in Supabase once, then reload.
        </p>
      </section>
    );
  return (
    <section className={cn("grid", compact ? "gap-3" : "gap-4")}>
      <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        Interview notes
      </h3>
      {interviewPrompts.map(({ key, label, hint }) => (
        <label key={key} className="grid gap-1.5">
          <span className="text-[14px] font-medium">{label}</span>
          <textarea rows={compact ? 1 : 2}
            value={notes[key]}
            onChange={(e) => set(key, e.target.value)}
            placeholder={hint}
            className={noteBox}
          />
        </label>
      ))}
      <label className="grid gap-1.5">
        <span className="text-[14px] font-medium">Notes</span>
        <textarea rows={compact ? 3 : 5}
          value={notes.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Anything else worth remembering"
          className={noteBox}
        />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[14px] font-medium">Granola summary</span>
        <textarea rows={compact ? 2 : 3}
          value={notes.granola}
          onChange={(e) => set("granola", e.target.value)}
          placeholder="Paste the Granola notes or their link here after the interview"
          className={noteBox}
        />
      </label>
      <div className="grid gap-1.5">
        <span className="text-[14px] font-medium">After the interview</span>
        <div
          role="radiogroup"
          aria-label="Decision"
          className="flex flex-wrap gap-1.5"
        >
          {decisions.map((d) => {
            const on = notes.decision === d.key;
            return (
              <button
                key={d.key || "none"}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set("decision", d.key)}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-4 text-[14px] transition-colors",
                  on
                    ? d.key === "fellow"
                      ? "border-emerald-600 bg-emerald-600 font-medium text-white"
                      : "border-foreground bg-foreground font-medium text-background"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={onSave}
          disabled={!!busy}
          className="inline-flex h-11 items-center rounded-full bg-cta px-6 text-[15px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy === "saving" ? "Saving…" : busy === "reading" ? "Reading your notes…" : "Save notes"}
        </button>
        <p className="min-w-0 flex-1 text-[13px] text-muted-foreground">
          {notes.shapeBy === "you"
            ? "Saves your notes. The archetype stays as you set it."
            : "Saves your notes, then the AI reads them and updates the archetype."}
        </p>
      </div>
    </section>
  );
}

/**
 * Their archetype. After the interview it follows the notes (the AI reads
 * them on Save) or whatever one of you sets by hand, with how they applied
 * dashed behind it. Pick an archetype by name, or fine-tune the strengths.
 */
export function ArchetypeBlock({
  applied,
  notes,
  onNotes,
  ready,
  size = 300,
  stacked = false,
  onAskAi,
  reading = false,
  aiError = "",
}: {
  applied: Diamond | null;
  notes: InterviewNotes;
  onNotes: (n: InterviewNotes) => void;
  ready: boolean;
  size?: number;
  /** Put the words under the diamond (for a narrow column). */
  stacked?: boolean;
  /** Hand the archetype back to the AI: it reads the notes again. */
  onAskAi?: () => void;
  reading?: boolean;
  aiError?: string;
}) {
  const [changing, setChanging] = React.useState(false);
  // The interview's own diamond, once the AI or one of you has set the strengths.
  const read = notes.shape ? diamondFromShape(notes.shape) : null;
  const shown = read ?? applied;
  if (!shown) return null;
  const byHand = (shape: NonNullable<InterviewNotes["shape"]>) => onNotes({ ...notes, shape, shapeBy: "you", reason: "", prev: null });
  // Back to how it stood before the AI changed it, and kept there: saving notes won't change it again.
  const revert = () => {
    const was = notes.prev?.shape ?? applied?.shape ?? null;
    onNotes({ ...notes, shape: was, shapeBy: was ? "you" : "", reason: "", prev: null });
  };
  const ALL: ArchetypeKey[] = [...RING, "allrounder"];
  return (
    <section className="grid gap-3">
      <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Archetype</h3>
      <div className={cn("grid items-center gap-x-8 gap-y-4", !stacked && "sm:grid-cols-[300px_1fr]")}>
        <DiamondShape diamond={shown} ghost={read ? applied : null} size={size} />
        <div className="min-w-0">
          <p className="text-[20px] font-semibold tracking-[-0.01em] text-foreground">{archetypes[shown.archetype].name}</p>
          <p className="mt-1 text-[14px] text-muted-foreground">{archetypes[shown.archetype].line}</p>
          {reading ? (
            <p className="mt-2 text-[13.5px] text-muted-foreground">The AI is reading your notes…</p>
          ) : read ? (
            <p className="mt-2 text-[13.5px] text-muted-foreground">
              {notes.shapeBy === "ai" ? (
                <>
                  <span className="font-medium text-foreground">Read from your notes by AI.</span> {notes.reason}
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">Set by hand,</span> so saving notes won&apos;t change it.
                </>
              )}{" "}
              {applied && (
                <>
                  Applied as <span className="font-medium text-foreground">{archetypes[applied.archetype].name}</span> (dashed).
                </>
              )}
            </p>
          ) : (
            aiError && <p className="mt-2 text-[13.5px] text-muted-foreground">{aiError}</p>
          )}
          {read && !reading && aiError && <p className="mt-2 text-[13.5px] text-muted-foreground">{aiError}</p>}
          {!read && !reading && applied?.mismatch && applied.skills && (
            <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-[13.5px] text-amber-800 dark:text-amber-200">
              Placed themselves as a {archetypes[archetypeAt(applied.place)].name}, but their skills read more like a{" "}
              {archetypes[archetypeAt(applied.skills)].name}. Worth asking about.
            </p>
          )}
          {ready && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setChanging((v) => !v)}
                aria-expanded={changing}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-3.5 text-[13.5px] transition-colors hover:bg-muted"
              >
                {changing ? "Done" : "Change archetype"}
              </button>
              {notes.shapeBy === "ai" && !reading && (
                <button
                  type="button"
                  onClick={revert}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-3.5 text-[13.5px] transition-colors hover:bg-muted"
                >
                  Revert
                </button>
              )}
              {/* A hand-set archetype shuts the AI out, so the way back is right here, not tucked away. */}
              {onAskAi && notes.shapeBy === "you" && !reading && (
                <button
                  type="button"
                  onClick={onAskAi}
                  className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-violet-600 px-3.5 text-[13.5px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  Let the AI read the notes
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {changing && (
        <div className="grid gap-4 rounded-2xl bg-muted/50 p-4">
          <div className="grid gap-2">
            <p className="text-[13.5px] font-medium">Pick one</p>
            <div role="radiogroup" aria-label="Archetype" className="flex flex-wrap gap-1.5">
              {ALL.map((k) => {
                const on = !!read && read.archetype === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => byHand(shapeForArchetype(k))}
                    className={cn(
                      "inline-flex h-9 items-center rounded-full border px-3.5 text-[13.5px] transition-colors",
                      on ? "border-violet-600 bg-violet-600 font-medium text-white" : "border-border bg-background text-foreground hover:bg-muted",
                    )}
                  >
                    {archetypes[k].name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid gap-3">
            <p className="text-[13.5px] font-medium">Or fine-tune each strength</p>
            {sideOrder.map((side) => {
              const now = (notes.shape ?? startingShape(applied))[side];
              return (
                <label key={side} className="grid grid-cols-[92px_1fr_32px] items-center gap-3 text-[14px]">
                  <span>{sides[side].label}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round(now * 100)}
                    onChange={(e) => byHand({ ...(notes.shape ?? startingShape(applied)), [side]: Number(e.target.value) / 100 })}
                    className="h-6 w-full cursor-pointer accent-violet-600"
                  />
                  <span className="text-right tabular-nums text-muted-foreground">{Math.round(now * 100)}</span>
                </label>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13.5px]">
            {notes.shape && (
              <button
                type="button"
                onClick={() => onNotes({ ...notes, shape: null, shapeBy: "", reason: "", prev: null })}
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Back to how they applied
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
