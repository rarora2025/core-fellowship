/**
 * The company-size scale: one drag from a one-person company to 500+,
 * with the three original sizes as checkpoints. Each size takes a third
 * of the scale, so "Tiny" isn't squeezed into a sliver.
 * No page and no database in here.
 */
import { companySizeOptions } from "@/content/profile";

export const NO_PREFERENCE = "No preference";
/** The three sizes on the scale, smallest first. */
export const sizeNames = companySizeOptions.filter((o) => o !== NO_PREFERENCE);
/** People at the start of each third, and at the very end. */
const STOPS = [1, 10, 50, 500];
export const MOST_PEOPLE = STOPS[3];

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function tidy(n: number) {
  if (n < 10) return Math.max(1, Math.round(n));
  if (n < 50) return Math.round(n / 5) * 5;
  if (n < 200) return Math.round(n / 10) * 10;
  return Math.min(MOST_PEOPLE, Math.round(n / 50) * 50);
}

/** A spot on the scale (0 to 1) → how many people. */
export function peopleAt(t: number) {
  const c = clamp01(t) * 3;
  const third = Math.min(2, Math.floor(c));
  return tidy(STOPS[third] * Math.pow(STOPS[third + 1] / STOPS[third], c - third));
}

/** How many people → its spot on the scale (0 to 1). */
export function spotOf(people: number) {
  const n = Math.max(1, Math.min(MOST_PEOPLE, people));
  const third = n < STOPS[1] ? 0 : n < STOPS[2] ? 1 : 2;
  return (third + Math.log(n / STOPS[third]) / Math.log(STOPS[third + 1] / STOPS[third])) / 3;
}

/** Which of the three sizes a headcount is: under 10, 10 to 50, 50 and up. */
export const sizeIndex = (people: number) => (people < STOPS[1] ? 0 : people < STOPS[2] ? 1 : 2);
export const sizeOf = (people: number) => sizeNames[sizeIndex(people)];

/** The checkpoints: the middle of each third. */
export const checkpoints = sizeNames.map((name, i) => {
  const at = (i + 0.5) / 3;
  const [label, range = ""] = name.replace(/\)$/, "").split(" (");
  return { name, label, range, at, people: peopleAt(at) };
});

export function peopleSaid(people: number) {
  if (people >= MOST_PEOPLE) return `${MOST_PEOPLE}+ people`;
  return people === 1 ? "Just one person" : `About ${people} people`;
}

/** A stored headcount, or null when it isn't one. */
export function cleanPeople(v: unknown) {
  return typeof v === "number" && Number.isFinite(v) && v >= 1 ? Math.min(MOST_PEOPLE, Math.round(v)) : null;
}

/** What the board reads: the size, and the headcount when they dragged to one. */
export function companySizeSaid(p: { companySize: string[]; companyPeople?: number | null }) {
  const sizes = p.companySize.map((c) => (c === NO_PREFERENCE ? "Any size" : c));
  const people = cleanPeople(p.companyPeople);
  return people && p.companySize.length && !p.companySize.includes(NO_PREFERENCE) ? [...sizes, peopleSaid(people)] : sizes;
}
