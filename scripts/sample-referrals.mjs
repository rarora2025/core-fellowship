/**
 * Three made-up applicants who refer each other, so the board's stars and
 * bolts have something to show. Their last name is "Sample" and their
 * emails end in @sample.invalid, which can never be a real address.
 *
 *   node scripts/sample-referrals.mjs          add them (does nothing if they're there)
 *   node scripts/sample-referrals.mjs remove   take them out again
 *
 * Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local.
 */
import fs from "node:fs";

const env = Object.fromEntries(
  fs
    .readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^["']|["']$/g, "")])
);

async function sb(path, init = {}) {
  const res = await fetch(env.SUPABASE_URL + path, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      ...(init.prefer ? { Prefer: init.prefer } : {}),
    },
  });
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path.split("?")[0]}: ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const DOMAIN = "@sample.invalid";
const maya = { name: "Maya Sample", email: `maya${DOMAIN}` };
const jordan = { name: "Jordan Sample", email: `jordan${DOMAIN}` };
const priya = { name: "Priya Sample", email: `priya${DOMAIN}` };

// Maya: referred by Jordan and Priya (2 stars), a Fellow.
// Jordan: referred by Priya (1 star), a Fellow, and referred Maya (1 bolt).
// Priya: referred Maya and Jordan, both Fellows (2 bolts).
const people = [
  {
    ...maya,
    gradYear: "2027",
    major: "Computer Science",
    referrals: [],
    fellow: true,
    profile: {
      location: ["NYC, in person"],
      workAuth: ["Yes"],
      companySize: ["Tiny (under 10)"],
      place: { x: 0.6, y: 0.5 },
      skills: { technical: ["Python", "React", "Machine learning"], creative: ["Figma"], operational: [], social: [] },
      interest: ["Music", "Electronic music", "Modular synths", "Eurorack filter design"],
      interestLevel: 2,
      interestTitle: "Eurorack filter design for modular synths",
      environment: { team: "right", pace: "right", setting: "left" },
    },
  },
  {
    ...jordan,
    gradYear: "2028",
    major: "Economics",
    referrals: [maya],
    fellow: true,
    profile: {
      location: ["NYC, in person"],
      workAuth: ["Yes"],
      companySize: ["Growing (10–50)"],
      place: { x: -0.5, y: 0.4 },
      skills: { technical: [], creative: [], operational: ["Financial modeling"], social: ["Sales", "Public speaking"] },
      interest: ["Soccer", "Soccer tactics", "Pressing systems", "Counter-pressing triggers in the Bundesliga"],
      interestLevel: 2,
      interestTitle: "Counter-pressing triggers in the Bundesliga",
      environment: { team: "right", pace: "left", setting: "right" },
    },
  },
  {
    ...priya,
    gradYear: "2026",
    major: "Applied Mathematics",
    referrals: [maya, jordan],
    fellow: false,
    profile: {
      location: ["Remote"],
      workAuth: ["Yes"],
      companySize: ["No preference"],
      place: { x: 0.2, y: -0.6 },
      skills: { technical: ["SQL"], creative: [], operational: ["Data analysis", "Excel", "User research"], social: [] },
      interest: ["Food", "Fermentation", "Koji", "Koji-cured vegetables"],
      interestLevel: 2,
      interestTitle: "Koji-cured vegetables",
      environment: { team: "left", pace: "left", setting: "left" },
    },
  },
];

const there = await sb(`/rest/v1/applications?select=id,name&email=like.*${encodeURIComponent(DOMAIN)}`);

if (process.argv[2] === "remove") {
  // Profiles and notes go with the application (on delete cascade).
  for (const row of there) await sb(`/rest/v1/applications?id=eq.${row.id}`, { method: "DELETE" });
  console.log(`Removed ${there.length} sample applicant${there.length === 1 ? "" : "s"}.`);
} else if (there.length) {
  console.log(`Already there: ${there.map((r) => r.name).join(", ")}. Nothing added.`);
} else {
  for (const { profile, fellow, ...application } of people) {
    const data = { ...application, linkedin: "", links: [], resume: null };
    const [{ id }] = await sb("/rest/v1/applications?select=id", {
      method: "POST",
      prefer: "return=representation",
      body: JSON.stringify({ name: data.name, email: data.email, data }),
    });
    await sb("/rest/v1/profiles", { method: "POST", body: JSON.stringify({ application_id: id, profile }) });
    if (fellow) {
      await sb("/rest/v1/interview_notes", { method: "POST", body: JSON.stringify({ application_id: id, notes: { decision: "fellow" } }) });
    }
    console.log(`Added ${data.name}${fellow ? " (Fellow)" : ""}`);
  }
}
