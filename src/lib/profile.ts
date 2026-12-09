/**
 * Student profile shape and validation. Shared by the application, the
 * portal editor (client) and the API routes (server).
 */
import {
  companySizeOptions,
  environmentPairs,
  DEEP_CUT,
  interestDepth,
  interestLimits,
  locationOptions,
  profileQuestions,
  sideOrder,
  skillsPerSide,
  workAuthOptions,
  type Side,
} from "@/content/profile";
import { cleanPeople } from "@/lib/company-size";
import { clamp, diamondFrom, type Diamond, type Point } from "@/lib/archetype";

export type EnvironmentChoice = "left" | "either" | "right";
export type EnvironmentKey = (typeof environmentPairs)[number]["key"];

export type StudentProfile = {
  location: string[];
  /** One answer, kept as a list like the other chip answers. */
  workAuth: string[];
  companySize: string[];
  /** Where they dragged to on the company-size scale, in people (see src/lib/company-size.ts). */
  companyPeople?: number;
  /** Where they placed themselves on the skills grid. */
  place: Point | null;
  /** Their strongest skills, by side of the grid (their own additions included). */
  skills: Record<Side, string[]>;
  /** Their top 1% interest, from broad to deep cut: ["Formula 1", "race strategy", "undercut timing at Monaco"]. */
  interest: string[];
  /**
   * How niche it is (an index into `interestDepth`): judged by the AI when
   * it's on, otherwise one level a step.
   */
  interestLevel: number;
  /** The interest as one clean line, written by the AI from the steps ("" without the AI). The board shows it first. */
  interestTitle: string;
  environment: Partial<Record<EnvironmentKey, EnvironmentChoice>>;
  /** Worked out from place and skills, never taken from the browser. */
  diamond: Diamond | null;
  /**
   * The diamond as it was when they applied. Kept as it was, so it can be
   * compared later with what the interview shows.
   */
  firstDiamond?: Diamond | null;
};

/** A question's field. */
export type ProfileField = "location" | "workAuth" | "place" | "skills" | "interest" | "environment" | "companySize";

export const emptySkills = (): Record<Side, string[]> => ({ technical: [], creative: [], operational: [], social: [] });

export const emptyProfile: StudentProfile = {
  location: [],
  workAuth: [],
  companySize: [],
  place: null,
  skills: emptySkills(),
  interest: [],
  interestLevel: 0,
  interestTitle: "",
  environment: {},
  diamond: null,
};

export const profileFields = profileQuestions.map((q) => q.field as ProfileField);

/** Fields that need an answer before the profile counts as done. */
const required: ProfileField[] = ["location", "workAuth", "place", "skills", "interest", "environment", "companySize"];

const CHOICES: EnvironmentChoice[] = ["left", "either", "right"];

function strings(v: unknown, max: number, len = 40): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const x of v) {
    if (typeof x !== "string") continue;
    const s = x.replace(/\s+/g, " ").trim().slice(0, len);
    if (s && !out.some((o) => o.toLowerCase() === s.toLowerCase())) out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

function point(v: unknown): Point | null {
  const p = v as { x?: unknown; y?: unknown } | null;
  if (!p || typeof p.x !== "number" || typeof p.y !== "number" || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  return { x: clamp(p.x), y: clamp(p.y) };
}

/**
 * Coerce anything (stored JSON, request body) into a clean profile. The
 * diamond is always worked out again from place and skills. `firstDiamond`
 * passes through only when `keepFirst` (reading storage), never from a browser.
 */
export function sanitizeProfile(input: unknown, keepFirst = false): StudentProfile {
  const p = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const env = (p.environment && typeof p.environment === "object" ? p.environment : {}) as Record<string, unknown>;
  const environment: StudentProfile["environment"] = {};
  for (const { key } of environmentPairs) {
    const c = env[key];
    if (typeof c === "string" && CHOICES.includes(c as EnvironmentChoice)) environment[key] = c as EnvironmentChoice;
  }
  const rawSkills = (p.skills && typeof p.skills === "object" && !Array.isArray(p.skills) ? p.skills : {}) as Record<string, unknown>;
  const skills = emptySkills();
  for (const side of sideOrder) skills[side] = strings(rawSkills[side], skillsPerSide);
  const place = point(p.place);
  const interest = strings(p.interest, interestLimits.steps, interestLimits.length);
  const stored = p.firstDiamond as Diamond | null | undefined;
  const companySize = strings(p.companySize, 4).filter((a) => companySizeOptions.includes(a));
  const people = companySize.length && !companySize.includes("No preference") ? cleanPeople(p.companyPeople) : null;
  return {
    location: strings(p.location, 3).filter((a) => locationOptions.includes(a)),
    workAuth: strings(p.workAuth, 1).filter((a) => workAuthOptions.includes(a)),
    companySize,
    ...(people ? { companyPeople: people } : {}),
    place,
    skills,
    interest,
    interestLevel: interest.length
      ? typeof p.interestLevel === "number" && Number.isInteger(p.interestLevel)
        ? Math.max(0, Math.min(interestDepth.length - 1, p.interestLevel))
        : levelByCount(interest.length)
      : 0,
    interestTitle: interest.length && typeof p.interestTitle === "string" ? p.interestTitle.replace(/\s+/g, " ").trim().slice(0, interestLimits.title) : "",
    environment,
    diamond: diamondFrom(place, skills),
    ...(keepFirst && stored && typeof stored === "object" && typeof stored.archetype === "string" && stored.shape ? { firstDiamond: stored } : {}),
  };
}

/** What the board shows first for an interest: the AI's clean line, or the deepest step. */
export const interestHeadline = (p: Pick<StudentProfile, "interest" | "interestTitle">) =>
  p.interestTitle || p.interest[p.interest.length - 1] || "";

/** Without the AI, each step is one level deeper. */
export const levelByCount = (steps: number) => Math.max(0, Math.min(interestDepth.length - 1, steps - 1));

/** A Deep cut moves on; so does anyone who has gone four steps, whatever the AI says. */
export const mayMoveOn = (steps: number, level: number) => level >= DEEP_CUT || steps >= 4;

export const skillCount = (p: StudentProfile) => sideOrder.reduce((n, s) => n + p.skills[s].length, 0);

export function checkProfileField(field: ProfileField, p: StudentProfile): string | undefined {
  switch (field) {
    case "location":
      return p.location.length ? undefined : "Pick at least one.";
    case "workAuth":
      return p.workAuth.length ? undefined : "Pick one.";
    case "companySize":
      return p.companySize.length ? undefined : "Drag to a size, or pick “No preference”.";
    case "place":
      return p.place ? undefined : "Tap or drag to put your dot somewhere on the grid.";
    case "skills":
      return skillCount(p) ? undefined : "Pick at least one skill.";
    case "interest":
      if (!p.interest.length) return "Type one thing you're really into.";
      return mayMoveOn(p.interest.length, p.interestLevel) ? undefined : "Not niche enough yet. Go one level deeper.";
    case "environment":
      return environmentPairs.every(({ key }) => p.environment[key])
        ? undefined
        : "Answer each row. “Either” is a fine answer.";
    default:
      return undefined;
  }
}

/** True once a question has been answered. */
export function isAnswered(field: ProfileField, p: StudentProfile) {
  return !checkProfileField(field, p);
}

/** The first question that still needs an answer, or -1 when all are done. */
export function firstMissing(p: StudentProfile) {
  return profileFields.findIndex((f) => !!checkProfileField(f, p));
}

export function profileProgress(p: StudentProfile) {
  const done = required.filter((f) => isAnswered(f, p)).length;
  return { done, total: required.length, complete: done === required.length };
}

/** The profile as the student may see it: the diamond is for the board only. */
export function forStudent(p: StudentProfile): StudentProfile {
  return { ...p, diamond: null, firstDiamond: undefined };
}
