"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MoveHorizontal, MoveVertical } from "lucide-react";

import { easeOutSoft } from "@/components/motion/easing";
import { gridAxes, gridAxisNotes, gridCorners, sides } from "@/content/profile";
import { clamp, type Point } from "@/lib/archetype";
import { cn } from "@/lib/utils";

/** Grid coordinates (−1…1, Creative up) → percentages for CSS. */
const pctX = (x: number) => ((x + 1) / 2) * 100;
const pctY = (y: number) => ((1 - y) / 2) * 100;
const toPct = (p: Point) => ({ left: `${((p.x + 1) / 2) * 100}%`, top: `${((1 - p.y) / 2) * 100}%` });

/**
 * The grid: two either-or questions (with people or heads-down; making new
 * things or keeping them running), with the four skill groups in its
 * corners. Tap or drag to place your dot; arrow keys nudge it. Dashed lines
 * show where the dot sits on each of the two spectrums.
 */
export function SkillsGrid({
  value,
  onChange,
  describedBy,
  invalid,
}: {
  value: Point | null;
  onChange: (p: Point) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const dragging = React.useRef(false);

  function placeAt(clientX: number, clientY: number) {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const x = clamp(((clientX - r.left) / r.width) * 2 - 1);
    const y = clamp(1 - ((clientY - r.top) / r.height) * 2);
    onChange({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
  }

  function onKey(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 0.2 : 0.05;
    const p = value ?? { x: 0, y: 0 };
    const moves: Record<string, Point> = {
      ArrowRight: { x: p.x + step, y: p.y },
      ArrowLeft: { x: p.x - step, y: p.y },
      ArrowUp: { x: p.x, y: p.y + step },
      ArrowDown: { x: p.x, y: p.y - step },
    };
    const next = moves[e.key];
    if (!next) return;
    e.preventDefault();
    onChange({ x: Math.round(clamp(next.x) * 100) / 100, y: Math.round(clamp(next.y) * 100) / 100 });
  }

  // The corner they lean toward lights up (none while they're near the middle).
  const nearCorner = value && Math.max(Math.abs(value.x), Math.abs(value.y)) > 0.2
    ? gridCorners.find((c) => (c.corner[1] === "r") === value.x >= 0 && (c.corner[0] === "t") === value.y >= 0)?.side
    : undefined;
  const sideLabel = "pointer-events-none absolute text-[12px] font-semibold uppercase tracking-[0.08em] text-brand-deep";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-full max-w-[440px] px-7 py-7 sm:px-9">
        <span className={cn(sideLabel, "left-1/2 top-0 -translate-x-1/2 whitespace-nowrap")}>{gridAxes.top}</span>
        <span className={cn(sideLabel, "bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap")}>{gridAxes.bottom}</span>
        <span className={cn(sideLabel, "right-0 top-1/2 origin-center -translate-y-1/2 translate-x-[calc(50%-10px)] rotate-90 whitespace-nowrap")}>{gridAxes.right}</span>
        <span className={cn(sideLabel, "left-0 top-1/2 origin-center -translate-x-[calc(50%-10px)] -translate-y-1/2 -rotate-90 whitespace-nowrap")}>{gridAxes.left}</span>

        <div
          ref={box}
          id="answer"
          role="group"
          aria-roledescription="skills grid"
          tabIndex={0}
          aria-label="Your spot on the skills grid. Use the arrow keys to move."
          aria-describedby={describedBy}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            dragging.current = true;
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            placeAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => dragging.current && placeAt(e.clientX, e.clientY)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
          className={cn(
            "relative aspect-square w-full cursor-crosshair touch-none select-none overflow-hidden rounded-[22px] border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            invalid && !value ? "border-destructive/50" : "border-border"
          )}
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 0%, rgb(85 159 254 / 0.12), transparent 55%), radial-gradient(circle at 100% 50%, rgb(85 159 254 / 0.08), transparent 55%)",
          }}
        >
          {/* The two axes */}
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* The two spectrums, each running between its two extremes */}
            <line x1="50" y1="3.5" x2="50" y2="96.5" stroke="var(--cta)" strokeOpacity="0.6" strokeWidth="0.55" />
            <line x1="3.5" y1="50" x2="96.5" y2="50" stroke="var(--cta)" strokeOpacity="0.6" strokeWidth="0.55" />
            <path d="M50,1 L47.6,5 L52.4,5 Z M50,99 L47.6,95 L52.4,95 Z M1,50 L5,47.6 L5,52.4 Z M99,50 L95,47.6 L95,52.4 Z" fill="var(--cta)" fillOpacity="0.75" />
            {/* Where they sit on each spectrum */}
            {value && (
              <>
                <line x1={pctX(value.x)} y1={pctY(value.y)} x2={pctX(value.x)} y2="50" stroke="var(--cta)" strokeWidth="0.45" strokeDasharray="1.3 1.3" />
                <line x1={pctX(value.x)} y1={pctY(value.y)} x2="50" y2={pctY(value.y)} stroke="var(--cta)" strokeWidth="0.45" strokeDasharray="1.3 1.3" />
                <circle cx={pctX(value.x)} cy="50" r="1.4" fill="var(--cta)" />
                <circle cx="50" cy={pctY(value.y)} r="1.4" fill="var(--cta)" />
              </>
            )}
          </svg>

          {/* The four skill groups, one in each corner */}
          {gridCorners.map(({ side, corner }) => {
            const on = nearCorner === side;
            return (
              <span
                key={side}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute rounded-full px-2 py-0.5 text-[11px] sm:px-2.5 font-semibold transition-colors duration-300 sm:text-[12.5px]",
                  corner[0] === "t" ? "top-2" : "bottom-2",
                  corner[1] === "l" ? "left-2" : "right-2",
                  on ? "bg-cta text-white" : "bg-cta/12 text-brand-deep dark:bg-cta/20 dark:text-foreground"
                )}
              >
                {sides[side].label}
              </span>
            );
          })}

          {/* The student's dot */}
          {value ? (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute z-10 -ml-[13px] -mt-[13px] size-[26px] rounded-full border-[3px] border-white bg-cta"
              initial={reduce ? false : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, left: toPct(value).left, top: toPct(value).top }}
              transition={{ scale: { duration: 0.35, ease: easeOutSoft }, opacity: { duration: 0.2 }, left: { duration: 0 }, top: { duration: 0 } }}
              style={toPct(value)}
            />
          ) : (
            <span className="pointer-events-none absolute inset-0 grid place-items-center">
              <span className="rounded-full bg-background/85 px-3 py-1.5 text-[13px] text-muted-foreground">
                Tap anywhere to place yourself
              </span>
            </span>
          )}
        </div>
      </div>

      {/* What the two lines mean */}
      <dl className="grid w-full max-w-[440px] gap-3 px-1 text-left sm:grid-cols-2 sm:gap-4">
        {gridAxisNotes.map((axis) => {
          const Icon = axis.key === "across" ? MoveHorizontal : MoveVertical;
          return (
            <div key={axis.key} className="rounded-2xl bg-muted/60 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-brand-deep">
                <Icon className="size-3.5" aria-hidden="true" />
                {axis.heading}
              </dt>
              {axis.ends.map((end) => (
                <dd key={end.label} className="mt-1.5 text-[13.5px] leading-snug text-muted-foreground">
                  <span className="font-medium text-foreground">{end.label}:</span> {end.means}
                </dd>
              ))}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
