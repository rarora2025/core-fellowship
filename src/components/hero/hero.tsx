"use client";

import { motion, useReducedMotion } from "framer-motion";

import { ContinueCard, StartCard, WelcomeBack } from "@/components/hero/start-card";
import { Circle, Marker, Note, Underline } from "@/components/hero/hand-drawn";
import type { Accent } from "@/components/hero/accents";
import { CoreWord } from "@/components/hero/core-word";
import { easeOutSoft } from "@/components/motion/easing";
import { heroContent } from "@/content/site";

/**
 * Quiet, centered hero. The only "visual" is the real thing:
 * the card where an application starts.
 */
export function Hero({
  accent = "marker",
  returning = null,
  signedIn = null,
}: {
  accent?: Accent;
  /** Someone who has already applied, in this browser. */
  returning?: { first: string } | null;
  /** Signed in with Google but hasn't applied yet. */
  signedIn?: { email: string } | null;
}) {
  const reduce = !!useReducedMotion();
  const rise = (delay: number, y = 16) => ({
    initial: { opacity: 0, y: reduce ? 0 : y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduce ? 0.3 : 1.6, ease: easeOutSoft, delay: reduce ? 0 : delay },
  });

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pb-16 pt-28 sm:px-8"
    >
      <div className="flex w-full max-w-[720px] flex-col items-center text-center">
        <motion.h1
          id="hero-heading"
          {...rise(0.2, 16)}
          className="relative isolate flex flex-col items-center font-display text-[clamp(2.3rem,1.5rem+2.6vw,3.6rem)] font-bold leading-[1.05] tracking-[-0.03em] text-foreground"
        >
          {accent === "note" && <Note />}
          <span className="sr-only">{heroContent.title}</span>
          <span aria-hidden="true">
            {accent === "circle" ? (
              <Circle>
                <CoreWord />
              </Circle>
            ) : (
              <CoreWord />
            )}{" "}
            {accent === "marker" ? (
              <Marker>Fellowship</Marker>
            ) : accent === "underline" ? (
              <Underline>Fellowship</Underline>
            ) : (
              "Fellowship"
            )}
          </span>
        </motion.h1>

        <motion.div {...rise(0.6, 24)} className="mt-10 w-full max-w-[420px]">
          {returning ? <WelcomeBack first={returning.first} /> : signedIn ? <ContinueCard email={signedIn.email} /> : <StartCard />}
        </motion.div>
      </div>
    </section>
  );
}
