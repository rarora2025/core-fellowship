"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { easeOutSoft } from "@/components/motion/easing";
import { interestDepth, interestLimits } from "@/content/profile";
import { cn } from "@/lib/utils";

/**
 * "What's your top 1% interest?": one interest, then a step more specific,
 * and again, until it's a deep cut (NFL → animation → Krillion). Each step
 * can come from a suggestion or be typed. A meter shows how deep it goes.
 */
export function InterestDigger({
  value,
  onChange,
  describedBy,
  invalid,
}: {
  value: string[];
  onChange: (chain: string[]) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const [draft, setDraft] = React.useState("");
  const [suggestions, setSuggestions] = React.useState<string[]>([]);
  const [loading, setLoading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const last = value[value.length - 1];
  const full = value.length >= interestLimits.steps;
  const depth = Math.min(value.length, interestDepth.length);

  // Ask for narrower suggestions whenever the chain changes.
  React.useEffect(() => {
    setSuggestions([]);
    if (!value.length || full) return;
    const ctrl = new AbortController();
    setLoading(true);
    fetch("/api/interest/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chain: value }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then((b: { suggestions?: string[] }) => setSuggestions(Array.isArray(b.suggestions) ? b.suggestions : []))
      .catch(() => {})
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [value, full]);

  function add(text: string) {
    const t = text.replace(/\s+/g, " ").trim().slice(0, interestLimits.length);
    if (!t || full || value.some((v) => v.toLowerCase() === t.toLowerCase())) return;
    onChange([...value, t]);
    setDraft("");
    inputRef.current?.focus();
  }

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
                  className="flex items-center gap-1.5"
                >
                  {i > 0 && <ArrowRight className="size-3.5 text-subtle-foreground" aria-hidden="true" />}
                  <span
                    className={cn(
                      "inline-flex h-9 items-center gap-1 rounded-full pl-3.5 text-[14px]",
                      i === value.length - 1 ? "bg-cta pr-1.5 font-medium text-white" : "bg-cta/12 pr-3.5 text-brand-deep dark:bg-cta/20 dark:text-foreground"
                    )}
                  >
                    {v}
                    {i === value.length - 1 && (
                      <button
                        type="button"
                        onClick={() => onChange(value.slice(0, -1))}
                        aria-label={`Remove ${v}`}
                        className="grid size-6 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
          <div className="mt-3 flex items-center gap-3" aria-live="polite">
            <div className="flex gap-1" aria-hidden="true">
              {interestDepth.map((d, i) => (
                <span
                  key={d}
                  className={cn("h-1.5 w-10 rounded-full transition-colors duration-500", i < depth ? "bg-cta" : "bg-muted")}
                />
              ))}
            </div>
            <span className="text-[13px] font-medium text-brand-deep">{interestDepth[depth - 1]}</span>
          </div>
        </div>
      )}

      {!full && (
        <div className="grid gap-3">
          {value.length > 0 && (
            <p className="text-[14.5px]">
              What about <span className="font-semibold">{last}</span>, specifically?
            </p>
          )}

          {value.length > 0 && (loading || suggestions.length > 0) && (
            <div className="flex min-h-9 flex-wrap gap-2" aria-label="Suggestions">
              {loading
                ? Array.from({ length: 4 }, (_, i) => (
                    <span key={i} className="h-9 animate-pulse rounded-full bg-muted" style={{ width: 70 + ((i * 37) % 60) }} />
                  ))
                : suggestions.map((s, i) => (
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
              aria-label={value.length ? `What about ${last}, specifically?` : "Your top 1% interest"}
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
          {loading && <Loader2 className="sr-only" aria-label="Loading suggestions" />}
        </div>
      )}
      {full && <p className="text-[14px] text-muted-foreground">That&apos;s about as deep as it gets.</p>}
    </div>
  );
}
