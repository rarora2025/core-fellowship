// Checks the archetype rules with plain examples. Run: npx tsx scripts/test-archetype.ts
import { archetypeAt, diamondFrom, nearestSides } from "../src/lib/archetype";

let failed = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${JSON.stringify(got)}${ok ? "" : ` (wanted ${JSON.stringify(want)})`}`);
};

check("far right is an Engineer", archetypeAt({ x: 0.9, y: 0.05 }), "engineer");
check("top-right corner is a Builder", archetypeAt({ x: 0.6, y: 0.6 }), "builder");
check("top is an Artist", archetypeAt({ x: 0, y: 0.9 }), "artist");
check("top-left is a Storyteller", archetypeAt({ x: -0.6, y: 0.6 }), "storyteller");
check("left is a Connector", archetypeAt({ x: -0.9, y: 0 }), "connector");
check("bottom-left is a Dealmaker", archetypeAt({ x: -0.6, y: -0.6 }), "dealmaker");
check("bottom is an Operator", archetypeAt({ x: 0, y: -0.9 }), "operator");
check("bottom-right is an Analyst", archetypeAt({ x: 0.6, y: -0.6 }), "analyst");
check("the middle is an All-rounder", archetypeAt({ x: 0.1, y: -0.1 }), "allrounder");

// Dev's example: Python, React, Figma, video editing, placed top-right.
const dev = diamondFrom({ x: 0.55, y: 0.5 }, { technical: ["Python", "React"], creative: ["Figma", "Video editing"] });
check("Python, React, Figma, video editing near top-right → Builder", dev?.archetype, "builder");
check("…and nothing to flag", dev?.mismatch, false);

// Placed as a designer, but every skill is sales.
const mixed = diamondFrom({ x: 0, y: 0.85 }, { social: ["Sales", "Partnerships", "Negotiation"] });
check("placed at Creative, skills all Social → flagged", mixed?.mismatch, true);

check("no placement, no diamond", diamondFrom(null, {}), null);
check("placement only still gives an archetype", diamondFrom({ x: -0.7, y: 0.05 }, {})?.archetype, "connector");

check("top-right shows Technical and Creative skills", nearestSides({ x: 0.6, y: 0.5 }), ["technical", "creative"]);
check("bottom-left shows Social and Operational skills", nearestSides({ x: -0.5, y: -0.6 }), ["operational", "social"]);
check("near the right edge shows Technical first", nearestSides({ x: 0.9, y: -0.2 })[0], "technical");

console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
