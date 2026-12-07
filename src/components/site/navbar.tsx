"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";

import { ThemeToggle } from "@/components/site/theme-toggle";
import { easeOutSoft } from "@/components/motion/easing";
import { cn } from "@/lib/utils";

export function Navbar({ board = false, signedIn = false }: { board?: boolean; signedIn?: boolean }) {
  const [scrolled, setScrolled] = React.useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.1, ease: easeOutSoft, delay: 0.15 }}
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500",
        scrolled ? "border-border/70 bg-background/80 backdrop-blur-xl" : "border-transparent"
      )}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-[1280px] items-center justify-end px-5 sm:px-8"
      >
        <div className="flex items-center gap-1.5">
          {board && (
            <Link
              href="/board"
              className="rounded-full px-3 py-2 text-[14px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              Board
            </Link>
          )}
          {signedIn && (
            <form action="/portal/leave" method="post">
              <button
                type="submit"
                className="rounded-full px-3 py-2 text-[14px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Sign out
              </button>
            </form>
          )}
          <ThemeToggle />
        </div>
      </nav>
    </motion.header>
  );
}
