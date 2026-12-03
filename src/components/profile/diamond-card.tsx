"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

import { easeOutSoft } from "@/components/motion/easing";
import { sides } from "@/content/profile";
import { archetypes, type ArchetypeKey, type Diamond } from "@/lib/archetype";
import { cn } from "@/lib/utils";

/** The archetype names, placed round the diamond (Creative up). */
const RING: { key: ArchetypeKey; x: number; y: number }[] = [
  { key: "engineer", x: 0.7, y: 0 },
  { key: "builder", x: 0.44, y: 0.44 },
  { key: "artist", x: 0, y: 0.7 },
  { key: "storyteller", x: -0.44, y: 0.44 },
  { key: "connector", x: -0.7, y: 0 },
  { key: "dealmaker", x: -0.44, y: -0.44 },
  { key: "operator", x: 0, y: -0.7 },
  { key: "analyst", x: 0.44, y: -0.44 },
];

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
const C = { cx: S, cy: S };

/** The gem's four facets (top-left lightest, bottom-right darkest), and its outline. */
const FACETS: { key: string; of: (c: Corners) => string; color: string }[] = [
  { key: "tl", of: (c) => pts(C, c.l, c.t), color: "#c4b5fd" },
  { key: "tr", of: (c) => pts(C, c.t, c.r), color: "#a78bfa" },
  { key: "bl", of: (c) => pts(C, c.b, c.l), color: "#7c3aed" },
  { key: "br", of: (c) => pts(C, c.r, c.b), color: "#5b21b6" },
];
const outline = (c: Corners) => pts(c.t, c.r, c.b, c.l);

/** The same corners, pulled toward the middle (k = how much of the way out they stay). */
const towardCentre = (c: Corners, k: number): Corners => {
  const pull = (p: { cx: number; cy: number }) => ({ cx: S + (p.cx - S) * k, cy: S + (p.cy - S) * k });
  return { t: pull(c.t), r: pull(c.r), b: pull(c.b), l: pull(c.l) };
};

/** A small four-pointed star in the middle of the top-left facet. */
function sparkle(c: Corners) {
  const x = (S + c.l.cx + c.t.cx) / 3;
  const y = (S + c.l.cy + c.t.cy) / 3;
  const r = 5.5;
  const w = 1.3;
  return `M${x},${y - r} Q${x + w},${y - w} ${x + r},${y} Q${x + w},${y + w} ${x},${y + r} Q${x - w},${y + w} ${x - r},${y} Q${x - w},${y - w} ${x},${y - r}Z`;
}

export function DiamondShape({
  diamond,
  size = 260,
  reveal = false,
  names = true,
}: {
  diamond: Diamond;
  size?: number;
  reveal?: boolean;
  /** Show the archetype names round the diamond. */
  names?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const id = React.useId().replace(/:/g, "");
  const dot = inDiamond(diamond.x, diamond.y);
  const pos = at(dot.x, dot.y);
  const from = reveal && !reduce;
  const start = cornersOf(diamond, 0.05);
  const end = cornersOf(diamond);
  const grow = { duration: from ? 0.9 : 0.45, ease: easeOutSoft, delay: from ? 0.15 : 0 };
  const frame = (k: number) => pts(at(0, k), at(k, 0), at(0, -k), at(-k, 0));
  const side = names ? 10.5 : 16;

  return (
    <svg
      viewBox="-34 -22 268 244"
      width={size}
      height={size}
      className="max-w-full overflow-visible"
      role="img"
      aria-label={`${archetypes[diamond.archetype].name} on the diamond`}
    >
      <defs>
        <radialGradient id={`${id}-field`}>
          <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.16" />
          <stop offset="0.7" stopColor="#8b5cf6" stopOpacity="0.05" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#e879f9" />
        </linearGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="0.45" stopColor="#c4b5fd" stopOpacity="0.55" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* The field: the outer frame, two faint rings inside it, and the axes */}
      <polygon points={frame(1)} fill={`url(#${id}-field)`} stroke={`url(#${id}-edge)`} strokeOpacity="0.8" strokeWidth="1.4" strokeLinejoin="round" />
      {[0.66, 0.33].map((k) => (
        <polygon key={k} points={frame(k)} fill="none" stroke="#8b5cf6" strokeOpacity="0.18" strokeWidth="1" strokeLinejoin="round" />
      ))}
      <line x1={S} y1="0" x2={S} y2={2 * S} stroke="#8b5cf6" strokeOpacity="0.14" />
      <line x1="0" y1={S} x2={2 * S} y2={S} stroke="#8b5cf6" strokeOpacity="0.14" />

      {/* The archetypes round the field, behind the gem */}
      {names &&
        RING.map((r) => {
          const p = at(r.x * 0.82, r.y * 0.82);
          const on = r.key === diamond.archetype;
          return on ? null : (
            <text key={r.key} x={p.cx} y={p.cy + 3} textAnchor="middle" fontSize={9} fontWeight={500} fill="currentColor" fillOpacity={0.4}>
              {archetypes[r.key].name}
            </text>
          );
        })}

      {/* The gem: a soft glow, four facets, a bright outline */}
      <motion.polygon
        initial={from ? { points: outline(start) } : false}
        animate={{ points: outline(end) }}
        transition={grow}
        fill="#8b5cf6"
        fillOpacity="0.55"
        filter={`url(#${id}-glow)`}
      />
      {FACETS.map((f) => (
        <motion.polygon
          key={f.key}
          initial={from ? { points: f.of(start) } : false}
          animate={{ points: f.of(end) }}
          transition={grow}
          fill={f.color}
          fillOpacity="0.92"
          stroke="#ede9fe"
          strokeOpacity="0.55"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      ))}
      <motion.polygon
        initial={from ? { points: outline(start) } : false}
        animate={{ points: outline(end) }}
        transition={grow}
        fill="none"
        stroke={`url(#${id}-edge)`}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* The table: a lighter facet in the middle, like a cut stone */}
      <motion.polygon
        initial={from ? { points: outline(towardCentre(start, 0.42)) } : false}
        animate={{ points: outline(towardCentre(end, 0.42)) }}
        transition={grow}
        fill="#ffffff"
        fillOpacity="0.16"
        stroke="#f5f3ff"
        strokeOpacity="0.6"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      {/* A sparkle on the top-left facet */}
      <motion.path
        d={sparkle(end)}
        fill="#ffffff"
        initial={from ? { opacity: 0 } : false}
        animate={reduce ? { opacity: 0.9 } : { opacity: [0.35, 1, 0.35] }}
        transition={reduce ? undefined : { duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: from ? 1 : 0 }}
      />

      {/* The four groups, round the outside */}
      <g className="fill-violet-700 dark:fill-violet-300" fontSize={side} fontWeight="700" letterSpacing="0.08em">
        <text x={S} y={names ? -8 : -10} textAnchor="middle">{sides.creative.label.toUpperCase()}</text>
        <text x={2 * S + 7} y={S + side / 3} textAnchor="start">{sides.technical.label.toUpperCase()}</text>
        <text x={S} y={2 * S + (names ? 16 : 21)} textAnchor="middle">{sides.operational.label.toUpperCase()}</text>
        <text x="-7" y={S + side / 3} textAnchor="end">{sides.social.label.toUpperCase()}</text>
      </g>

      {/* Their dot: white, with a halo */}
      <motion.g
        initial={from ? { x: 0, y: 0, scale: 0.3 } : false}
        animate={{ x: pos.cx - S, y: pos.cy - S, scale: 1 }}
        transition={{ duration: from ? 0.9 : 0.45, ease: easeOutSoft, delay: from ? 0.25 : 0 }}
      >
        <circle cx={S} cy={S} r="15" fill={`url(#${id}-halo)`} />
        <circle cx={S} cy={S} r="6" fill="#ffffff" stroke="#6d28d9" strokeWidth="2.5" />
      </motion.g>

      {/* Their archetype's name, in a pill above their dot */}
      {names && (
        <g transform={`translate(${pos.cx} ${pos.cy - 20})`}>
          <rect
            x={-(archetypes[diamond.archetype].name.length * 3.4 + 9)}
            y="-9"
            width={archetypes[diamond.archetype].name.length * 6.8 + 18}
            height="17"
            rx="8.5"
            fill="#4c1d95"
            fillOpacity="0.92"
          />
          <text y="3.5" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
            {archetypes[diamond.archetype].name}
          </text>
        </g>
      )}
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
          <span className="text-violet-600 dark:text-violet-300">{a.name}</span>.
        </p>
        <p className="mt-1.5 text-[15px] text-muted-foreground">{a.line}</p>
        <p className="mt-3 flex flex-wrap justify-center gap-1.5">
          {a.roles.map((r) => (
            <span key={r} className="rounded-full bg-violet-500/12 px-2.5 py-0.5 text-[13px] text-violet-800 dark:bg-violet-400/20 dark:text-violet-100">
              {r}
            </span>
          ))}
        </p>
      </motion.div>
    </div>
  );
}
