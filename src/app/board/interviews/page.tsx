import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { Avatar, DateTile } from "@/components/board/board-view";
import { CoreBulb } from "@/components/brand/core-bulb";
import { portalCard } from "@/components/portal/ui";
import { archetypes } from "@/lib/archetype";
import { hasNotes } from "@/lib/interview-notes";
import { formatRange, nyDate, placeOf } from "@/lib/interviews";
import { interestHeadline } from "@/lib/profile";
import { loadApplicants, onBoard, type Applicant } from "@/lib/server/board";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Interviews" };
export const dynamic = "force-dynamic";

const yearLabel = (y: string) => (y === "Grad student" ? "Grad" : y ? `'${y.slice(-2)}` : "");

/** The board's Interviews tab: everyone with a time, in order. A row opens that interview full screen. */
export default async function InterviewsPage() {
  // The layout shows the sign-in; this is a second check.
  if (!(await onBoard())) return null;
  const now = new Date().toISOString();
  const today = nyDate(now);
  const booked = (await loadApplicants()).filter((a) => a.booking).sort((a, b) => a.booking!.start.localeCompare(b.booking!.start));
  const groups: { title: string; people: Applicant[] }[] = [
    { title: "Today", people: booked.filter((a) => nyDate(a.booking!.start) === today) },
    { title: "Coming up", people: booked.filter((a) => nyDate(a.booking!.start) > today) },
    { title: "Done", people: booked.filter((a) => nyDate(a.booking!.start) < today).reverse() },
  ].filter((g) => g.people.length);

  return (
    <main id="main" className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 pb-24 pt-8 sm:px-8">
      {groups.map((g) => (
        <section key={g.title} className="grid gap-3">
          <h2 className="text-[15px] font-medium">
            {g.title} <span className="text-muted-foreground">· {g.people.length}</span>
          </h2>
          <ul className={cn(portalCard, "divide-y divide-border overflow-hidden p-1.5")}>
            {g.people.map((a) => {
              const call = a.notes.decision;
              return (
                <li key={a.id}>
                  <Link
                    href={`/board/interviews/${a.id}`}
                    className="flex items-center gap-3.5 rounded-xl px-3 py-3 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <DateTile iso={a.booking!.start} />
                    <span className="hidden sm:block">
                      <Avatar name={a.name || a.email} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium">{a.name || a.email}</span>
                      <span className="block truncate text-[13px] text-muted-foreground">
                        {formatRange(a.booking!)} · {placeOf(a.booking!).label}
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
                        {[a.major, yearLabel(a.gradYear), a.profile.diamond && archetypes[a.profile.diamond.archetype].name, interestHeadline(a.profile)]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium",
                        call === "fellow"
                          ? "bg-emerald-600/12 text-emerald-700 dark:text-emerald-300"
                          : call === "not_now" || hasNotes(a.notes)
                            ? "bg-muted text-foreground"
                            : "text-subtle-foreground"
                      )}
                    >
                      {call === "fellow" ? "Fellow" : call === "not_now" ? "Not now" : hasNotes(a.notes) ? "Notes started" : "No notes yet"}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-subtle-foreground" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {!groups.length && (
        <div className={cn(portalCard, "grid place-items-center gap-3 px-6 py-16 text-center")}>
          <CoreBulb className="h-12 w-auto text-cta/40" />
          <p className="text-[15px] text-muted-foreground">No interviews booked yet. They show up here as applicants pick a time.</p>
        </div>
      )}
    </main>
  );
}
