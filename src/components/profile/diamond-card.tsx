"use client";

import { motion, useReducedMotion } from "framer-motion";

import { easeOutSoft } from "@/components/motion/easing";
import { sides } from "@/content/profile";
import { archetypes, type Diamond } from "@/lib/archetype";
import { cn } from "@/lib/utils";

/** Keep the dot inside the diamond (|x| + |y| ≤ 1). */
function inDiamond(x: number, y: number) {
  const l1 = Math.abs(x) + Math.abs(y);
  return l1 > 0.92 ? { x: (x / l1) * 0.92, y: (y / l1) * 0.92 } : { x, y };
}

const S = 100; // half-size of the drawing
const at = (x: number, y: number) => ({ cx: S + x * S, cy: S - y * S });

type Corners = { t: { cx: number; cy: number }; r: { cx: number; cy: number }; b: { cx: number; cy: number }; l: { cx: number; cy: number } };

/** Where the shape's four points sit: each reaches out as far as that group is strong. */
function cornersOf(d: Diamond, grow = 1): Corners {
  const s = d.shape ?? { creative: 0.5, technical: 0.5, operational: 0.5, social: 0.5 };
  return { t: at(0, s.creative * grow), r: at(s.technical * grow, 0), b: at(0, -s.operational * grow), l: at(-s.social * grow, 0) };
}

const pts = (...ps: { cx: number; cy: number }[]) => ps.map((p) => `${p.cx},${p.cy}`).join(" ");
const outline = (c: Corners) => pts(c.t, c.r, c.b, c.l);
const ACCENT = "#7c3aed";

/**
 * The diamond, drawn plainly: a hairline frame, one flat shape for how strong
 * each group is, and a dot for where the person sits.
 */
export function DiamondShape({
  diamond,
  size = 260,
  reveal = false,
  names = true,
  ghost,
}: {
  diamond: Diamond;
  /** A second diamond drawn behind as a dashed outline: how they applied, behind the interview's read. */
  ghost?: Diamond | null;
  size?: number;
  reveal?: boolean;
  /** Show each group's strength under its name. */
  names?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const dot = inDiamond(diamond.x, diamond.y);
  const pos = at(dot.x, dot.y);
  const from = reveal && !reduce;
  const end = cornersOf(diamond);
  const start = cornersOf(diamond, 0.05);
  const grow = { duration: from ? 0.9 : 0.45, ease: easeOutSoft, delay: from ? 0.15 : 0 };
  const frame = (k: number) => pts(at(0, k), at(k, 0), at(0, -k), at(-k, 0));
  const strength = diamond.shape ?? { creative: 0.5, technical: 0.5, operational: 0.5, social: 0.5 };
  const label = (side: keyof typeof sides, x: number, y: number, anchor: "start" | "middle" | "end") => (
    <text x={x} y={y} textAnchor={anchor} className="fill-muted-foreground" fontSize="15" fontWeight="500">
      {sides[side].label}
      {names && (
        <tspan className="fill-foreground" fontWeight="600" dx="6">
          {Math.round(strength[side] * 100)}
        </tspan>
      )}
    </text>
  );

  return (
    <svg
      viewBox="-92 -30 384 262"
      width={size}
      height={(size * 262) / 384}
      className="max-w-full overflow-visible"
      role="img"
      aria-label={`${archetypes[diamond.archetype].name} on the diamond`}
    >
      {/* The frame: the outline, two quiet rings and the axes, all hairlines */}
      <g fill="none" stroke="currentColor" strokeLinejoin="round" className="text-border">
        <polygon points={frame(1)} strokeWidth="1" />
        <polygon points={frame(2 / 3)} strokeWidth="0.75" strokeDasharray="2 3" />
        <polygon points={frame(1 / 3)} strokeWidth="0.75" strokeDasharray="2 3" />
        <line x1={S} y1="0" x2={S} y2={2 * S} strokeWidth="0.75" />
        <line x1="0" y1={S} x2={2 * S} y2={S} strokeWidth="0.75" />
      </g>

      {ghost && (
        <polygon points={outline(cornersOf(ghost))} fill="none" stroke="currentColor" strokeWidth="1.25" strokeDasharray="4 3" strokeLinejoin="round" className="text-muted-foreground" />
      )}

      {/* How strong each group is */}
      <motion.polygon
        initial={from ? { points: outline(start) } : false}
        animate={{ points: outline(end) }}
        transition={grow}
        fill={ACCENT}
        fillOpacity="0.14"
        stroke={ACCENT}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {(["t", "r", "b", "l"] as const).map((k) => (
        <motion.circle
          key={k}
          r="2.25"
          fill={ACCENT}
          initial={from ? { cx: start[k].cx, cy: start[k].cy } : false}
          animate={{ cx: end[k].cx, cy: end[k].cy }}
          transition={grow}
        />
      ))}

      {/* The four groups */}
      {label("creative", S, -11, "middle")}
      {label("technical", 2 * S + 10, S + 5, "start")}
      {label("operational", S, 2 * S + 22, "middle")}
      {label("social", -10, S + 5, "end")}

      {/* Where they sit */}
      <motion.circle
        r="4.5"
        fill={ACCENT}
        stroke="var(--card, #fff)"
        strokeWidth="2"
        initial={from ? { cx: S, cy: S, opacity: 0 } : false}
        animate={{ cx: pos.cx, cy: pos.cy, opacity: 1 }}
        transition={{ duration: from ? 0.9 : 0.45, ease: easeOutSoft, delay: from ? 0.25 : 0 }}
      />
    </svg>
  );
}

/** The reveal at the end of the skills part, and the card on the portal and board. */
export function DiamondCard({ diamond, reveal = false, className }: { diamond: Diamond; reveal?: boolean; className?: string }) {
  const reduce = !!useReducedMotion();
  const a = archetypes[diamond.archetype];
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <DiamondShape diamond={diamond} reveal={reveal} />
      <motion.div
        initial={reveal && !reduce ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: easeOutSoft, delay: reveal ? 0.9 : 0 }}
        className="mt-2"
      >
        <p className="font-display text-[clamp(1.7rem,1.3rem+1.6vw,2.3rem)] font-bold leading-tight tracking-[-0.02em]">
          {diamond.archetype === "allrounder" ? "You're an " : "You're a "}
          <span>{a.name}</span>.
        </p>
        <p className="mt-1.5 text-[15px] text-muted-foreground">{a.line}</p>
        <p className="mt-3 flex flex-wrap justify-center gap-1.5">
          {a.roles.map((r) => (
            <span key={r} className="rounded-full border border-border px-2.5 py-0.5 text-[13px] text-muted-foreground">
              {r}
            </span>
          ))}
        </p>
      </motion.div>
    </div>
  );
}
