"use client";

import * as React from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Check, CornerDownRight, Lock, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { easeOutSoft } from "@/components/motion/easing";
import { DEEP_CUT, TOP_LEVEL, interestDepth, interestLimits } from "@/content/profile";
import { levelByCount, mayMoveOn } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { isTouch } from "@/lib/touch";

type Help = { fits: boolean; note: string; question: string; suggestions: string[] };

/**
 * "What's your top 1% interest?": one interest, then a step more specific,
 * and again, played a little like a game. After each step the AI judges how
 * niche the whole thing is (the word rolls over and the meter fills), says
 * when a step doesn't really narrow the one before, and asks a real next
 * question with a few real suggestions. Without the AI, each step counts as
 * one level.
 *
 * The question has its own buttons, so nobody takes "Continue" for "keep what
 * I typed": until Deep cut there is one, Go deeper, which adds what is typed.
 * At Deep cut it splits in two, one to go on for One of one and one to
 * continue. Once there is nothing deeper to go, only Continue is left.
 */
export type InterestFooter = {
  /** What the form's own button would say here ("Continue", "Save"). */
  label: React.ReactNode;
  busy?: boolean;
  /** The form's error line, kept above the buttons. */
  error?: React.ReactNode;
};

export function InterestDigger({
  value,
  level,
  title,
  onChange,
  onLevel,
  onTitle,
  describedBy,
  invalid,
  footer,
}: {
  value: string[];
  level: number;
  /** The AI's one clean line for the whole interest, shown back to them. */
  title: string;
  onChange: (chain: string[]) => void;
  onLevel: (level: number) => void;
  /** The AI's one clean line for the whole interest ("" when the steps change, until it answers). */
  onTitle: (title: string) => void;
  describedBy?: string;
  invalid?: boolean;
  /** The form's Continue button, drawn here beside Go deeper. Without it the form keeps its own button. */
  footer?: InterestFooter;
}) {
  const reduce = !!useReducedMotion();
  const [draft, setDraft] = React.useState("");
  const [help, setHelp] = React.useState<Help | null>(null);
  const [loading, setLoading] = React.useState(false);
  const aiOn = React.useRef(true);
  const setLevel = React.useRef(onLevel);
  setLevel.current = onLevel;
  const setTitle = React.useRef(onTitle);
  setTitle.current = onTitle;
  const inputRef = React.useRef<HTMLInputElement>(null);

  const last = value[value.length - 1];
  const done = value.length >= interestLimits.steps || (value.length > 0 && level >= TOP_LEVEL);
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
      .then((b: { ai?: boolean; level?: number; headline?: string } & Partial<Help>) => {
        if (b.ai && typeof b.level === "number") {
          setLevel.current(b.level);
          setTitle.current(typeof b.headline === "string" ? b.headline : "");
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

  // The game feel: a ring when they go a level deeper, a shake when a step goes sideways.
  const shake = useAnimationControls();
  const [burst, setBurst] = React.useState(0);
  const lastLevel = React.useRef(level);
  React.useEffect(() => {
    if (level > lastLevel.current && value.length) setBurst((b) => b + 1);
    lastLevel.current = level;
  }, [level, value.length]);
  React.useEffect(() => {
    if (help && !help.fits && !reduce) void shake.start({ x: [0, -7, 7, -4, 4, 0], transition: { duration: 0.4 } });
  }, [help, reduce, shake]);

  function add(text: string) {
    const t = text.replace(/\s+/g, " ").trim().slice(0, interestLimits.length);
    if (!t || done || value.some((v) => v.toLowerCase() === t.toLowerCase())) return;
    onTitle("");
    onChange([...value, t]);
    setDraft("");
    inputRef.current?.focus();
  }

  function removeLast() {
    const next = value.slice(0, -1);
    onLevel(Math.min(level, levelByCount(next.length)));
    onTitle("");
    onChange(next);
  }

  const question = help?.question || (value.length && !aiOn.current ? `Go one level deeper into ${last}.` : "");
  const top = level >= TOP_LEVEL;
  const status = top
    ? "As niche as it gets."
    : level >= DEEP_CUT
      ? `Deep enough. Continue, or go one more for ${interestDepth[TOP_LEVEL]}.`
      : canMoveOn
        ? "Deep enough. You can continue."
        : "Not niche enough yet. Go deeper.";

  return (
    <div className="grid gap-4">
      {value.length > 0 && (
        <>
          {/* The judge: the level as a word that rolls over, and a meter that fills */}
          <motion.div animate={shake} className="rounded-2xl bg-muted/50 p-4" aria-live="polite">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-subtle-foreground">How niche</p>
                <div className="relative mt-0.5 h-8 overflow-hidden">
                  <AnimatePresence mode="popLayout" initial={false}>
                    {loading ? (
                      <motion.p
                        key="judging"
                        initial={reduce ? false : { y: 18, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={reduce ? undefined : { y: -18, opacity: 0 }}
                        transition={{ duration: 0.3, ease: easeOutSoft }}
                        className="flex h-8 items-center gap-2 font-display text-[22px] font-bold tracking-[-0.02em] text-muted-foreground"
                      >
                        Judging
                        <span className="flex gap-1" aria-hidden="true">
                          {[0, 1, 2].map((i) => (
                            <motion.span
                              key={i}
                              className="size-1.5 rounded-full bg-current"
                              animate={reduce ? undefined : { y: [0, -4, 0] }}
                              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }}
                            />
                          ))}
                        </span>
                      </motion.p>
                    ) : (
                      <motion.p
                        key={`level-${level}`}
                        initial={reduce ? false : { y: 18, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={reduce ? undefined : { y: -18, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 380, damping: 26 }}
                        className={cn(
                          "flex h-8 items-center font-display text-[22px] font-bold tracking-[-0.02em]",
                          top
                            ? "bg-[linear-gradient(90deg,var(--cta),#8b5cf6,var(--cta))] bg-[length:200%_100%] bg-clip-text text-transparent"
                            : level >= DEEP_CUT
                              ? "text-brand-deep dark:text-foreground"
                              : level === 1
                                ? "text-cta"
                                : "text-muted-foreground"
                        )}
                        style={top && !reduce ? { animation: "interest-shine 2.4s linear infinite" } : undefined}
                      >
                        {interestDepth[level]}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              {/* Locked until Deep cut */}
              <span
                className={cn(
                  "relative grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-500",
                  canMoveOn && !loading ? "bg-cta text-white" : "bg-background text-subtle-foreground"
                )}
                aria-hidden="true"
              >
                {burst > 0 && !reduce && (
                  <motion.span
                    key={burst}
                    className="absolute inset-0 rounded-full border-2 border-cta"
                    initial={{ scale: 0.8, opacity: 0.7 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 0.7, ease: easeOutSoft }}
                  />
                )}
                {canMoveOn && !loading ? <Check className="size-4.5" strokeWidth={3} /> : <Lock className="size-4" />}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {interestDepth.map((d, i) => (
                <div key={d} className="grid gap-1">
                  <span className="relative h-2 overflow-hidden rounded-full bg-background">
                    <motion.span
                      className={cn("absolute inset-0 origin-left rounded-full", i === TOP_LEVEL ? "bg-[linear-gradient(90deg,var(--cta),#8b5cf6)]" : "bg-cta")}
                      initial={false}
                      animate={{ scaleX: i <= level ? 1 : 0, opacity: loading ? 0.5 : 1 }}
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 240, damping: 26, delay: i <= level ? i * 0.07 : 0 }}
                    />
                  </span>
                  <span className={cn("truncate text-[11px] transition-colors duration-300", i === level && !loading ? "font-semibold text-foreground" : "text-subtle-foreground")}>
                    {d}
                  </span>
                </div>
              ))}
            </div>

            {!loading && (
              <p className={cn("mt-2.5 text-[13.5px]", canMoveOn ? "text-muted-foreground" : invalid ? "text-destructive" : "text-foreground")}>{status}</p>
            )}
            {!loading && title && (
              <p className="mt-2.5 border-t border-border/70 pt-2.5 text-[14px] leading-snug">
                <span className="text-muted-foreground">In a line: </span>
                <span className="font-medium">{title}</span>
              </p>
            )}
          </motion.div>

          {/* The steps so far, each one a level deeper */}
          <ol className="grid gap-1.5" aria-label="Your interest, broad to specific">
            <AnimatePresence initial={false}>
              {value.map((v, i) => (
                <motion.li
                  key={`${v}-${i}`}
                  layout
                  initial={reduce ? false : { opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3, ease: easeOutSoft }}
                  className="flex max-w-full items-center gap-1.5"
                  style={{ paddingLeft: Math.min(i, 4) * 14 }}
                >
                  {i > 0 && <CornerDownRight className="size-3.5 shrink-0 text-subtle-foreground" aria-hidden="true" />}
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
        </>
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
              autoFocus={!isTouch()}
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
            {!footer && (
              <button
                type="button"
                onClick={() => add(draft)}
                disabled={!draft.trim()}
                className="inline-flex h-11 shrink-0 items-center rounded-xl border border-input px-4 text-[14px] font-medium transition-colors hover:bg-muted disabled:opacity-40"
              >
                {value.length ? "Go deeper" : "Add"}
              </button>
            )}
          </div>
        </div>
      )}

      {footer && (
        <div>
          {footer.error}
          {/* One button until Deep cut; then it splits: go on for One of one, or continue. */}
          <div className="mt-1 flex">
            <AnimatePresence initial={false}>
              {!done && (
                <motion.div
                  key="deeper"
                  layout={!reduce}
                  initial={reduce ? false : { flexGrow: 0, opacity: 0 }}
                  animate={{ flexGrow: 1, opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { flexGrow: 0, opacity: 0 }}
                  transition={{ duration: 0.45, ease: easeOutSoft }}
                  className="min-w-0 basis-0 overflow-hidden"
                >
                  <Button
                    type="button"
                    size="lg"
                    variant={canMoveOn && !draft.trim() ? "outline" : "cta"}
                    onClick={() => (draft.trim() ? add(draft) : inputRef.current?.focus())}
                    disabled={footer.busy}
                    className={cn("h-12 w-full rounded-xl px-3", canMoveOn && "text-[14px] sm:text-[15px]")}
                  >
                    {canMoveOn ? (
                      // "Go for One of one", with the logo's highlighter behind each "one".
                      <span>
                        Go for{" "}
                        {interestDepth[TOP_LEVEL].split(/(\bone\b)/i).map((part, i) =>
                          i % 2 ? (
                            <span key={i} className="relative isolate">
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "absolute -inset-x-[0.16em] bottom-[0.02em] top-[0.3em] -z-10 -rotate-[1.5deg] rounded-[0.2em] transition-colors duration-300",
                                  draft.trim() ? "bg-white/30" : "bg-[var(--marker)] opacity-80"
                                )}
                              />
                              {part}
                            </span>
                          ) : (
                            <React.Fragment key={i}>{part}</React.Fragment>
                          )
                        )}
                      </span>
                    ) : (
                      "Go deeper"
                    )}
                    {!canMoveOn && <CornerDownRight className="size-4" aria-hidden="true" />}
                  </Button>
                </motion.div>
              )}
              {canMoveOn && (
                <motion.div
                  key="continue"
                  layout={!reduce}
                  initial={reduce ? false : { flexGrow: 0, opacity: 0, marginLeft: 0 }}
                  animate={{ flexGrow: 1, opacity: 1, marginLeft: done ? 0 : 8 }}
                  exit={reduce ? { opacity: 0 } : { flexGrow: 0, opacity: 0, marginLeft: 0 }}
                  transition={{ duration: 0.45, ease: easeOutSoft }}
                  className="min-w-0 basis-0 overflow-hidden"
                >
                  <Button
                    type="submit"
                    size="lg"
                    variant={!done && draft.trim() ? "outline" : "cta"}
                    disabled={footer.busy}
                    className="h-12 w-full rounded-xl px-3"
                  >
                    {footer.label}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
