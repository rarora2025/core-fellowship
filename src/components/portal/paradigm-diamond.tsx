"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

import { easeOutSoft } from "@/components/motion/easing";
import { paradigms, type Paradigm } from "@/content/profile";
import { clampToDiamond, rankedParadigms } from "@/lib/profile";
import { cn } from "@/lib/utils";

type Spot = { x: number; y: number };

/** Each paradigm's own patch of the diamond (the part closest to its point), in SVG units. */
const REGION: Record<Paradigm, string> = {
  Creative: "0,0 50,-50 0,-100 -50,-50",
  Technical: "0,0 50,-50 100,0 50,50",
  Operational: "0,0 50,50 0,100 -50,50",
  Social: "0,0 -50,50 -100,0 -50,-50",
};

/** Where each point's label sits in the 3×3 layout around the diamond. */
const LABEL: Record<string, string> = {
  top: "col-start-2 row-start-1 justify-self-center pb-1",
  right: "col-start-3 row-start-2 justify-self-start",
  bottom: "col-start-2 row-start-3 justify-self-center pt-1",
  left: "col-start-1 row-start-2 justify-self-end",
};

/**
 * The paradigm diamond: Creative (top), Technical (right), Operational
 * (bottom), Social (left). Students tap or drag a dot toward what sounds
 * most like them; the mix of the four is shown underneath. Arrow keys
 * move the dot.
 */
export function ParadigmDiamond({
  value,
  onChange,
  describedBy,
}: {
  value?: Spot;
  onChange: (spot: Spot, strongest: Paradigm) => void;
  describedBy?: string;
}) {
  const reduce = !!useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const dot = React.useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const ranked = value ? rankedParadigms(value.x, value.y) : null;
  const top = ranked?.[0].name ?? null;

  function place(x: number, y: number) {
    const spot = clampToDiamond(x, y);
    onChange(spot, rankedParadigms(spot.x, spot.y)[0].name);
  }

  function fromPointer(e: React.PointerEvent) {
    const r = box.current!.getBoundingClientRect();
    place(((e.clientX - r.left) / r.width) * 200 - 100, 100 - ((e.clientY - r.top) / r.height) * 200);
  }

  function onKey(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 15 : 6;
    const m: Record<string, [number, number]> = {
      ArrowRight: [step, 0],
      ArrowLeft: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const d = m[e.key];
    if (!d) return;
    e.preventDefault();
    place((value?.x ?? 0) + d[0], (value?.y ?? 0) + d[1]);
  }

  const mixText = ranked?.map((r) => `${r.name} ${r.share}%`).join(", ");

  return (
    <div className="mx-auto w-full max-w-[440px]">
      <div className="grid grid-cols-[3.6rem_minmax(0,1fr)_3.6rem] grid-rows-[auto_auto_auto] items-center gap-x-1.5 sm:grid-cols-[5rem_minmax(0,1fr)_5rem] sm:gap-x-3">
        {(Object.keys(paradigms) as Paradigm[]).map((name) => (
          <span
            key={name}
            aria-hidden="true"
            className={cn(
              "font-display text-[12.5px] font-bold tracking-[-0.01em] transition-colors duration-500 sm:text-[15px]",
              LABEL[paradigms[name].point],
              top === name ? "text-columbia-deep" : "text-subtle-foreground"
            )}
          >
            {name}
          </span>
        ))}

        <div
          ref={box}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            fromPointer(e);
            dot.current?.focus({ preventScroll: true });
          }}
          onPointerMove={(e) => dragging && fromPointer(e)}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          className="relative col-start-2 row-start-2 aspect-square w-full cursor-crosshair touch-none select-none"
        >
          <svg viewBox="-102 -102 204 204" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <polygon points="0,-100 100,0 0,100 -100,0" fill="var(--card)" stroke="var(--input)" strokeWidth="1.2" />
            {(Object.keys(REGION) as Paradigm[]).map((name) => (
              <polygon
                key={name}
                points={REGION[name]}
                fill="var(--columbia-soft)"
                className="transition-opacity duration-500"
                opacity={top === name ? 1 : 0}
              />
            ))}
            <line x1="-50" y1="-50" x2="50" y2="50" stroke="var(--border)" strokeDasharray="3 4" />
            <line x1="50" y1="-50" x2="-50" y2="50" stroke="var(--border)" strokeDasharray="3 4" />
            <polygon points="0,-100 100,0 0,100 -100,0" fill="none" stroke="var(--input)" strokeWidth="1.2" />
            {[
              [0, -100],
              [100, 0],
              [0, 100],
              [-100, 0],
            ].map(([cx, cy]) => (
              <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="3" fill="var(--input)" />
            ))}
          </svg>

          {!value && (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-[13.5px] text-muted-foreground">
              <span className="rounded-full bg-card px-3 py-1 shadow-[0_1px_2px_rgb(var(--shadow-color)/0.1)]">
                Tap or drag
              </span>
            </p>
          )}

          <motion.div
            ref={dot}
            tabIndex={0}
            role="slider"
            id="answer"
            aria-labelledby="question"
            aria-describedby={describedBy}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={ranked?.[0].share ?? 25}
            aria-valuetext={`${mixText ?? "Not placed yet"}. Arrow keys move the dot.`}
            onKeyDown={onKey}
            initial={false}
            animate={{
              left: `${((value?.x ?? 0) + 100) / 2}%`,
              top: `${(100 - (value?.y ?? 0)) / 2}%`,
              opacity: value ? 1 : 0,
              scale: value ? 1 : 0.6,
            }}
            transition={reduce || dragging ? { duration: 0 } : { duration: 0.45, ease: easeOutSoft }}
            className="absolute size-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-[3px] border-white bg-cta shadow-[0_2px_8px_rgb(var(--shadow-color)/0.35)] outline-none ring-4 ring-cta/25 focus-visible:ring-ring/60 active:cursor-grabbing"
          />
        </div>
      </div>

      <div aria-live="polite" className="mt-3 min-h-[76px] px-1 text-center">
        {ranked && top ? (
          <>
            <p className="font-display text-[17px] font-bold tracking-[-0.01em]">
              Mostly {top}
              {ranked[1].share >= 25 && <span className="text-muted-foreground">, with a {ranked[1].name} streak</span>}
            </p>
            <p className="mt-0.5 text-[14px] text-muted-foreground">{paradigms[top].line}</p>
            <ul className="mt-3 flex flex-wrap justify-center gap-1.5 text-[12.5px] tabular-nums">
              {ranked.map((r) => (
                <li
                  key={r.name}
                  className={cn(
                    "rounded-full px-2.5 py-0.5",
                    r.name === top ? "bg-columbia-soft text-columbia-ink" : "bg-muted text-muted-foreground"
                  )}
                >
                  {r.name} {r.share}%
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="pt-3 text-[14px] text-subtle-foreground">Closer to a point means more of that. The middle is a mix.</p>
        )}
      </div>
    </div>
  );
}
