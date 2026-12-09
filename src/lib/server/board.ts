import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { cache } from "react";

import { findIn, slotsFrom, type Slot } from "@/lib/interviews";
import { emptyNotes, sanitizeNotes, type InterviewNotes } from "@/lib/interview-notes";
import { sanitizeProfile, type StudentProfile } from "@/lib/profile";
import { judgeInterest } from "@/lib/server/interest-ai";
import { sendBoardCancellation } from "@/lib/server/invites";
import { bookingFor } from "@/lib/server/portal";
import { currentUser, isBoardEmail } from "@/lib/server/session";
import { store } from "@/lib/server/store";

/**
 * The board page (/board) for whoever runs interviews. One shared
 * password, BOARD_PASSWORD, set in .env.local or Vercel. Without it the
 * board stays locked. The cookie holds a hash of the password, so
 * changing the password signs everyone out.
 *
 * On localhost (`npm run dev`) the board is always open, so whoever is
 * building the site can switch between the board and the student side
 * freely. The live site (a production build) always asks for the password.
 */
export const BOARD_COOKIE = "core_board";

/** `npm run dev`. The board is only open without a password when it's also opened as localhost. */
export const openForDevelopers = process.env.NODE_ENV === "development";

/** Opened on this machine itself, not from another device on the same Wi-Fi. */
async function onThisMachine() {
  const host = ((await headers()).get("host") ?? "").toLowerCase();
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
}

/** True when the board is open without a password (developing on localhost). */
export async function developerAccess() {
  return openForDevelopers && (await onThisMachine());
}

function hashOf(password: string) {
  return createHash("sha256").update(`core-board:${password}`).digest("hex");
}

export function boardConfigured() {
  return !!process.env.BOARD_PASSWORD;
}

export function checkBoardPassword(password: string) {
  const real = process.env.BOARD_PASSWORD;
  if (!real) return null;
  const a = Buffer.from(hashOf(password));
  const b = Buffer.from(hashOf(real));
  return timingSafeEqual(a, b) ? hashOf(real) : null;
}

export async function onBoard() {
  if (await developerAccess()) return true;
  // Signed in with Google as one of the people who run it.
  const user = await currentUser();
  if (user?.verified && isBoardEmail(user.email)) return true;
  const real = process.env.BOARD_PASSWORD;
  if (!real) return false;
  const got = (await cookies()).get(BOARD_COOKIE)?.value ?? "";
  const want = hashOf(real);
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

/** Signed in at all (with Google, or with the board password): the top bar then offers Sign out. */
export async function signedIn() {
  if (await currentUser()) return true;
  return !!(await cookies()).get(BOARD_COOKIE)?.value;
}

export const boardCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 60,
};

export type Applicant = {
  id: string;
  receivedAt: string;
  name: string;
  email: string;
  gradYear: string;
  major: string;
  linkedin: string;
  links: string[];
  resumeId: string | null;
  referrals: { name: string; email: string }[];
  profile: StudentProfile;
  booking: Slot | null;
  /** The board's interview notes (empty until someone writes some). */
  notes: InterviewNotes;
};

/** False until supabase/interview-notes.sql has been run: the board then says so instead of the notes. */
export async function notesReady() {
  return (await allNotes()) !== null;
}

// One read of the notes per page, however many parts of the page ask.
const allNotes = cache(() => store.allNotes());

const str = (v: unknown) => (typeof v === "string" ? v : Array.isArray(v) ? v.filter((x) => typeof x === "string").join(", ") : "");

export async function loadApplicants(): Promise<Applicant[]> {
  const [apps, profiles, bookings, windows, notes] = await Promise.all([
    store.allApplications(),
    store.allProfiles(),
    store.bookings(),
    store.windows(),
    allNotes(),
  ]);
  const slots = slotsFrom(windows);
  const slotOf: Record<string, string> = {};
  for (const [slotId, appId] of Object.entries(bookings)) slotOf[appId] = slotId;
  const people = apps.map(({ id, receivedAt, application: a }) => {
    const slot = slotOf[id] ? findIn(slots, slotOf[id]) : null;
    const resume = a.resume as { id?: string } | null;
    const referrals = Array.isArray(a.referrals) ? (a.referrals as { name?: unknown; email?: unknown }[]) : [];
    return {
      id,
      receivedAt,
      name: str(a.name),
      email: str(a.email),
      gradYear: str(a.gradYear),
      major: str(a.major),
      linkedin: str(a.linkedin),
      links: Array.isArray(a.links)
        ? (a.links as unknown[]).filter((l): l is string => typeof l === "string" && /^https?:\/\//i.test(l)).slice(0, 5)
        : typeof a.workLink === "string" && a.workLink
          ? [a.workLink]
          : [],
      resumeId: typeof resume?.id === "string" ? resume.id : null,
      referrals: referrals.map((r) => ({ name: str(r.name), email: str(r.email) })).filter((r) => r.name || r.email),
      profile: sanitizeProfile(profiles[id], true),
      booking: slot,
      notes: notes?.[id] ? sanitizeNotes(notes[id]) : { ...emptyNotes },
    };
  });
  // Written once the page has gone out, so a slow AI never holds the board up. They show on the next visit.
  if (people.some((a) => a.profile.interest.length && !a.profile.interestTitle)) {
    after(() => fillInterestTitles(people, profiles));
  }
  return people;
}

/**
 * Anyone with an interest but no clean line for it (they applied before the
 * AI wrote one, or while it was down) gets one now, a few a visit, and it is
 * saved so it's only ever written once. A failure leaves the board as it was.
 */
async function fillInterestTitles(people: Applicant[], stored: Record<string, unknown>) {
  const missing = people.filter((a) => a.profile.interest.length && !a.profile.interestTitle).slice(0, 4);
  await Promise.all(
    missing.map(async (a) => {
      try {
        const judged = await judgeInterest(a.profile.interest);
        if (!judged?.headline) return;
        a.profile.interestTitle = judged.headline;
        const raw = stored[a.id];
        if (raw && typeof raw === "object") await store.saveProfile(a.id, { ...(raw as StudentProfile), interestTitle: judged.headline });
      } catch (e) {
        console.error("Interest line not written", e instanceof Error ? e.message : e);
      }
    })
  );
}


/**
 * Cancel a student's conversation from the board and ask them to rebook.
 * Returns whether the email went out, so the board can say so honestly.
 */
export async function cancelFromBoard(applicationId: string, note: string) {
  const slot = await bookingFor(applicationId);
  if (!slot) return { ok: false as const, error: "They don't have a booking anymore." };
  if (new Date(slot.end).getTime() <= Date.now()) return { ok: false as const, error: "That conversation has already happened." };
  const record = await store.getApplication(applicationId);
  if (!record) return { ok: false as const, error: "That applicant isn't there anymore." };
  await store.cancel(applicationId);
  const a = record.application as Record<string, unknown>;
  const student = {
    id: applicationId,
    name: str(a.name),
    email: str(a.email),
  };
  const sent = await sendBoardCancellation(student, slot, note.trim().slice(0, 600));
  return { ok: true as const, emailed: !sent.skipped && sent.sent > 0 && !sent.error, name: student.name || student.email };
}
