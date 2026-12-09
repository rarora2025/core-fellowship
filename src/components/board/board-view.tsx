"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, ChevronDown, ExternalLink, FileText, Search, Star, X, Zap } from "lucide-react";

import { CoreBulb } from "@/components/brand/core-bulb";
import { Input } from "@/components/ui/input";
import { easeOutSoft } from "@/components/motion/easing";
import { portalCard } from "@/components/portal/ui";
import { environmentPairs, interestDepth, sideOrder, sides } from "@/content/profile";
import { archetypes } from "@/lib/archetype";
import { companySizeSaid } from "@/lib/company-size";
import { dayParts, formatDay, formatRange, formatShortDay, formatTime, placeOf } from "@/lib/interviews";
import { ArchetypeBlock, InterviewSection, SavingPill, useNotes } from "@/components/board/interview-notes-ui";
import { fellowsReferredBy, hasNotes, type InterviewNotes } from "@/lib/interview-notes";
import { interestHeadline, type StudentProfile } from "@/lib/profile";
import type { Applicant } from "@/lib/server/board";
import { cn } from "@/lib/utils";

export const chip = "rounded-full bg-columbia-soft px-2.5 py-0.5 text-[13px] text-columbia-ink dark:bg-brand/15 dark:text-foreground";
const quiet = "text-[13px] text-subtle-foreground";
const selectClass =
  "h-11 w-full appearance-none rounded-xl border border-input bg-card pl-3.5 pr-9 text-[14px] outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50";
// Written out in full so Tailwind sees them.
const tableCols = "md:grid-cols-[minmax(0,1.7fr)_64px_minmax(0,1.2fr)_minmax(0,1.5fr)_170px]";

/* ------------------------------------------------------------------ */
/* Sorting, grouping, status                                            */
/* ------------------------------------------------------------------ */

const SORTS = {
  newest: "Newest first",
  oldest: "Oldest first",
  name: "Name A–Z",
  interview: "Interview time",
  year: "Grad year",
} as const;
type SortKey = keyof typeof SORTS;

const GROUPS = {
  none: "No grouping",
  archetype: "Archetype",
  status: "Interview",
  year: "Grad year",
  location: "Where",
  workAuth: "Work authorization",
  size: "Company size",
} as const;
type GroupKey = keyof typeof GROUPS;

/** Groups where one person can land in several pools. */
const MANY: GroupKey[] = ["location", "size"];

type Status = "Coming up" | "Interviewed" | "Not booked yet";
const STATUS_ORDER: Status[] = ["Coming up", "Not booked yet", "Interviewed"];

function statusOf(a: Applicant, now: number): Status {
  if (!a.booking) return "Not booked yet";
  return new Date(a.booking.end).getTime() > now ? "Coming up" : "Interviewed";
}

function groupsOf(a: Applicant, key: GroupKey, now: number): string[] {
  const p = a.profile;
  const or = (v: string[], none: string) => (v.length ? v : [none]);
  switch (key) {
    case "none":
      return ["Everyone"];
    case "status":
      return [statusOf(a, now)];
    case "archetype":
      return [p.diamond ? archetypes[p.diamond.archetype].name : "No archetype yet"];
    case "year":
      return [a.gradYear || "No answer"];
    case "location":
      return or(p.location, "No answer");
    case "workAuth":
      return or(p.workAuth, "No answer");
    case "size":
      return or(p.companySize, "No answer");
  }
}

const isLeftover = (name: string) => /^(No |None )/.test(name);

function compare(sort: SortKey) {
  return (a: Applicant, b: Applicant) => {
    switch (sort) {
      case "newest":
        return b.receivedAt.localeCompare(a.receivedAt);
      case "oldest":
        return a.receivedAt.localeCompare(b.receivedAt);
      case "name":
        return a.name.localeCompare(b.name);
      case "interview":
        return (a.booking?.start ?? "~").localeCompare(b.booking?.start ?? "~");
      case "year":
        return (a.gradYear || "~").localeCompare(b.gradYear || "~");
    }
  };
}

export function envWords(p: Applicant["profile"]) {
  return environmentPairs
    .map(({ key, left, right }) => {
      const c = p.environment[key];
      return c === "left" ? left : c === "right" ? right : c === "either" ? `${left} or ${right}` : "";
    })
    .filter(Boolean);
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

const yearLabel = (y: string) => (y === "Grad student" ? "Grad" : y ? `'${y.slice(-2)}` : "");

/* ------------------------------------------------------------------ */
/* Small pieces                                                         */
/* ------------------------------------------------------------------ */

export function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold",
        size === "lg" ? "size-14 bg-white/20 text-[18px] text-white" : "size-9 bg-cta/12 text-[13px] text-brand-deep dark:bg-cta/20"
      )}
    >
      {initials(name)}
    </span>
  );
}

/** A tiny calendar tile, like the booking page's day strip. */
export function DateTile({ iso, on = false }: { iso: string; on?: boolean }) {
  const p = dayParts(iso);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex w-12 shrink-0 flex-col items-center rounded-xl border py-1 leading-tight",
        on ? "border-white/40 bg-white/15 text-white" : "border-border bg-card"
      )}
    >
      <span className={cn("text-[10px] font-semibold uppercase tracking-[0.08em]", on ? "text-white/80" : "text-muted-foreground")}>{p.weekday}</span>
      <span className="font-display text-[18px] font-bold">{p.day}</span>
    </span>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3">
      <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{title}</h3>
      <dl className="grid gap-2.5">{children}</dl>
    </section>
  );
}

export function Row({ label, values }: { label: string; values: string[] }) {
  if (!values.length) return null;
  return (
    <div className="grid gap-1.5 sm:grid-cols-[110px_1fr] sm:gap-3">
      <dt className={cn(quiet, "pt-0.5")}>{label}</dt>
      <dd className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className={chip}>
            {v}
          </span>
        ))}
      </dd>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* One person, in full (the pop-out)                                     */
/* ------------------------------------------------------------------ */

/**
 * Their top 1% interest: one clean line first (the AI's, or the deepest step
 * when there's none). Press it to see the train of thought that led there.
 */
export function Interest({ p }: { p: StudentProfile }) {
  const [open, setOpen] = React.useState(false);
  const steps = p.interest;
  const canOpen = steps.length > 1 || !!p.interestTitle;
  return (
    <div>
      <button
        type="button"
        onClick={() => canOpen && setOpen((o) => !o)}
        aria-expanded={canOpen ? open : undefined}
        className={cn(
          "-mx-2 flex w-[calc(100%+1rem)] items-start justify-between gap-3 rounded-xl px-2 py-1.5 text-left transition-colors",
          canOpen ? "hover:bg-muted/60" : "cursor-default"
        )}
      >
        <span className="min-w-0">
          <span className="block text-[16px] font-medium leading-snug">{interestHeadline(p)}</span>
          <span className="mt-0.5 block text-[13px] text-muted-foreground">
            {interestDepth[p.interestLevel]}
            {canOpen && <> · {open ? "Hide" : "Show"} how they got there</>}
          </span>
        </span>
        {canOpen && <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-300", open && "rotate-180")} aria-hidden="true" />}
      </button>
      {open && (
        <ol className="mt-2 grid gap-1.5 border-l-2 border-border pl-4">
          {steps.map((v, i) => (
            <li key={`${v}-${i}`} className={cn("text-[14px] leading-snug", i === steps.length - 1 ? "text-foreground" : "text-muted-foreground")}>
              {v}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Everyone who named this person as a referral, matched by email. */
export function referrersOf(a: Applicant, everyone: Applicant[]) {
  const email = a.email.trim().toLowerCase();
  if (!email) return [];
  return everyone
    .filter((o) => o.id !== a.id && o.referrals.some((r) => r.email.trim().toLowerCase() === email))
    .map((o) => o.name || o.email);
}

/**
 * One icon with its count to the left; with nothing to count it is an empty
 * outline, or left out. Pressing it lists the people behind the number.
 */
function CountMark({
  names,
  heading,
  none,
  icon: Icon,
  tone,
  cutout,
  className,
}: {
  names: string[];
  /** Said above the names. */
  heading: string;
  /** Said when there are no names. */
  none: string;
  icon: typeof Star;
  tone: string;
  cutout?: boolean;
  className?: string;
}) {
  const [at, setAt] = React.useState<{ top: number; left: number } | null>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  const count = names.length;

  React.useEffect(() => {
    if (!at) return;
    const close = () => setAt(null);
    const inside = (t: EventTarget | null) =>
      t instanceof Node && (!!button.current?.contains(t) || !!list.current?.contains(t));
    const away = (e: PointerEvent) => !inside(e.target) && close();
    const moved = (e: Event) => !inside(e.target) && close();
    // Caught first, so Escape closes the list and not the applicant behind it.
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", away);
    window.addEventListener("keydown", key, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", moved, true);
    return () => {
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", moved, true);
    };
  }, [at]);

  if (!count && !cutout) return null;
  const said = count ? `${heading}: ${names.join(", ")}` : none;
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={!!at}
        onClick={(e) => {
          e.stopPropagation();
          if (at) return setAt(null);
          const r = e.currentTarget.getBoundingClientRect();
          setAt({ top: r.bottom + 8, left: Math.max(12, Math.min(r.left, window.innerWidth - 272)) });
        }}
        className={cn(
          "-my-1.5 inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md py-1.5 align-middle outline-none transition-opacity hover:opacity-70 focus-visible:ring-[3px] focus-visible:ring-ring/50",
          count ? tone : "text-brand/40",
          className
        )}
      >
        <span className="sr-only">{said}</span>
        {count > 0 && (
          <span className="text-[0.8em] font-semibold tabular-nums leading-none" aria-hidden="true">
            {count}
          </span>
        )}
        <Icon className={cn("size-[0.9em]", count ? "fill-current" : "fill-none stroke-[1.75]")} aria-hidden="true" />
      </button>
      {at &&
        createPortal(
          <div
            ref={list}
            role="dialog"
            aria-label={heading}
            style={at}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-[60] w-max max-w-[260px] rounded-xl border border-border bg-card px-3.5 py-3 text-left text-[13.5px] leading-snug text-foreground"
          >
            {count ? (
              <>
                <p className={quiet}>{heading}</p>
                <ul className="mt-1.5 grid gap-1">
                  {names.map((n, i) => (
                    <li key={i} className="font-medium">
                      {n}
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-muted-foreground">{none}</p>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

/** A star with how many people referred them; pressing it says who. */
export function ReferralStars({ names, className, cutout }: { names: string[]; className?: string; cutout?: boolean }) {
  return (
    <CountMark names={names} heading="Referred by" none="No one has referred them yet." icon={Star} tone="text-brand-deep" cutout={cutout} className={className} />
  );
}

/** A bolt with how many Fellows they referred, the boost applicants are promised; pressing it says who. */
export function BoostBolts({ fellows, className, cutout }: { fellows: string[]; className?: string; cutout?: boolean }) {
  return (
    <CountMark names={fellows} heading="Referred, now Fellows" none="Nobody they referred is a Fellow yet." icon={Zap} tone="text-columbia-ink" cutout={cutout} className={className} />
  );
}

function Person({
  a,
  notes,
  onNotes,
  notesReady,
  onSave,
  busy,
  aiError,
  referredBy,
  boosts,
  onClose,
}: {
  a: Applicant;
  notes: InterviewNotes;
  onNotes: (n: InterviewNotes) => void;
  notesReady: boolean;
  onSave: (override?: InterviewNotes) => void;
  busy: "" | "saving" | "reading";
  aiError: string;
  referredBy: string[];
  /** Fellows this person referred. */
  boosts: string[];
  onClose: () => void;
}) {
  const reduce = !!useReducedMotion();
  const p = a.profile;
  React.useEffect(() => {
    // Escape closes the panel, but not while someone is typing notes.
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key === "Escape" && !(el && /^(TEXTAREA|INPUT|SELECT)$/.test(el.tagName))) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Pills that sit on the header's blue.
  const link =
    "inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/40 px-4 text-[14px] font-medium text-white transition-colors hover:bg-white/10";

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/45 backdrop-blur-[2px] lg:items-center lg:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label={a.name}
        initial={{ y: reduce ? 0 : 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: reduce ? 0 : 16, opacity: 0 }}
        transition={{ duration: 0.35, ease: easeOutSoft }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[1360px] flex-col overflow-hidden bg-background lg:h-auto lg:max-h-[calc(100svh-2.5rem)] lg:rounded-[24px] lg:border lg:border-border"
      >
        {/* Header band: who they are, when they're booked, their files, in one row */}
        <div className="relative shrink-0 overflow-hidden bg-cta px-5 py-4 text-white sm:px-7">
          <CoreBulb className="pointer-events-none absolute -right-2 -top-6 h-32 w-auto text-white/15" />
          <div className="relative flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex min-w-0 items-center gap-3.5">
              <Avatar name={a.name || a.email} size="lg" />
              <div className="min-w-0">
                <h2 className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em]">
                  <ReferralStars names={referredBy} className="mr-2 text-[16px] text-white" />
                  <BoostBolts fellows={boosts} className="mr-2 text-[16px] text-white" />
                  {a.name || a.email}
                </h2>
                <p className="mt-0.5 text-[13.5px] text-white/85">
                  {[a.gradYear && (a.gradYear === "Grad student" ? "Grad student" : `Class of ${a.gradYear}`), a.major, a.email].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/12 px-3 py-2 text-[13.5px]">
              {a.booking ? (
                <>
                  <DateTile iso={a.booking.start} on />
                  <div className="min-w-0">
                    <p className="font-medium">
                      {formatDay(a.booking.start)}, {formatRange(a.booking)}
                    </p>
                    <p className="text-white/80">{placeOf(a.booking).label}</p>
                  </div>
                </>
              ) : (
                <p className="px-1 text-white/85">Hasn&apos;t booked a conversation yet.</p>
              )}
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {a.resumeId && (
                <a href={`/api/board/resume/${a.resumeId}`} target="_blank" rel="noreferrer" className={cn(link, "bg-white font-medium text-[#1d4f99] hover:bg-white/90")}>
                  <FileText className="size-4" aria-hidden="true" />
                  Resume
                </a>
              )}
              {a.linkedin && (
                <a href={a.linkedin} target="_blank" rel="noreferrer" className={link}>
                  LinkedIn
                  <ExternalLink className="size-3.5 opacity-80" aria-hidden="true" />
                </a>
              )}
              {a.links.map((l) => (
                <a key={l} href={l} target="_blank" rel="noreferrer" className={link}>
                  {l.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").slice(0, 28)}
                  <ExternalLink className="size-3.5 opacity-80" aria-hidden="true" />
                </a>
              ))}
              {notesReady && (
                <Link href={`/board/interviews/${a.id}`} className={link}>
                  Full screen
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                autoFocus
                className="grid size-10 place-items-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white"
              >
                <X className="size-[18px]" />
              </button>
            </div>
          </div>
        </div>

        {/* Everything about them at once: who they are, what they said, your notes */}
        <div className="grid min-h-0 flex-1 gap-x-8 gap-y-7 overflow-y-auto px-5 py-6 sm:px-7 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.15fr)] lg:overflow-hidden">
          <div className="grid content-start gap-6 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            <ArchetypeBlock
              applied={p.diamond}
              notes={notes}
              onNotes={onNotes}
              ready={notesReady}
              size={260}
              stacked
              reading={busy === "reading"}
              aiError={aiError}
              onAskAi={() => onSave({ ...notes, shapeBy: "", reason: "" })}
            />
            {p.interest.length > 0 && (
              <Section title="Top 1% interest">
                <Interest p={p} />
              </Section>
            )}
          </div>

          <div className="grid content-start gap-6 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            <Section title="Most fluent in">
              {sideOrder.map((side) => (
                <Row key={side} label={sides[side].label} values={p.skills[side]} />
              ))}
            </Section>
            <Section title="How they like to work">
              <Row label="Style" values={envWords(p)} />
              <Row label="Company size" values={companySizeSaid(p)} />
            </Section>
            <Section title="Logistics">
              <Row label="Where" values={p.location} />
              <Row label="Work auth" values={p.workAuth} />
              {a.referrals.length > 0 && <Row label="Would refer" values={a.referrals.map((r) => r.name || r.email)} />}
              {/* Applicants are told a referral that becomes a Fellow boosts the referrer: these are the people to boost. */}
              {referredBy.length > 0 && <Row label="Referred by" values={referredBy} />}
              {boosts.length > 0 && <Row label="Boost from" values={boosts} />}
              <Row label="Applied" values={[new Date(a.receivedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })]} />
            </Section>
          </div>

          <div className="grid content-start lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            <InterviewSection notes={notes} onNotes={onNotes} ready={notesReady} onSave={() => onSave()} busy={busy} compact />
          </div>
        </div>
      </motion.aside>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* The board                                                            */
/* ------------------------------------------------------------------ */

function Picker<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <label className="relative flex min-w-0 items-center">
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={selectClass} aria-label={label}>
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>
            {k === "none" ? options[k] : `${label}: ${options[k]}`}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted-foreground" aria-hidden="true" />
    </label>
  );
}

type StatKey = "all" | Status;

/** Everyone who applied: numbers, who's next, then the table to search, sort and pool. */
export function BoardView({
  applicants,
  notesReady,
}: {
  applicants: Applicant[];
  /** False until the interview notes table exists. */
  notesReady: boolean;
}) {
  const reduce = !!useReducedMotion();
  const { notesBy, editNotes, saving, save, reading, aiError } = useNotes(() => Object.fromEntries(applicants.map((a) => [a.id, a.notes])));
  // The boost follows the Fellow call as it stands on this page, so it shows the moment someone is marked.
  const boostsOf = (a: Applicant) => fellowsReferredBy(a, applicants, (o) => (notesBy[o.id] ?? o.notes).decision);
  const [q, setQ] = React.useState("");
  const [stat, setStat] = React.useState<StatKey>("all");
  const [sort, setSort] = React.useState<SortKey>("newest");
  const [group, setGroup] = React.useState<GroupKey>("none");
  const [open, setOpen] = React.useState<Applicant | null>(null);
  const [now] = React.useState(() => Date.now());

  // Remember how each of you likes the board laid out (this browser only).
  React.useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("core:board") ?? "{}");
      if (saved.sort in SORTS) setSort(saved.sort);
      if (saved.group in GROUPS) setGroup(saved.group);
    } catch {}
  }, []);
  React.useEffect(() => {
    try {
      localStorage.setItem("core:board", JSON.stringify({ sort, group }));
    } catch {}
  }, [sort, group]);

  const counts = React.useMemo(() => {
    const c: Record<StatKey, number> = { all: applicants.length, "Coming up": 0, Interviewed: 0, "Not booked yet": 0 };
    for (const a of applicants) c[statusOf(a, now)]++;
    return c;
  }, [applicants, now]);

  const upcoming = React.useMemo(
    () =>
      applicants
        .filter((a) => statusOf(a, now) === "Coming up")
        .sort((a, b) => a.booking!.start.localeCompare(b.booking!.start))
        .slice(0, 8),
    [applicants, now]
  );

  const shown = React.useMemo(() => {
    const text = q.trim().toLowerCase();
    return applicants
      .filter((a) => {
        if (stat !== "all" && statusOf(a, now) !== stat) return false;
        if (!text) return true;
        const p = a.profile;
        return [
          a.name,
          a.email,
          a.major,
          a.gradYear,
          p.diamond ? archetypes[p.diamond.archetype].name : "",
          ...sideOrder.flatMap((side) => p.skills[side]),
          ...p.interest,
          p.interestTitle,
          ...p.location,
        ]
          .join(" ")
          .toLowerCase()
          .includes(text);
      })
      .sort(compare(sort));
  }, [applicants, q, stat, sort, now]);

  const pools = React.useMemo(() => {
    const map = new Map<string, Applicant[]>();
    for (const a of shown) for (const g of groupsOf(a, group, now)) map.set(g, [...(map.get(g) ?? []), a]);
    const entries = [...map.entries()];
    if (group === "status") entries.sort((x, y) => STATUS_ORDER.indexOf(x[0] as Status) - STATUS_ORDER.indexOf(y[0] as Status));
    else if (group !== "none")
      entries.sort((x, y) => Number(isLeftover(x[0])) - Number(isLeftover(y[0])) || y[1].length - x[1].length || x[0].localeCompare(y[0]));
    return entries;
  }, [shown, group, now]);

  const stats: { key: StatKey; label: string }[] = [
    { key: "all", label: "Applied" },
    { key: "Coming up", label: "Coming up" },
    { key: "Interviewed", label: "Interviewed" },
    { key: "Not booked yet", label: "Not booked yet" },
  ];

  return (
    <main id="main" className="mx-auto w-full max-w-[1200px] px-4 pb-24 pt-8 sm:px-8">
      {/* Numbers, which also filter */}
      <div role="radiogroup" aria-label="Show" className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        {stats.map((s) => {
          const on = stat === s.key;
          return (
            <button
              key={s.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setStat(on && s.key !== "all" ? "all" : s.key)}
              className={cn(
                "relative overflow-hidden rounded-[20px] border p-4 text-left outline-none transition-[background-color,border-color,color] duration-300 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-5",
                on ? "border-cta bg-cta text-white" : "border-border bg-card hover:border-cta/50"
              )}
            >
              {on && s.key === "all" && <CoreBulb className="pointer-events-none absolute -bottom-6 -right-1 h-24 w-auto text-white/15" />}
              <span className={cn("relative block text-[13px]", on ? "text-white/85" : "text-muted-foreground")}>{s.label}</span>
              <span className="relative mt-1 block font-display text-[32px] font-bold leading-none tracking-[-0.02em]">{counts[s.key]}</span>
            </button>
          );
        })}
      </div>

      {/* Who's next */}
      {upcoming.length > 0 && (
        <section aria-labelledby="next" className="mt-10">
          <h2 id="next" className="text-[16px] font-medium tracking-[-0.01em]">
            Next up
          </h2>
          <ol className="mt-3 flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:thin]">
            {upcoming.map((a) => (
              <li key={a.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setOpen(a)}
                  className={cn(portalCard, "flex w-[260px] items-center gap-3 p-3 text-left outline-none transition-colors hover:border-cta/50 focus-visible:ring-[3px] focus-visible:ring-ring/50")}
                >
                  <DateTile iso={a.booking!.start} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium">{a.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {formatTime(a.booking!.start)} · {placeOf(a.booking!).label}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Tools */}
      <div className="mt-10 flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            aria-label="Search applicants"
            placeholder="Search names, majors, archetypes, skills, interests…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-11 pl-10"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          <Picker label="Group by" value={group} options={GROUPS} onChange={setGroup} />
          <Picker label="Sort" value={sort} options={SORTS} onChange={setSort} />
        </div>
      </div>

      {MANY.includes(group) && (
        <p className={cn(quiet, "mt-3 px-1")}>Someone who picked more than one shows up in each pool they picked.</p>
      )}

      {/* The table */}
      <div className="mt-6 grid gap-8 pl-10 sm:pl-[72px] xl:pl-0">
        {pools.map(([name, people]) => (
          <motion.section
            key={`${group}:${name}`}
            aria-label={name}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: easeOutSoft }}
          >
            {group !== "none" && (
              <h2 className="mb-2.5 flex items-center gap-2 px-1 text-[16px] font-medium tracking-[-0.01em]">
                {name}
                <span className="rounded-full bg-columbia-soft px-2 py-0.5 text-[12px] font-semibold text-brand-deep dark:bg-brand/15">{people.length}</span>
              </h2>
            )}
            <div className={cn(portalCard, "p-1.5")}>
              <div className={cn("hidden gap-4 px-3.5 pb-2 pt-2.5 md:grid", tableCols, quiet)} aria-hidden="true">
                <span>Name</span>
                <span>Year</span>
                <span>Archetype</span>
                <span>Top 1% interest</span>
                <span className="text-right">Interview</span>
              </div>
              <ul className="divide-y divide-border">
                {people.map((a) => (
                  <li key={a.id} className="relative">
                    {/* Stars and bolts sit outside the table, to the left of the row */}
                    <span className="absolute right-full top-1/2 mr-3.5 flex -translate-y-1/2 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-1">
                      <ReferralStars names={referrersOf(a, applicants)} cutout className="w-[30px] justify-end text-[16px]" />
                      <BoostBolts fellows={boostsOf(a)} cutout className="w-[30px] justify-end text-[16px]" />
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(a)}
                      className={cn(
                        "grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 rounded-xl px-3.5 py-3 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                        tableCols
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar name={a.name || a.email} />
                        <span className="min-w-0">
                          <span className="flex min-w-0 items-center gap-1.5 text-[15px] font-medium">
                            <span className="truncate">{a.name || a.email}</span>
                            {notesBy[a.id]?.decision === "fellow" && (
                              <span className="shrink-0 rounded-full bg-emerald-600/12 px-2 py-px text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300">Fellow</span>
                            )}
                            {notesBy[a.id]?.decision !== "fellow" && hasNotes(notesBy[a.id]) && (
                              <span className="size-1.5 shrink-0 rounded-full bg-violet-500" title="Has interview notes" />
                            )}
                          </span>
                          <span className="block truncate text-[13px] text-muted-foreground">{a.major}</span>
                        </span>
                      </span>
                      <span className="hidden text-[14px] text-muted-foreground md:block">{yearLabel(a.gradYear)}</span>
                      <span className="hidden min-w-0 flex-wrap gap-1 md:flex">
                        {a.profile.diamond ? (
                          <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-violet-500/10 px-2.5 py-0.5 text-[12.5px] font-medium text-violet-800 dark:bg-violet-400/20 dark:text-violet-100">
                            <span className="size-1.5 shrink-0 rotate-45 bg-violet-600 dark:bg-violet-300" aria-hidden="true" />
                            {archetypes[a.profile.diamond.archetype].name}
                          </span>
                        ) : (
                          <span className={quiet}>—</span>
                        )}
                        {a.profile.diamond?.mismatch && (
                          <span className="self-center text-[12px] text-amber-700 dark:text-amber-300" title="Placement and skills disagree">
                            ask
                          </span>
                        )}
                      </span>
                      <span className="hidden min-w-0 md:block">
                        {a.profile.interest.length ? (
                          <>
                            <span className="block truncate text-[14px]">{interestHeadline(a.profile)}</span>
                            <span className="block truncate text-[13px] text-muted-foreground">{interestDepth[a.profile.interestLevel]}</span>
                          </>
                        ) : (
                          <span className={quiet}>—</span>
                        )}
                      </span>
                      <span className="flex items-center justify-end gap-2 text-right">
                        {a.booking ? (
                          <span className="min-w-0">
                            <span
                              className={cn(
                                "inline-block rounded-full px-2.5 py-0.5 text-[13px] font-medium",
                                statusOf(a, now) === "Coming up" ? "bg-cta/12 text-brand-deep dark:bg-cta/20" : "bg-muted text-muted-foreground"
                              )}
                            >
                              {formatShortDay(a.booking.start)} · {formatTime(a.booking.start)}
                            </span>
                            <span className={cn(quiet, "mt-0.5 block")}>{placeOf(a.booking).label}</span>
                          </span>
                        ) : (
                          <span className={quiet}>Not booked</span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </motion.section>
        ))}
        {!shown.length && (
          <div className={cn(portalCard, "flex flex-col items-center gap-3 p-10 text-center")}>
            <CoreBulb className="h-12 w-auto text-cta/40" />
            <p className="text-[15px] text-muted-foreground">
              {applicants.length ? "No one matches that." : "No applicants yet. They'll show up here as they apply."}
            </p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <Person
            key={open.id}
            a={open}
            notes={notesBy[open.id] ?? open.notes}
            onNotes={(n) => editNotes(open.id, n)}
            notesReady={notesReady}
            onSave={(override) => void save(open.id, override)}
            busy={reading === open.id ? "reading" : saving === "saving" ? "saving" : ""}
            aiError={aiError}
            referredBy={referrersOf(open, applicants)}
            boosts={boostsOf(open)}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>
      {open && <SavingPill saving={saving} />}
    </main>
  );
}
