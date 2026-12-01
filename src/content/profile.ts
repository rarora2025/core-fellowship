/**
 * Editable copy and options for the student profile builder.
 *
 * The profile only collects structured, quick-to-answer things.
 * The deeper questions (what you're exceptional at, what you could
 * talk about for hours, how you work best) happen in the interview,
 * on purpose, so the answers stay unrehearsed.
 */
import { interestOptions, roleOptions, skillSuggestions } from "@/content/student-application";

export type ProfileQuestion = { field: string; title: string; hint?: string; eyebrow?: string };

/**
 * One question per screen, in this order. The first two are logistics
 * and sit with the basics in the application; the rest are grouped
 * under three plain topic labels. The topics are named, never the
 * interview's own questions: those stay for the conversation.
 */
export const profileQuestions: readonly ProfileQuestion[] = [
  { field: "location", title: "Where could you work this summer?", hint: "Pick all that apply." },
  { field: "workAuth", title: "Can you work in the US without sponsorship?" },
  { field: "builderTypes", eyebrow: "What you're good at", title: "Where do you sit?", hint: "Drag the dot toward what sounds most like you." },
  { field: "skills", eyebrow: "What you're good at", title: "What are you fluent in?", hint: "Picked for where you placed yourself. Add your own if it's missing." },
  { field: "roles", eyebrow: "What you're into", title: "What kind of work do you want?", hint: "Up to three." },
  { field: "interests", eyebrow: "What you're into", title: "Which spaces pull you in?", hint: "Up to three, or open to anything." },
  { field: "fascinations", eyebrow: "What you're into", title: "What are you into outside class?", hint: "Just tags." },
  { field: "environment", eyebrow: "How you like to work", title: "How do you like to work?", hint: "Go with your gut." },
  { field: "companySize", eyebrow: "How you like to work", title: "What size of company?" },
];

/** The two logistics questions, asked with the basics. */
export const basicsProfileFields = ["location", "workAuth"];

export const locationOptions = ["NYC, in person", "Remote", "Anywhere, I'd move"];

export const workAuthOptions = ["Yes", "I'm international (CPT/OPT)", "Not sure"];

export const companySizeOptions = ["Tiny (under 10)", "Growing (10–50)", "Bigger (50+)", "No preference"];

/** Shown once, just before the profile questions. */
export const profileIntro = {
  title: "Now the fun part.",
  hint: "A few quick taps about what you're good at, what you're into, and how you like to work. No writing.",
  button: "Let's go",
};

/** Shown after the application is in, on the way to booking. */
export const profileOutro = {
  title: "That's the outline.",
  hint: "We'll fill in the rest when we talk.",
  button: "Pick a time",
};

export const profileRoleOptions = roleOptions;
export const profileInterestOptions = interestOptions;
export const profileSkillOptions = skillSuggestions;

/**
 * The paradigm diamond. Four points: Creative (top), Technical (right),
 * Operational (bottom), Social (left). Where someone drops the dot
 * gives a mix of the four; the strongest one is their paradigm and
 * decides which skills the next question offers.
 * TODO(CORE): rename paradigms or edit their skills here.
 */
export const paradigms = {
  Creative: {
    point: "top",
    line: "Makes people care, through words, visuals and brand",
    skills: ["Copywriting", "Graphic design", "Video editing", "Branding", "Figma", "Photography", "Content strategy", "Canva / Adobe"],
  },
  Technical: {
    point: "right",
    line: "Turns problems into systems and data into answers",
    skills: ["Python", "SQL", "TypeScript", "React", "Data analysis", "Machine learning", "Backend", "Statistics"],
  },
  Operational: {
    point: "bottom",
    line: "Makes things run: plans, processes, numbers",
    skills: ["Project management", "Operations", "Financial modeling", "Excel", "Process design", "Event planning", "Research", "Notion / Airtable"],
  },
  Social: {
    point: "left",
    line: "Moves people: sales, partnerships, community",
    skills: ["Sales", "Partnerships", "Public speaking", "Community building", "Networking", "Recruiting", "Customer success", "Negotiation"],
  },
} as const;

export type Paradigm = keyof typeof paradigms;
export const paradigmNames = Object.keys(paradigms) as Paradigm[];

/** Old answers from before the diamond, still accepted when reading stored profiles. */
export const legacyBuilderTypes = ["Technical", "Creative", "Artist", "Maker", "Engineer", "Storyteller", "Operator"];
export const builderTypeOptions = [...new Set([...paradigmNames, ...legacyBuilderTypes])];

/** A second paradigm whose share is at least this much also adds its skills. */
export const paradigmBlend = 25;

export const fascinationOptions = [
  "Football",
  "Basketball",
  "Cars",
  "Music",
  "Film",
  "Fashion",
  "Food",
  "Gaming",
  "Fitness",
  "Travel",
  "Markets",
  "Politics",
  "Space",
  "Chess",
];

/** Each pair is a three-way choice: left, either, right. */
export const environmentPairs = [
  { key: "team", left: "Solo", right: "Team" },
  { key: "pace", left: "Structure", right: "Chaos" },
  { key: "setting", left: "At a desk", right: "On the move" },
] as const;

export const profileLimits = { roles: 3, interests: 3, fascinations: 3, skills: 12 };
