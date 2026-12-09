"use client";

import * as React from "react";

import { MOST_PEOPLE, NO_PREFERENCE, checkpoints, peopleAt, peopleSaid, sizeIndex, sizeOf, spotOf } from "@/lib/company-size";
import { cn } from "@/lib/utils";

/** The spectrum, short waves to long: small companies on the left, big on the right. */
const SPECTRUM = ["#8b5cf6", "#559ffe", "#22c7b8", "#84cc16", "#facc15", "#fb923c", "#f43f5e"];
const GRADIENT = `linear-gradient(90deg, ${SPECTRUM.join(", ")})`;

/** Rounded, so the server and the browser write the same thing. */
const pct = (t: number) => `${Math.round(t * 1000) / 10}%`;

/** The spectrum's colour at a spot (0 to 1). */
function colourAt(t: number) {
  const at = Math.max(0, Math.min(1, t)) * (SPECTRUM.length - 1);
  const i = Math.min(SPECTRUM.length - 2, Math.floor(at));
  const f = at - i;
  const part = (hex: string, n: number) => parseInt(hex.slice(1 + n * 2, 3 + n * 2), 16);
  const mix = (n: number) => Math.round(part(SPECTRUM[i], n) + (part(SPECTRUM[i + 1], n) - part(SPECTRUM[i], n)) * f);
  return `rgb(${mix(0)}, ${mix(1)}, ${mix(2)})`;
}

/** A wave that stretches out from left to right, like the spectrum it sits on. */
const WAVE = (() => {
  const points: string[] = [];
  for (let i = 0; i <= 240; i++) {
    const x = i / 240;
    // The phase runs fast on the left and slows down: about 22 crests squeezed toward the small end.
    const y = 12 + Math.sin(2 * Math.PI * 22 * (1 - Math.pow(1 - x, 2.4)) * 0.5) * (4 + 5 * x);
    points.push(`${i === 0 ? "M" : "L"}${(x * 300).toFixed(1)},${y.toFixed(2)}`);
  }
  return points.join(" ");
})();

/**
 * Company size as one drag along a spectrum, from a one-person company to
 * 500+. The three sizes are checkpoints on it (tap one to jump there), and
 * "No preference" sits underneath.
 */
export function SizeSlider({
  value,
  people,
  onChange,
  describedBy,
  invalid,
}: {
  value: string[];
  people?: number;
  onChange: (size: string[], people?: number) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const track = React.useRef<HTMLDivElement>(null);
  const dragging = React.useRef(false);
  const any = value.includes(NO_PREFERENCE);
  // Someone who answered with the old chips starts on that size's checkpoint.
  const old = checkpoints.find((c) => value.includes(c.name));
  const now = any ? null : (people ?? old?.people ?? null);
  const spot = now === null ? null : spotOf(now);

  const setPeople = (n: number) => onChange([sizeOf(n)], n);
  function dragTo(clientX: number) {
    const r = track.current?.getBoundingClientRect();
    if (r) setPeople(peopleAt((clientX - r.left) / r.width));
  }
  function onKey(e: React.KeyboardEvent) {
    const at = spot ?? 0.5;
    const step = e.shiftKey ? 0.1 : 0.02;
    const to: Record<string, number> = { ArrowRight: at + step, ArrowUp: at + step, ArrowLeft: at - step, ArrowDown: at - step, Home: 0, End: 1 };
    if (!(e.key in to)) return;
    e.preventDefault();
    let n = peopleAt(to[e.key]);
    // A small step can round back to the same number: always move by at least one.
    if (now !== null && n === now && e.key !== "Home" && e.key !== "End") n = Math.max(1, Math.min(MOST_PEOPLE, now + (to[e.key] > at ? 1 : -1)));
    setPeople(n);
  }

  return (
    <div className="px-1 pb-1 pt-2">
      <div className="min-h-[58px] text-center" aria-live="polite">
        {now !== null ? (
          <>
            <p className="font-display text-[26px] font-bold leading-tight tracking-[-0.02em]" style={{ color: colourAt(spot ?? 0) }}>
              {peopleSaid(now)}
            </p>
            <p className="mt-0.5 text-[13.5px] text-muted-foreground">{checkpoints[sizeIndex(now)].label}</p>
          </>
        ) : (
          <p className="pt-3 text-[15px] text-muted-foreground">{any ? "Any size works for you." : "Drag to find your size."}</p>
        )}
      </div>

      <div
        ref={track}
        id="answer"
        role="slider"
        tabIndex={0}
        aria-labelledby="question"
        aria-describedby={describedBy}
        aria-valuemin={1}
        aria-valuemax={MOST_PEOPLE}
        aria-valuenow={now ?? undefined}
        aria-valuetext={now !== null ? `${peopleSaid(now)}, ${checkpoints[sizeIndex(now)].label}` : any ? "No preference" : "Not set"}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragTo(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && dragTo(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        className={cn(
          "relative mx-3 mt-2 cursor-grab touch-none select-none rounded-xl pb-3 pt-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing",
          any && "opacity-40"
        )}
      >
        {/* The wave: tight on the small end, long on the big end */}
        <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none block h-7 w-full overflow-visible">
          <defs>
            <linearGradient id="size-spectrum" x1="0" x2="1" y1="0" y2="0">
              {SPECTRUM.map((c, i) => (
                <stop key={c} offset={i / (SPECTRUM.length - 1)} stopColor={c} />
              ))}
            </linearGradient>
          </defs>
          <path d={WAVE} fill="none" stroke="url(#size-spectrum)" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {/* The scale */}
        <div className={cn("relative mt-2 h-3.5 rounded-full", invalid && now === null && !any && "ring-2 ring-destructive/40")} style={{ backgroundImage: GRADIENT }}>
          {checkpoints.map((c) => (
            <span key={c.name} aria-hidden="true" className="absolute top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90" style={{ left: pct(c.at) }} />
          ))}
          {spot !== null && (
            <span
              aria-hidden="true"
              className="absolute top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] bg-white"
              style={{ left: pct(spot), borderColor: colourAt(spot) }}
            />
          )}
        </div>
      </div>

      {/* The three sizes: tap one to jump to it */}
      <div className="mx-3 mt-1 grid grid-cols-3">
        {checkpoints.map((c, i) => {
          const on = now !== null && sizeIndex(now) === i;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => setPeople(c.people)}
              className={cn(
                "rounded-xl px-1 py-2 text-center outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
                on ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <span className={cn("block text-[14px]", on && "font-semibold")}>{c.label}</span>
              <span className="block text-[12.5px] text-subtle-foreground">{c.range}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex justify-center">
        <button
          type="button"
          aria-pressed={any}
          onClick={() => onChange(any ? [] : [NO_PREFERENCE])}
          className={cn(
            "h-10 rounded-full border px-4 text-[14px] outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
            any ? "border-cta/60 bg-columbia-soft font-medium text-columbia-ink dark:bg-brand/15 dark:text-foreground" : "border-input text-muted-foreground hover:text-foreground"
          )}
        >
          No preference
        </button>
      </div>
    </div>
  );
}
