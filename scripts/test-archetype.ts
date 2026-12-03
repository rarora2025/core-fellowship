// Checks the archetype rules with plain examples. Run: npx tsx scripts/test-archetype.ts
import { archetypeAt, diamondFrom, nearestSides, shapeFrom, toDiamond } from "../src/lib/archetype";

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

// The grid: x with people (−1) to heads-down (+1), y keeping things running (−1) to making new things (+1).
check("the grid's top-right corner is Technical on the diamond", toDiamond({ x: 1, y: 1 }), { x: 1, y: 0 });
check("the grid's top-left corner is Creative on the diamond", toDiamond({ x: -1, y: 1 }), { x: 0, y: 1 });
check("the grid's bottom-left corner is Social on the diamond", toDiamond({ x: -1, y: -1 }), { x: -1, y: 0 });

// Dev's example: Python, React, Figma, video editing, placed near "making new things".
const dev = diamondFrom({ x: 0.15, y: 0.75 }, { technical: ["Python", "React"], creative: ["Figma", "Video editing"] });
check("Python, React, Figma, video editing near the top → Builder", dev?.archetype, "builder");
check("…and nothing to flag", dev?.mismatch, false);

// Placed as a designer, but every skill is sales.
const mixed = diamondFrom({ x: -0.62, y: 0.62 }, { social: ["Sales", "Partnerships", "Negotiation"] });
check("placed at Designer, skills all Social → flagged", mixed?.mismatch, true);

check("no placement, no diamond", diamondFrom(null, {}), null);
check("placement only still gives an archetype", diamondFrom({ x: -0.7, y: -0.7 }, {})?.archetype, "connector");
check("the Full-stack dev landmark is a Builder", diamondFrom({ x: 0, y: 0.8 }, {})?.archetype, "builder");
check("the Financial analyst landmark is an Analyst", diamondFrom({ x: 0.8, y: 0 }, {})?.archetype, "analyst");

// Skills sharpen the shape: strong in two opposite corners still gets a wide diamond.
const both = shapeFrom({ x: 0, y: 0 }, { technical: ["Python", "SQL", "React"], social: ["Sales", "Writing", "Marketing"] });
check("coder and seller from the middle: Technical reaches far", both.technical >= 0.7, true);
check("…and so does Social", both.social >= 0.7, true);
check("…while Creative stays small", both.creative < 0.3, true);
const corner = shapeFrom({ x: 1, y: 1 }, {});
check("placed in the Technical corner, no skills: Technical reaches further than Social", corner.technical > corner.social, true);

check("top-right shows Technical and Creative skills", nearestSides({ x: 0.5, y: 0.6 }), ["technical", "creative"]);
check("bottom-left shows Social and Operational skills", nearestSides({ x: -0.5, y: -0.6 }), ["social", "operational"]);
check("heads-down and running things shows Operational first", nearestSides({ x: 0.7, y: -0.8 })[0], "operational");

console.log(failed ? `\n${failed} failed` : "\nall passed");
process.exit(failed ? 1 : 0);
