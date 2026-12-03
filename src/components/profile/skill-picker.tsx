"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";

import { ChipGroup } from "@/components/apply/chip-group";
import { easeOutSoft } from "@/components/motion/easing";
import { sideOrder, sides, skillsPerSide, type Side } from "@/content/profile";
import { DiamondShape } from "@/components/profile/diamond-card";
import { diamondFrom, nearestSides, type Point } from "@/lib/archetype";
import { cn } from "@/lib/utils";

/**
 * "What are you most fluent in?": the skills shown come from the two
 * corners of the grid nearest where the student placed themselves, up to
 * three in each, with their own additions. The other two are folded away
 * for anyone whose skills reach further. A small diamond above sharpens as
 * they pick (no archetype name yet: that's the next screen).
 */
export function SkillPicker({
  place,
  value,
  onChange,
  onError,
  describedBy,
  invalid,
}: {
  place: Point | null;
  value: Record<Side, string[]>;
  onChange: (v: Record<Side, string[]>) => void;
  onError: (msg: string) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const reduce = !!useReducedMotion();
  const near = React.useMemo(() => nearestSides(place ?? { x: 0.5, y: 0.5 }), [place]);
  const others = sideOrder.filter((s) => !near.includes(s));
  // Open the other sides straight away if they already hold picks.
  const [more, setMore] = React.useState(() => others.some((s) => value[s].length > 0));

  function set(side: Side, next: string[]) {
    if (next.length > skillsPerSide) return onError(`Up to three in ${sides[side].label}. Unpick one first.`);
    onChange({ ...value, [side]: next });
  }

  const group = (side: Side, i: number) => (
    <section key={side} aria-labelledby={`skills-${side}`} className={cn("rounded-2xl bg-muted/50 p-3.5 sm:p-4", i > 0 && "mt-2.5")}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3 px-0.5">
        <h3 id={`skills-${side}`} className="text-[14px] font-semibold">
          {sides[side].label}
          <span className="ml-2 font-normal text-muted-foreground">{sides[side].blurb}</span>
        </h3>
        <span className="shrink-0 text-[12.5px] tabular-nums text-subtle-foreground">
          {value[side].length}/{skillsPerSide}
        </span>
      </div>
      <ChipGroup
        id={i === 0 ? "answer" : `answer-${side}`}
        labelledBy={`skills-${side}`}
        describedBy={describedBy}
        options={sides[side].skills}
        value={value[side]}
        onChange={(v) => set(side, v)}
        invalid={invalid}
        allowCustom
        customPlaceholder="Add your own"
      />
    </section>
  );

  const preview = React.useMemo(() => diamondFrom(place, value), [place, value]);

  return (
    <div>
      {preview && (
        <div className="sticky top-2 z-10 -mx-2 -mt-1 mb-3 flex justify-center rounded-b-2xl bg-card py-1 text-foreground shadow-[0_8px_12px_-10px_rgb(var(--shadow-color)/0.25)]" aria-hidden="true">
          <DiamondShape diamond={preview} size={150} names={false} />
        </div>
      )}
      {near.map((s, i) => group(s, i))}
      <button
        type="button"
        onClick={() => setMore((m) => !m)}
        aria-expanded={more}
        className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13.5px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ChevronDown className={cn("size-4 transition-transform duration-300", more && "rotate-180")} aria-hidden="true" />
        {more ? "Hide other areas" : `Show ${sides[others[0]].label} and ${sides[others[1]].label} too`}
      </button>
      <AnimatePresence initial={false}>
        {more && (
          <motion.div
            initial={reduce ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: easeOutSoft }}
            className="overflow-hidden"
          >
            <div className="pt-1">{others.map((s, i) => group(s, i + 1))}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
