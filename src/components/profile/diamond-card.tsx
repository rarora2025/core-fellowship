"use client";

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

/** The diamond's filled shape: each point reaches out as far as that group is strong. */
function shapePoints(d: Diamond, grow = 1) {
  const s = d.shape ?? { creative: 0.5, technical: 0.5, operational: 0.5, social: 0.5 };
  const pts = [at(0, s.creative * grow), at(s.technical * grow, 0), at(0, -s.operational * grow), at(-s.social * grow, 0)];
  return pts.map((p) => `${p.cx},${p.cy}`).join(" ");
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
  /** Show the archetype names round the diamond (off for the live preview while picking skills). */
  names?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const dot = inDiamond(diamond.x, diamond.y);
  const pos = at(dot.x, dot.y);
  const from = reveal && !reduce;
  return (
    <svg viewBox="-34 -22 268 244" width={size} height={size} className="max-w-full overflow-visible" role="img" aria-label={`${archetypes[diamond.archetype].name} on the diamond`}>
      <defs>
        <radialGradient id="diamond-glow">
          <stop offset="0" stopColor="#559ffe" stopOpacity="0.22" />
          <stop offset="1" stopColor="#559ffe" stopOpacity="0" />
        </radialGradient>
      </defs>
      <polygon points={`${S},0 ${2 * S},${S} ${S},${2 * S} 0,${S}`} fill="url(#diamond-glow)" stroke="var(--cta)" strokeWidth="1.6" />
      <motion.polygon
        initial={from ? { points: shapePoints(diamond, 0.05) } : false}
        animate={{ points: shapePoints(diamond) }}
        transition={{ duration: from ? 0.9 : 0.45, ease: easeOutSoft, delay: from ? 0.15 : 0 }}
        fill="var(--cta)"
        fillOpacity="0.2"
        stroke="var(--cta)"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <line x1={S} y1="0" x2={S} y2={2 * S} stroke="var(--cta)" strokeOpacity="0.25" strokeDasharray="3 4" />
      <line x1="0" y1={S} x2={2 * S} y2={S} stroke="var(--cta)" strokeOpacity="0.25" strokeDasharray="3 4" />

      <text x={S} y={names ? -8 : -10} textAnchor="middle" fontSize={names ? 11 : 17} fontWeight="600" fill="currentColor">{sides.creative.label}</text>
      <text x={2 * S + 6} y={S + 4} textAnchor="start" fontSize={names ? 11 : 17} fontWeight="600" fill="currentColor">{sides.technical.label}</text>
      <text x={S} y={2 * S + (names ? 16 : 22)} textAnchor="middle" fontSize={names ? 11 : 17} fontWeight="600" fill="currentColor">{sides.operational.label}</text>
      <text x="-6" y={S + 4} textAnchor="end" fontSize={names ? 11 : 17} fontWeight="600" fill="currentColor">{sides.social.label}</text>

      {names && RING.map((r) => {
        const p = at(r.x * 0.82, r.y * 0.82);
        const on = r.key === diamond.archetype;
        return (
          <text
            key={r.key}
            x={p.cx}
            y={p.cy + 3}
            textAnchor="middle"
            fontSize={on ? 11 : 9.5}
            fontWeight={on ? 700 : 500}
            fill={on ? "var(--cta)" : "currentColor"}
            fillOpacity={on ? 1 : 0.45}
          >
            {archetypes[r.key].name}
          </text>
        );
      })}

      <motion.circle
        r="7"
        fill="var(--cta)"
        stroke="white"
        strokeWidth="2.5"
        initial={from ? { cx: S, cy: S, scale: 0.3 } : false}
        animate={{ cx: pos.cx, cy: pos.cy, scale: 1 }}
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
          <span className="text-brand-logo">{a.name}</span>.
        </p>
        <p className="mt-1.5 text-[15px] text-muted-foreground">{a.line}</p>
        <p className="mt-3 flex flex-wrap justify-center gap-1.5">
          {a.roles.map((r) => (
            <span key={r} className="rounded-full bg-cta/12 px-2.5 py-0.5 text-[13px] text-brand-deep dark:bg-cta/20 dark:text-foreground">
              {r}
            </span>
          ))}
        </p>
      </motion.div>
    </div>
  );
}
