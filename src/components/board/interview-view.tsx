"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink, FileText } from "lucide-react";

import { BoostBolts, Interest, ReferralStars, Row, Section, envWords } from "@/components/board/board-view";
import { ArchetypeBlock, InterviewSection, savingWords, useNotes } from "@/components/board/interview-notes-ui";
import { sideOrder, sides } from "@/content/profile";
import { formatDay, formatRange, placeOf } from "@/lib/interviews";
import type { Applicant } from "@/lib/server/board";
import { cn } from "@/lib/utils";

const link = "inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-[14px] transition-colors hover:bg-muted";

/**
 * One interview, full screen. Notes on the right (first on a phone), who
 * they are on the left, and nothing else on the page. The notes are the
 * same ones the applicant's panel on the board shows.
 */
export function InterviewView({
  a,
  notesReady,
  referredBy,
  boosts,
  next,
}: {
  a: Applicant;
  notesReady: boolean;
  referredBy: string[];
  /** Fellows this person referred. */
  boosts: string[];
  next: { id: string; name: string } | null;
}) {
  const { notesBy, editNotes, saving, save, reading, aiError } = useNotes(() => ({ [a.id]: a.notes }));
  const notes = notesBy[a.id] ?? a.notes;
  const onNotes = (n: typeof notes) => editNotes(a.id, n);
  const p = a.profile;

  return (
    <main id="main" className="mx-auto w-full max-w-[1280px] px-4 pb-24 pt-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/board/interviews" className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[14px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Interviews
        </Link>
        <div className="flex items-center gap-3">
          <span role="status" className={cn("text-[13px]", saving === "failed" ? "font-medium text-destructive" : "text-muted-foreground")}>
            {savingWords(saving)}
          </span>
          {next && (
            <Link href={`/board/interviews/${next.id}`} className={link}>
              Next: {next.name}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <header className="mt-4">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(1.6rem,1.3rem+1.2vw,2.2rem)] font-bold leading-tight tracking-[-0.02em]">
            {a.name || a.email}
            <ReferralStars count={referredBy.length} className="ml-2 text-[18px]" />
            <BoostBolts fellows={boosts} className="ml-2 text-[18px]" />
          </h1>
          <p className="text-[14.5px] text-muted-foreground">
            {[a.gradYear && (a.gradYear === "Grad student" ? "Grad student" : `Class of ${a.gradYear}`), a.major].filter(Boolean).join(" · ")}
            {a.booking && (
              <>
                {" · "}
                {formatDay(a.booking.start)}, {formatRange(a.booking)} · {placeOf(a.booking).label}
              </>
            )}
          </p>
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
        {/* Your notes: first on a phone, on the right on a laptop */}
        <div className="grid content-start gap-8 lg:order-2">
          <InterviewSection
            notes={notes}
            onNotes={onNotes}
            ready={notesReady}
            onSave={() => void save(a.id)}
            busy={reading ? "reading" : saving === "saving" ? "saving" : ""}
          />
        </div>

        {/* Who they are */}
        <div className="grid content-start gap-8 lg:order-1">
          <ArchetypeBlock
            applied={p.diamond}
            notes={notes}
            onNotes={onNotes}
            ready={notesReady}
            size={300}
            stacked
            reading={!!reading}
            aiError={aiError}
            onAskAi={() => void save(a.id, { ...notes, shapeBy: "", reason: "" })}
          />
          {p.interest.length > 0 && (
            <Section title="Top 1% interest">
              <Interest p={p} />
            </Section>
          )}
          <Section title="Most fluent in">
            {sideOrder.map((side) => (
              <Row key={side} label={sides[side].label} values={p.skills[side]} />
            ))}
          </Section>
          <Section title="How they like to work">
            <Row label="Style" values={envWords(p)} />
            <Row label="Company size" values={p.companySize.map((c) => (c === "No preference" ? "Any size" : c))} />
          </Section>
          <Section title="Logistics">
            <Row label="Where" values={p.location} />
            <Row label="Work auth" values={p.workAuth} />
            {a.referrals.length > 0 && <Row label="Would refer" values={a.referrals.map((r) => r.name || r.email)} />}
            {referredBy.length > 0 && <Row label="Referred by" values={referredBy} />}
            {boosts.length > 0 && <Row label="Boost from" values={boosts} />}
          </Section>
          <div className="flex flex-wrap gap-2 border-t border-border pt-6">
            {a.resumeId && (
              <a href={`/api/board/resume/${a.resumeId}`} target="_blank" rel="noreferrer" className={cn(link, "border-cta bg-cta font-medium text-white hover:bg-cta/90")}>
                <FileText className="size-4" aria-hidden="true" />
                Resume
              </a>
            )}
            {a.linkedin && (
              <a href={a.linkedin} target="_blank" rel="noreferrer" className={link}>
                LinkedIn
                <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </a>
            )}
            {a.links.map((l) => (
              <a key={l} href={l} target="_blank" rel="noreferrer" className={link}>
                {l.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").slice(0, 32)}
                <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
