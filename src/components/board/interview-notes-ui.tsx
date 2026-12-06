"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { DiamondShape } from "@/components/profile/diamond-card";
import { sideOrder, sides } from "@/content/profile";
import { archetypeAt, archetypes, type Diamond } from "@/lib/archetype";
import {
  decisions,
  diamondFromShape,
  interviewPrompts,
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
  return { notesBy, editNotes, saving };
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
        "fixed bottom-4 right-4 z-[60] rounded-full px-3.5 py-1.5 text-[13px] shadow-lg",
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
}: {
  notes: InterviewNotes;
  onNotes: (n: InterviewNotes) => void;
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
    <section className="grid gap-4">
      <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        Interview notes
      </h3>
      {interviewPrompts.map(({ key, label, hint }) => (
        <label key={key} className="grid gap-1.5">
          <span className="text-[14px] font-medium">{label}</span>
          <textarea
            rows={2}
            value={notes[key]}
            onChange={(e) => set(key, e.target.value)}
            placeholder={hint}
            className={noteBox}
          />
        </label>
      ))}
      <label className="grid gap-1.5">
        <span className="text-[14px] font-medium">Notes</span>
        <textarea
          rows={5}
          value={notes.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Anything else worth remembering"
          className={noteBox}
        />
      </label>
      <label className="grid gap-1.5">
        <span className="text-[14px] font-medium">Granola summary</span>
        <textarea
          rows={3}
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
    </section>
  );
}

/**
 * Their archetype. Once someone adjusts the four strengths after the
 * interview, it shows that read, with how they applied dashed behind it.
 */
export function ArchetypeBlock({
  applied,
  notes,
  onNotes,
  ready,
  size = 300,
  stacked = false,
}: {
  applied: Diamond | null;
  notes: InterviewNotes;
  onNotes: (n: InterviewNotes) => void;
  ready: boolean;
  size?: number;
  /** Put the words under the diamond (for a narrow column). */
  stacked?: boolean;
}) {
  const [adjusting, setAdjusting] = React.useState(false);
  // The interview's own diamond, once someone has adjusted the strengths.
  const read = notes.shape ? diamondFromShape(notes.shape) : null;
  const shown = read ?? applied;
  if (!shown) return null;
  return (
    <section className="grid gap-3">
      <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        Archetype
      </h3>
      <div className={cn("grid items-center gap-x-8 gap-y-4", !stacked && "sm:grid-cols-[300px_1fr]")}>
        <DiamondShape
          diamond={shown}
          ghost={read ? applied : null}
          size={size}
        />
        <div className="min-w-0">
          <p className="text-[20px] font-semibold tracking-[-0.01em] text-foreground">
            {archetypes[shown.archetype].name}
          </p>
          <p className="mt-1 text-[14px] text-muted-foreground">
            {archetypes[shown.archetype].line}
          </p>
          {read && (
            <p className="mt-2 text-[13.5px] text-muted-foreground">
              Your read from the interview.{" "}
              {applied && (
                <>
                  Applied as{" "}
                  <span className="font-medium text-foreground">
                    {archetypes[applied.archetype].name}
                  </span>{" "}
                  (dashed).
                </>
              )}
            </p>
          )}
          {!read && applied?.mismatch && applied.skills && (
            <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-[13.5px] text-amber-800 dark:text-amber-200">
              Placed themselves as a{" "}
              {archetypes[archetypeAt(applied.place)].name}, but their skills
              read more like a {archetypes[archetypeAt(applied.skills)].name}.
              Worth asking about.
            </p>
          )}
          {ready && (
            <button
              type="button"
              onClick={() => setAdjusting((v) => !v)}
              aria-expanded={adjusting}
              className="mt-3 inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-border px-3.5 text-[13.5px] transition-colors hover:bg-muted"
            >
              {adjusting
                ? "Done adjusting"
                : read
                  ? "Adjust your read"
                  : "Adjust after the interview"}
            </button>
          )}
        </div>
      </div>
      {adjusting && (
        <div className="grid gap-3 rounded-2xl bg-muted/50 p-4">
          <p className="text-[13.5px] text-muted-foreground">
            Set each one to what you saw. There&apos;s no score: this only moves
            their archetype.
          </p>
          {sideOrder.map((side) => {
            const now = (notes.shape ?? startingShape(applied))[side];
            return (
              <label
                key={side}
                className="grid grid-cols-[92px_1fr_32px] items-center gap-3 text-[14px]"
              >
                <span>{sides[side].label}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(now * 100)}
                  onChange={(e) =>
                    onNotes({
                      ...notes,
                      shape: {
                        ...(notes.shape ?? startingShape(applied)),
                        [side]: Number(e.target.value) / 100,
                      },
                    })
                  }
                  className="h-6 w-full cursor-pointer accent-violet-600"
                />
                <span className="text-right tabular-nums text-muted-foreground">
                  {Math.round(now * 100)}
                </span>
              </label>
            );
          })}
          {notes.shape && (
            <button
              type="button"
              onClick={() => onNotes({ ...notes, shape: null })}
              className="justify-self-start text-[13.5px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Back to how they applied
            </button>
          )}
        </div>
      )}
    </section>
  );
}
