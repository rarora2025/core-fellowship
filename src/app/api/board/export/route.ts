import { companySizeSaid } from "@/lib/company-size";
import { environmentPairs, interestDepth } from "@/content/profile";
import { archetypes } from "@/lib/archetype";
import { decisions, diamondFromShape, fellowsReferredBy } from "@/lib/interview-notes";
import { interestHeadline } from "@/lib/profile";
import { formatSlot, placeOf } from "@/lib/interviews";
import { loadApplicants, onBoard } from "@/lib/server/board";

export const runtime = "nodejs";

// Quote every cell, and stop spreadsheet apps from running anything typed as a formula.
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;

/** Everyone as a CSV, for a spreadsheet or to send to a startup. */
export async function GET() {
  if (!(await onBoard())) return new Response("Sign in to the board first.", { status: 401 });
  const people = await loadApplicants();
  const header = [
    "Name", "Email", "Grad year", "Major", "Archetype", "Archetype when they applied", "Placement and skills disagree",
    "Technical", "Creative", "Operational", "Social", "Top 1% interest", "How niche", "Interest, step by step",
    "Where they can work", "Work authorization", "How they like to work", "Company size", "LinkedIn", "Links",
    "Would refer", "Referred by", "Boost (Fellows they referred)", "Interview", "Interview place", "Applied",
    "Decision", "Archetype from the interview", "Super strengths", "Fascination", "Environment", "Interview notes", "Granola summary",
  ];
  const rows = people.map((p) => [
    p.name, p.email, p.gradYear, p.major,
    p.profile.diamond ? archetypes[p.profile.diamond.archetype].name : "",
    p.profile.firstDiamond ? archetypes[p.profile.firstDiamond.archetype].name : "",
    p.profile.diamond?.mismatch ? "Yes" : "",
    p.profile.skills.technical.join("; "), p.profile.skills.creative.join("; "),
    p.profile.skills.operational.join("; "), p.profile.skills.social.join("; "),
    interestHeadline(p.profile),
    p.profile.interest.length ? interestDepth[p.profile.interestLevel] : "",
    p.profile.interest.join(" → "),
    p.profile.location.join("; "), p.profile.workAuth.join(""),
    environmentPairs
      .map(({ key, left, right }) => {
        const c = p.profile.environment[key];
        return c === "left" ? left : c === "right" ? right : c === "either" ? `${left} or ${right}` : "";
      })
      .filter(Boolean)
      .join("; "),
    companySizeSaid(p.profile).join("; "), p.linkedin, p.links.join(" "),
    p.referrals.map((r) => (r.name ? `${r.name} <${r.email}>` : r.email)).join("; "),
    people
      .filter((o) => o.id !== p.id && o.referrals.some((r) => r.email.trim().toLowerCase() === p.email.trim().toLowerCase()))
      .map((o) => o.name || o.email)
      .join("; "),
    fellowsReferredBy(p, people, (o) => o.notes.decision).join("; "),
    p.booking ? formatSlot(p.booking) : "", p.booking ? placeOf(p.booking).label : "", p.receivedAt.slice(0, 10),
    decisions.find((d) => d.key === p.notes.decision && d.key)?.label ?? "",
    p.notes.shape ? archetypes[diamondFromShape(p.notes.shape).archetype].name : "",
    p.notes.strengths, p.notes.fascination, p.notes.environment, p.notes.notes, p.notes.granola,
  ]);
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="core-fellowship-applicants.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
