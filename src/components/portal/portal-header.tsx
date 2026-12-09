import Link from "next/link";

import { CoreMark } from "@/components/brand/core-mark";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { onBoard, signedIn } from "@/lib/server/board";

const navLink = "whitespace-nowrap rounded-full px-2.5 py-2 sm:px-3 text-[14px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

/**
 * Top bar for the portal and the board. On the board it offers a way back
 * to the student side; anywhere else, people signed into the board get a
 * Board link.
 */
export async function PortalHeader({ board = false }: { board?: boolean }) {
  const [boardLink, canSignOut] = await Promise.all([!board && onBoard(), signedIn()]);
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <nav aria-label="Portal" className="mx-auto flex h-16 max-w-[960px] items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="CORE Fellowship home" className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <CoreMark />
        </Link>
        <div className="flex items-center gap-0.5 sm:gap-1">
          {board ? (
            <Link href="/" className={navLink}>
              Student view
            </Link>
          ) : (
            <>
              <Link href="/portal" className={navLink}>
                My portal
              </Link>
              {boardLink && (
                <Link href="/board" className={navLink}>
                  Board
                </Link>
              )}
            </>
          )}
          {canSignOut && (
            <form action="/portal/leave" method="post">
              <button type="submit" className={navLink}>
                Sign out
              </button>
            </form>
          )}
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
