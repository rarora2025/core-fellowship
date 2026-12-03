"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { easeOutSoft } from "@/components/motion/easing";
import { DEEP_CUT, KRILLION, interestDepth, interestLimits } from "@/content/profile";
import { levelByCount, mayMoveOn } from "@/lib/profile";
import { cn } from "@/lib/utils";

type Help = { fits: boolean; note: string; question: string; suggestions: string[] };

/**
 * "What's your top 1% interest?": one interest, then a step more specific,
 * and again (NFL → animation → Krillion). After each step the AI judges how
 * niche the whole thing is, says when a step doesn't really narrow the one
 * before, and asks a real next question with a few real suggestions. They
 * can't continue until it's a Deep cut; One in a Krillion is optional.
 * Without the AI, each step counts as one level.
 */
export function InterestDigger({
  value,
  level,
  onChange,
  onLevel,
  describedBy,
  invalid,
}: {
  value: string[];
  level: number;
  onChange: (chain: string[]) => void;
  onLevel: (level: number) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const [draft, setDraft] = React.useState("");
  const [help, setHelp] = React.useState<Help | null>(null);
  const [loading, setLoading] = React.useState(false);
  const aiOn = React.useRef(true);
  const setLevel = React.useRef(onLevel);
  setLevel.current = onLevel;
  const inputRef = React.useRef<HTMLInputElement>(null);

  const last = value[value.length - 1];
  const done = value.length >= interestLimits.steps || (value.length > 0 && level >= KRILLION);
  const canMoveOn = value.length > 0 && mayMoveOn(value.length, level);

  // Ask the AI about the chain whenever it changes.
  React.useEffect(() => {
    setHelp(null);
    if (!value.length) {
      setLevel.current(0);
      return;
    }
    if (!aiOn.current) {
      setLevel.current(levelByCount(value.length));
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch("/api/interest/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chain: value }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((b: { ai?: boolean; level?: number } & Partial<Help>) => {
        if (b.ai && typeof b.level === "number") {
          setLevel.current(b.level);
          setHelp({
            fits: b.fits !== false,
            note: b.note ?? "",
            question: b.question ?? "",
            suggestions: Array.isArray(b.suggestions) ? b.suggestions : [],
          });
        } else {
          aiOn.current = false;
          setLevel.current(levelByCount(value.length));
        }
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        setLevel.current(levelByCount(value.length));
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [value]);

  function add(text: string) {
    const t = text.replace(/\s+/g, " ").trim().slice(0, interestLimits.length);
    if (!t || done || value.some((v) => v.toLowerCase() === t.toLowerCase())) return;
    onChange([...value, t]);
    setDraft("");
    inputRef.current?.focus();
  }

  function removeLast() {
    const next = value.slice(0, -1);
    onLevel(Math.min(level, levelByCount(next.length)));
    onChange(next);
  }

  const question = help?.question || (value.length && !aiOn.current ? `Go one level deeper into ${last}.` : "");

  return (
    <div className="grid gap-4">
      {/* The chain so far, and how deep it goes */}
      {value.length > 0 && (
        <div>
          <ol className="flex flex-wrap items-center gap-1.5" aria-label="Your interest, broad to specific">
            <AnimatePresence initial={false}>
              {value.map((v, i) => (
                <motion.li
                  key={`${v}-${i}`}
                  layout
                  initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.3, ease: easeOutSoft }}
                  className="flex max-w-full items-center gap-1.5"
                >
                  {i > 0 && <ArrowRight className="size-3.5 text-subtle-foreground" aria-hidden="true" />}
                  <span
                    className={cn(
                      "inline-flex min-h-9 max-w-full items-center gap-1 rounded-[18px] py-1.5 pl-3.5 text-left text-[14px] leading-snug [overflow-wrap:anywhere]",
                      i === value.length - 1 ? "bg-cta pr-1.5 font-medium text-white" : "bg-cta/12 pr-3.5 text-brand-deep dark:bg-cta/20 dark:text-foreground"
                    )}
                  >
                    {v}
                    {i === value.length - 1 && (
                      <button
                        type="button"
                        onClick={removeLast}
                        aria-label={`Remove ${v}`}
                        className="grid size-6 shrink-0 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5" aria-live="polite">
            <div className="flex gap-1" aria-hidden="true">
              {interestDepth.map((d, i) => (
                <span
                  key={d}
                  className={cn(
                    "h-1.5 w-9 rounded-full transition-colors duration-500 sm:w-10",
                    i <= level ? (i === KRILLION ? "bg-brand-deep dark:bg-foreground" : "bg-cta") : i === KRILLION ? "bg-muted/60" : "bg-muted",
                    loading && "opacity-50"
                  )}
                />
              ))}
            </div>
            <span className={cn("text-[13px] font-medium text-brand-deep transition-opacity dark:text-foreground", loading && "opacity-50")}>
              {interestDepth[level]}
            </span>
            {!loading && (
              <span className={cn("text-[13px]", canMoveOn ? "text-muted-foreground" : invalid ? "text-destructive" : "text-muted-foreground")}>
                {level >= KRILLION
                  ? "That's about as niche as it gets."
                  : level >= DEEP_CUT
                    ? "Good to go. Or go one more for One in a Krillion."
                    : canMoveOn
                      ? "Good to go."
                      : "Not niche enough yet. Go deeper."}
              </span>
            )}
          </div>
        </div>
      )}

      {help && !help.fits && help.note && (
        <p className="rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-[14px] text-amber-900 dark:text-amber-200">{help.note}</p>
      )}

      {!done && (
        <div className="grid gap-3">
          {value.length > 0 &&
            (loading ? (
              <span className="h-5 w-3/4 animate-pulse rounded-full bg-muted" aria-label="Thinking of a next question" />
            ) : (
              question && <p className="text-[14.5px] font-medium">{question}</p>
            ))}

          {value.length > 0 && (loading || (help?.suggestions.length ?? 0) > 0) && (
            <div className="flex min-h-9 flex-wrap gap-2" aria-label="Suggestions">
              {loading
                ? Array.from({ length: 4 }, (_, i) => (
                    <span key={i} className="h-9 animate-pulse rounded-full bg-muted" style={{ width: 70 + ((i * 37) % 60) }} />
                  ))
                : help?.suggestions.map((s, i) => (
                    <motion.button
                      key={s}
                      type="button"
                      onClick={() => add(s)}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: easeOutSoft, delay: i * 0.05 }}
                      className="inline-flex h-9 items-center rounded-full border border-input px-3.5 text-[14px] text-muted-foreground transition-colors hover:border-cta/50 hover:text-foreground"
                    >
                      {s}
                    </motion.button>
                  ))}
            </div>
          )}

          <div className="flex gap-2">
            <Input
              ref={inputRef}
              id="answer"
              autoFocus
              aria-label={question || "Your top 1% interest"}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              value={draft}
              maxLength={interestLimits.length}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && draft.trim()) {
                  e.preventDefault();
                  e.stopPropagation();
                  add(draft);
                }
              }}
              placeholder={value.length ? "Or type it yourself" : "e.g. NFL, sneakers, Formula 1, chess openings"}
              className="h-11"
            />
            <button
              type="button"
              onClick={() => add(draft)}
              disabled={!draft.trim()}
              className="inline-flex h-11 shrink-0 items-center rounded-xl border border-input px-4 text-[14px] font-medium transition-colors hover:bg-muted disabled:opacity-40"
            >
              {value.length ? "Go deeper" : "Add"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
