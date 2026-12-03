/**
 * What the board writes down about an applicant in their interview. No
 * scores: there's no wrong answer. Instead the interviewer notes the three
 * things the interview is for, adjusts the four strengths to what they saw
 * (which gives the interview's own archetype, beside the one they applied
 * with), and makes one call: Fellow, or not now.
 */
import { sideOrder, type Side } from "@/content/profile";
import { archetypeAt, type Diamond, type Shape } from "@/lib/archetype";

export type Decision = "" | "fellow" | "not_now";

export type InterviewNotes = {
  /** What are they exceptional at? */
  strengths: string;
  /** What can they talk about for hours? */
  fascination: string;
  /** Where and how do they work best? */
  environment: string;
  /** Anything else, written during the interview. */
  notes: string;
  /** The Granola summary, pasted in afterwards. */
  granola: string;
  /** The four strengths as the interviewer read them (0 to 1), or null while untouched. */
  shape: Shape | null;
  decision: Decision;
};

export const emptyNotes: InterviewNotes = { strengths: "", fascination: "", environment: "", notes: "", granola: "", shape: null, decision: "" };

/** The three things every interview should come away with. */
export const interviewPrompts: { key: "strengths" | "fascination" | "environment"; label: string; hint: string }[] = [
  { key: "strengths", label: "Super strengths", hint: "What are they exceptional at?" },
  { key: "fascination", label: "Fascination", hint: "What can they talk about for hours?" },
  { key: "environment", label: "Environment", hint: "Where and how do they work best?" },
];

export const decisions: { key: Decision; label: string }[] = [
  { key: "", label: "Undecided" },
  { key: "fellow", label: "Fellow" },
  { key: "not_now", label: "Not now" },
];

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").slice(0, max) : "");

function shape(v: unknown): Shape | null {
  if (!v || typeof v !== "object") return null;
  const out = {} as Shape;
  for (const side of sideOrder) {
    const n = (v as Record<string, unknown>)[side];
    if (typeof n !== "number" || !Number.isFinite(n)) return null;
    out[side] = Math.max(0, Math.min(1, Math.round(n * 100) / 100));
  }
  return out;
}

/** Anything (stored JSON, a request) into clean notes. */
export function sanitizeNotes(input: unknown): InterviewNotes {
  const n = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    strengths: text(n.strengths, 2000),
    fascination: text(n.fascination, 2000),
    environment: text(n.environment, 2000),
    notes: text(n.notes, 20000),
    granola: text(n.granola, 40000),
    shape: shape(n.shape),
    decision: n.decision === "fellow" || n.decision === "not_now" ? n.decision : "",
  };
}

export const hasNotes = (n: InterviewNotes | null | undefined) =>
  !!n && !!(n.strengths.trim() || n.fascination.trim() || n.environment.trim() || n.notes.trim() || n.granola.trim() || n.shape || n.decision);

/**
 * The interview's diamond, from the four strengths as the interviewer set
 * them: the dot leans toward whichever of each opposite pair is stronger.
 */
export function diamondFromShape(s: Shape): Diamond {
  let x = s.technical - s.social;
  let y = s.creative - s.operational;
  const l1 = Math.abs(x) + Math.abs(y);
  if (l1 > 1) {
    x /= l1;
    y /= l1;
  }
  return { archetype: archetypeAt({ x, y }), x, y, shape: s, place: { x, y }, skills: null, mismatch: false, source: "interview", version: 2 };
}

/** The strengths to start adjusting from: the ones they applied with. */
export const startingShape = (applied: Diamond | null): Record<Side, number> =>
  applied?.shape ?? { technical: 0.5, creative: 0.5, operational: 0.5, social: 0.5 };
