/**
 * The diamond archetype: worked out from where a student placed
 * themselves on the skills grid and the skills they picked. Pure
 * functions, so the browser and the server always agree.
 *
 * The grid: x from Social (−1) to Technical (+1), y from Operational (−1)
 * to Creative (+1). Each side is an archetype, each corner between two
 * sides is a blend, and the middle is an All-rounder.
 */
import { skillsPerSide, type Side } from "@/content/profile";

export type Point = { x: number; y: number };

export type ArchetypeKey =
  | "engineer"
  | "builder"
  | "artist"
  | "storyteller"
  | "connector"
  | "dealmaker"
  | "operator"
  | "analyst"
  | "allrounder";

export const archetypes: Record<ArchetypeKey, { name: string; line: string; roles: string[] }> = {
  engineer: { name: "Engineer", line: "Builds the thing. Happiest deep in code.", roles: ["Backend", "Machine learning", "Infrastructure"] },
  builder: { name: "Builder", line: "Makes things people use, end to end.", roles: ["Full-stack", "Product engineer", "Design engineer"] },
  artist: { name: "Artist", line: "Taste first. Makes it look and feel right.", roles: ["Product designer", "Video", "Brand"] },
  storyteller: { name: "Storyteller", line: "Turns a product into a story people share.", roles: ["Content", "Marketing", "Community"] },
  connector: { name: "Connector", line: "Gets people in a room and to a yes.", roles: ["Sales", "Partnerships", "Recruiting"] },
  dealmaker: { name: "Dealmaker", line: "Closes, and keeps the machine moving after.", roles: ["Business development", "Account management", "Growth"] },
  operator: { name: "Operator", line: "Keeps everything running and on track.", roles: ["Operations", "Project management", "Finance"] },
  analyst: { name: "Analyst", line: "Finds the answer in the numbers.", roles: ["Data", "Quant", "Financial modeling"] },
  allrounder: { name: "All-rounder", line: "At home everywhere. The glue on a small team.", roles: ["Founder's associate", "Chief of staff", "Generalist"] },
};

/** Going round from Technical (0°) towards Creative (90°). */
const RING: ArchetypeKey[] = ["engineer", "builder", "artist", "storyteller", "connector", "dealmaker", "operator", "analyst"];

/** Closer to the middle than this, and nobody dominates: All-rounder. */
const MIDDLE = 0.28;
/** How much where you placed yourself counts against what your skills say. */
const PLACE_WEIGHT = 0.6;
/** Placement and skills this far apart (on a grid 2 wide) is worth asking about. */
const MISMATCH = 1.0;

export const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/** Where the skills point: each pick pulls toward its side. */
export function skillPoint(skills: Partial<Record<Side, string[]>>): Point | null {
  const n = (s: Side) => Math.min(skills[s]?.length ?? 0, skillsPerSide);
  const total = n("technical") + n("creative") + n("operational") + n("social");
  if (!total) return null;
  return {
    x: clamp((n("technical") - n("social")) / skillsPerSide),
    y: clamp((n("creative") - n("operational")) / skillsPerSide),
  };
}

export function archetypeAt(p: Point): ArchetypeKey {
  if (Math.hypot(p.x, p.y) < MIDDLE) return "allrounder";
  const deg = (Math.atan2(p.y, p.x) * 180) / Math.PI;
  const sector = Math.round(((deg + 360) % 360) / 45) % 8;
  return RING[sector];
}

export type Diamond = {
  archetype: ArchetypeKey;
  /** The final dot, on the grid. */
  x: number;
  y: number;
  /** What it was worked out from, so it can be explained or redone later. */
  place: Point;
  skills: Point | null;
  /** Placement and skills disagree a lot: a good thing to ask about. */
  mismatch: boolean;
  /** Where this diamond came from. The interview will add its own later. */
  source: "application";
  version: 1;
};

export function diamondFrom(place: Point | null, skills: Partial<Record<Side, string[]>>): Diamond | null {
  if (!place) return null;
  const s = skillPoint(skills);
  const x = s ? PLACE_WEIGHT * place.x + (1 - PLACE_WEIGHT) * s.x : place.x;
  const y = s ? PLACE_WEIGHT * place.y + (1 - PLACE_WEIGHT) * s.y : place.y;
  const mismatch = !!s && Math.hypot(place.x - s.x, place.y - s.y) > MISMATCH && Math.hypot(s.x, s.y) > MIDDLE;
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return {
    archetype: archetypeAt({ x, y }),
    x: round(x),
    y: round(y),
    place: { x: round(place.x), y: round(place.y) },
    skills: s ? { x: round(s.x), y: round(s.y) } : null,
    mismatch,
    source: "application",
    version: 1,
  };
}

/** The two sides nearest a spot on the grid, nearest first. */
export function nearestSides(p: Point): [Side, Side] {
  const angles: [Side, number][] = [
    ["technical", 0],
    ["creative", 90],
    ["social", 180],
    ["operational", 270],
  ];
  const deg = ((Math.atan2(p.y, p.x) * 180) / Math.PI + 360) % 360;
  const gap = (a: number) => Math.min(Math.abs(deg - a), 360 - Math.abs(deg - a));
  const sorted = [...angles].sort((a, b) => gap(a[1]) - gap(b[1]));
  return [sorted[0][0], sorted[1][0]];
}
