/**
 * The diamond archetype: worked out from where a student placed
 * themselves on the grid and the skills they picked. Pure functions, so
 * the browser and the server always agree.
 *
 * The grid asks two either-or questions: x from "with people" (−1) to
 * "heads-down" (+1), y from "keeping things running" (−1) to "making new
 * things" (+1). The four skill groups sit in its corners: Creative top
 * left, Technical top right, Social bottom left, Operational bottom right.
 *
 * The diamond is that grid turned 45°, so the corners become its points:
 * Creative up, Technical right, Operational down, Social left. On the
 * diamond, x runs Social (−1) to Technical (+1) and y Operational (−1) to
 * Creative (+1). Each point and each edge between two points is an
 * archetype, and the middle is an All-rounder. The skills sharpen it: they
 * pull the dot, and stretch the shape toward the points they're in.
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
export const RING: ArchetypeKey[] = ["engineer", "builder", "artist", "storyteller", "connector", "dealmaker", "operator", "analyst"];

/** Closer to the middle than this, and nobody dominates: All-rounder. */
const MIDDLE = 0.28;
/** How much where you placed yourself counts against what your skills say. */
const PLACE_WEIGHT = 0.6;
/** Placement and skills this far apart (on a grid 2 wide) is worth asking about. */
const MISMATCH = 1.0;

export const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/** Keep a point inside the diamond (|x| + |y| ≤ 1). */
function inside(p: Point): Point {
  const l1 = Math.abs(p.x) + Math.abs(p.y);
  return l1 > 1 ? { x: p.x / l1, y: p.y / l1 } : p;
}

/** A spot on the grid, turned 45° onto the diamond. */
export function toDiamond(g: Point): Point {
  return { x: (g.x + g.y) / 2, y: (g.y - g.x) / 2 };
}

/** Where each skill group's corner is on the grid. */
const CORNER: Record<Side, Point> = {
  creative: { x: -1, y: 1 },
  technical: { x: 1, y: 1 },
  social: { x: -1, y: -1 },
  operational: { x: 1, y: -1 },
};

/** How strongly each point of the diamond is drawn, 0.15 to 1. */
export type Shape = Record<Side, number>;

/**
 * The diamond's shape: each point reaches out by how close they put
 * themselves to that corner, and further for every skill picked there.
 * Skills count for more, so someone strong in two opposite corners still
 * gets a wide diamond, not a dot stuck in the middle.
 */
export function shapeFrom(place: Point, skills: Partial<Record<Side, string[]>>): Shape {
  const out = {} as Shape;
  for (const side of Object.keys(CORNER) as Side[]) {
    const c = CORNER[side];
    const near = ((1 + place.x * c.x) * (1 + place.y * c.y)) / 4; // 1 in the corner, 0.25 in the middle
    const picked = Math.min(skills[side]?.length ?? 0, skillsPerSide) / skillsPerSide;
    out[side] = Math.round(Math.min(1, 0.15 + 0.4 * near + 0.45 * picked) * 1000) / 1000;
  }
  return out;
}

/** Where the skills point: each pick pulls toward its side. */
export function skillPoint(skills: Partial<Record<Side, string[]>>): Point | null {
  const n = (s: Side) => Math.min(skills[s]?.length ?? 0, skillsPerSide);
  const total = n("technical") + n("creative") + n("operational") + n("social");
  if (!total) return null;
  return inside({
    x: clamp((n("technical") - n("social")) / skillsPerSide),
    y: clamp((n("creative") - n("operational")) / skillsPerSide),
  });
}

export function archetypeAt(p: Point): ArchetypeKey {
  if (Math.hypot(p.x, p.y) < MIDDLE) return "allrounder";
  const deg = (Math.atan2(p.y, p.x) * 180) / Math.PI;
  const sector = Math.round(((deg + 360) % 360) / 45) % 8;
  return RING[sector];
}

export type Diamond = {
  archetype: ArchetypeKey;
  /** The final dot, on the diamond. */
  x: number;
  y: number;
  /** How far each point of the diamond reaches. */
  shape: Shape;
  /** What it was worked out from (both on the diamond), so it can be explained or redone later. */
  place: Point;
  skills: Point | null;
  /** Placement and skills disagree a lot: a good thing to ask about. */
  mismatch: boolean;
  /** Where this diamond came from: their application, or the board's read in the interview. */
  source: "application" | "interview";
  version: 2;
};

export function diamondFrom(grid: Point | null, skills: Partial<Record<Side, string[]>>): Diamond | null {
  if (!grid) return null;
  const place = toDiamond(grid);
  const s = skillPoint(skills);
  const x = s ? PLACE_WEIGHT * place.x + (1 - PLACE_WEIGHT) * s.x : place.x;
  const y = s ? PLACE_WEIGHT * place.y + (1 - PLACE_WEIGHT) * s.y : place.y;
  const mismatch = !!s && Math.hypot(place.x - s.x, place.y - s.y) > MISMATCH && Math.hypot(s.x, s.y) > MIDDLE;
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return {
    archetype: archetypeAt({ x, y }),
    x: round(x),
    y: round(y),
    shape: shapeFrom(grid, skills),
    place: { x: round(place.x), y: round(place.y) },
    skills: s ? { x: round(s.x), y: round(s.y) } : null,
    mismatch,
    source: "application",
    version: 2,
  };
}

/** The two skill groups whose corners are nearest a spot on the grid, nearest first. */
export function nearestSides(g: Point): [Side, Side] {
  const p = toDiamond(g);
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
