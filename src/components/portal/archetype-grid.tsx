"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

import { easeOutSoft } from "@/components/motion/easing";
import { archetypes, type Archetype } from "@/content/profile";
import { archetypeAt } from "@/lib/profile";
import { cn } from "@/lib/utils";

type Spot = { technical: number; creative: number };

/** Corner → where its label sits inside the square. */
const CORNER: Record<string, string> = {
  "top-left": "left-0 top-0 items-start text-left",
  "top-right": "right-0 top-0 items-end text-right",
  "bottom-left": "bottom-0 left-0 items-start justify-end text-left",
  "bottom-right": "bottom-0 right-0 items-end justify-end text-right",
};

const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));

/**
 * A two-axis grid: Technical left → right, Creative bottom → top.
 * Students tap or drag a dot to where they'd put themselves; the
 * corner they land in is their archetype. Arrow keys move the dot.
 */
export function ArchetypeGrid({
  value,
  onChange,
  describedBy,
}: {
  value?: Spot;
  onChange: (spot: Spot, archetype: Archetype) => void;
  describedBy?: string;
}) {
  const reduce = !!useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const dot = React.useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const current = value ? (archetypeAt(value.technical, value.creative)) : null;

  function place(technical: number, creative: number) {
    const spot = { technical: clamp(technical), creative: clamp(creative) };
    onChange(spot, archetypeAt(spot.technical, spot.creative));
  }

  function fromPointer(e: React.PointerEvent) {
    const r = box.current!.getBoundingClientRect();
    place(((e.clientX - r.left) / r.width) * 100, 100 - ((e.clientY - r.top) / r.height) * 100);
  }

  function onKey(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 10 : 5;
    const t = value?.technical ?? 50, c = value?.creative ?? 50;
    const moves: Record<string, [number, number]> = {
      ArrowRight: [step, 0],
      ArrowLeft: [-step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    place(t + m[0], c + m[1]);
  }

  const label = value
    ? `${value.technical}% technical, ${value.creative}% creative: ${current}`
    : "Not placed yet";

  return (
    <div className="mx-auto w-full max-w-[440px]">
      <div className="flex gap-2.5">
        {/* Creative axis */}
        <div className="flex w-5 shrink-0 items-center justify-center" aria-hidden="true">
          <span className="-rotate-90 whitespace-nowrap text-[12px] font-medium text-muted-foreground">
            More creative →
          </span>
        </div>

        <div className="min-w-0 flex-1">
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
            className="relative aspect-square w-full cursor-crosshair touch-none select-none overflow-hidden rounded-2xl border border-input bg-card"
          >
            {/* Quadrants */}
            {(Object.keys(archetypes) as Archetype[]).map((name) => {
              const a = archetypes[name];
              const on = current === name;
              return (
                <div
                  key={name}
                  className={cn(
                    "absolute flex h-1/2 w-1/2 flex-col gap-0.5 p-3 transition-colors duration-500 sm:p-4",
                    CORNER[a.corner],
                    on ? "bg-columbia-soft" : "bg-transparent"
                  )}
                >
                  <span
                    className={cn(
                      "font-display text-[14px] font-bold tracking-[-0.01em] transition-colors duration-500 sm:text-[15px]",
                      on ? "text-columbia-deep" : "text-subtle-foreground"
                    )}
                  >
                    {name}
                  </span>
                </div>
              );
            })}

            {/* Dividing lines */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-border" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-border" aria-hidden="true" />

            {!value && (
              <p className="pointer-events-none absolute inset-0 grid place-items-center text-[14px] text-muted-foreground">
                <span className="rounded-full bg-card/90 px-3 py-1 shadow-[0_1px_2px_rgb(var(--shadow-color)/0.08)]">
                  Tap where you&apos;d put yourself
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
              aria-valuenow={value?.technical ?? 50}
              aria-valuetext={`${label}. Arrow keys move the dot.`}
              onKeyDown={onKey}
              initial={false}
              animate={{
                left: `${value?.technical ?? 50}%`,
                top: `${100 - (value?.creative ?? 50)}%`,
                opacity: value ? 1 : 0,
                scale: value ? 1 : 0.6,
              }}
              transition={reduce || dragging ? { duration: 0 } : { duration: 0.45, ease: easeOutSoft }}
              className="absolute size-6 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-[3px] border-white bg-cta shadow-[0_2px_8px_rgb(var(--shadow-color)/0.35)] outline-none ring-4 ring-cta/25 focus-visible:ring-ring/60 active:cursor-grabbing"
            />
          </div>

          {/* Technical axis */}
          <p className="mt-2 text-center text-[12px] font-medium text-muted-foreground" aria-hidden="true">
            More technical →
          </p>
        </div>
      </div>

      <div aria-live="polite" className="mt-4 min-h-[52px] px-1 text-center">
        {current ? (
          <>
            <p className="font-display text-[17px] font-bold tracking-[-0.01em]">You&apos;re {/^[AEIOU]/.test(current) ? "an" : "a"} {current}.</p>
            <p className="mt-0.5 text-[14px] text-muted-foreground">{archetypes[current].line}</p>
          </>
        ) : (
          <p className="pt-3 text-[14px] text-subtle-foreground">Drag the dot anywhere. Near a line is fine.</p>
        )}
      </div>
    </div>
  );
}
