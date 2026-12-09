import "server-only";

import { emptyProfile, sanitizeProfile, type StudentProfile } from "@/lib/profile";
import { findIn, isOpen, slotsFrom, type Slot } from "@/lib/interviews";
import { sendBookingInvites } from "@/lib/server/invites";
import { currentUser } from "@/lib/server/session";
import { store } from "@/lib/server/store";

/**
 * The student portal: who's signed in, their profile, their interview.
 * Data lives wherever src/lib/server/store.ts points (Supabase, or
 * local files on localhost).
 *
 * Signing in is "Sign in with Google" (src/lib/server/session.ts). The
 * student is whoever applied with the signed-in email. Someone who only
 * typed their email gets just the application that same browser sent.
 */

/* ---------- identity ---------- */

export type PortalStudent = {
  id: string;
  name: string;
  email: string;
  gradYear: string;
  major: string;
  receivedAt: string;
};

/** The signed-in student's application, or null if they haven't applied (or aren't signed in). */
export async function currentStudent(): Promise<PortalStudent | null> {
  const user = await currentUser();
  if (!user) return null;
  const id = await store.applicationIdForEmail(user.email);
  if (!id) return null;
  const record = await store.getApplication(id);
  if (!record) return null;
  const a = record.application as Record<string, unknown>;
  // A typed email proves nothing, so it opens only the application this browser sent itself.
  if (!user.verified && (!user.sid || a.emailSession !== user.sid)) return null;
  const str = (v: unknown) => (typeof v === "string" ? v : Array.isArray(v) ? v.join(", ") : "");
  return {
    id,
    name: str(a.name),
    email: str(a.email),
    gradYear: str(a.gradYear),
    major: str(a.major),
    receivedAt: record.receivedAt ?? "",
  };
}

/* ---------- profile ---------- */

export async function readProfile(id: string): Promise<StudentProfile> {
  const raw = await store.readProfile(id);
  return raw ? sanitizeProfile(raw, true) : { ...emptyProfile };
}

export async function saveProfile(id: string, profile: StudentProfile) {
  await store.saveProfile(id, profile);
}

/* ---------- interviews ---------- */

/** Every bookable slot, cut from the free blocks set on the board. */
export async function loadSlots(): Promise<Slot[]> {
  return slotsFrom(await store.windows());
}

export async function bookingFor(id: string, slots?: Slot[]): Promise<Slot | null> {
  const bookings = await store.bookings();
  const slotId = Object.keys(bookings).find((k) => bookings[k] === id);
  return slotId ? findIn(slots ?? (await loadSlots()), slotId) : null;
}

export async function takenSlotIds(): Promise<string[]> {
  return Object.keys(await store.bookings());
}

/** Whether there is any time a student could book right now. */
export async function timesAreOpen(): Promise<boolean> {
  const [slots, taken] = await Promise.all([loadSlots(), takenSlotIds()]);
  return slots.some((s) => isOpen(s) && !taken.includes(s.id));
}

export class BookingError extends Error {}

/**
 * Book (or move) this student's interview. One booking per student.
 * The database refuses a time someone else holds; then the student and
 * the CORE team get a calendar invite (and a move updates it).
 */
export async function bookSlot(me: PortalStudent, slotId: string) {
  const id = me.id;
  const slots = await loadSlots();
  const slot = findIn(slots, slotId);
  if (!slot) throw new BookingError("That time doesn't exist anymore. Pick another.");
  if (!isOpen(slot)) throw new BookingError("That time is too soon to book. Pick a later one.");
  const current = await bookingFor(id, slots);
  if (current && current.id !== slotId && !isOpen(current)) {
    throw new BookingError("Your interview is too soon to move. Email us instead.");
  }
  if (current?.id === slotId) return slot;
  if (!(await store.book(id, slotId))) throw new BookingError("Someone just took that time. Pick another.");
  await sendBookingInvites(me, current, slot);
  return slot;
}

export async function cancelBooking(me: PortalStudent) {
  const current = await bookingFor(me.id);
  if (!current) return;
  if (!isOpen(current)) throw new BookingError("Your interview is too soon to cancel here. Email us instead.");
  await store.cancel(me.id);
  await sendBookingInvites(me, current, null);
}
