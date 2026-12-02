/**
 * Editable copy and options for the student profile.
 *
 * The flow: place yourself on the skills grid → pick the skills you're
 * most fluent in, from the part of the grid you chose → see your diamond
 * archetype → name your top 1% interest and dig into it → how you like to
 * work. Quick to answer, nothing to polish with ChatGPT; the deeper
 * questions stay for the interview.
 */

export type ProfileQuestion = { field: string; title: string; hint?: string };

/**
 * One question per screen, in this order. The first two are logistics and
 * sit with the basics in the application. "diamond" is the reveal: it asks
 * nothing, it shows the archetype worked out from the two steps before it.
 */
export const profileQuestions: readonly ProfileQuestion[] = [
  { field: "location", title: "Where could you work this summer?" },
  { field: "workAuth", title: "Can you work in the US without sponsorship?" },
  { field: "place", title: "Where do you sit?", hint: "Drag the dot to the spot that feels most like you. The labels are there to help." },
  { field: "skills", title: "What are you most fluent in?", hint: "Up to three in each. Add your own if it's missing." },
  { field: "diamond", title: "Your archetype" },
  { field: "interest", title: "What's your top 1% interest?", hint: "The thing you know more about than almost anyone around you." },
  { field: "environment", title: "How do you like to work?", hint: "Go with your gut." },
  { field: "companySize", title: "What size of company?" },
];

/** The two logistics questions, asked with the basics. */
export const basicsProfileFields = ["location", "workAuth"];

export const locationOptions = ["NYC, in person", "Remote", "Anywhere, I'd move"];

export const workAuthOptions = ["Yes", "I'm international (CPT/OPT)", "Not sure"];

export const companySizeOptions = ["Tiny (under 10)", "Growing (10–50)", "Bigger (50+)", "No preference"];

/** Shown once, just before the profile questions. */
export const profileIntro = {
  title: "Now the fun part.",
  hint: "Put yourself on the map, pick what you're strongest at, and see what kind of builder you are. Takes two minutes.",
  button: "Let's go",
};

/** Shown after the application is in, on the way to booking. */
export const profileOutro = {
  title: "That's the outline.",
  hint: "We'll fill in the rest when we talk.",
  button: "Pick a time",
};

/* ------------------------------------------------------------------ */
/* The skills grid                                                       */
/* ------------------------------------------------------------------ */

/**
 * The grid's four sides. x runs from Social (−1) to Technical (+1),
 * y from Operational (−1) to Creative (+1).
 */
export type Side = "technical" | "creative" | "operational" | "social";

export const sides: Record<Side, { label: string; blurb: string; skills: string[] }> = {
  technical: {
    label: "Technical",
    blurb: "Programming and building",
    skills: [
      "Python",
      "JavaScript / TypeScript",
      "React",
      "Java",
      "C / C++",
      "SQL",
      "Machine learning",
      "Backend and APIs",
      "iOS / Android",
      "Data engineering",
    ],
  },
  creative: {
    label: "Creative",
    blurb: "Design, editing, making things look and feel right",
    skills: [
      "UI/UX design",
      "Figma",
      "Photo editing",
      "Video editing",
      "Animation and motion",
      "Graphic design",
      "Illustration",
      "Music and audio",
    ],
  },
  operational: {
    label: "Operational",
    blurb: "Research, spreadsheets, numbers, keeping things running",
    skills: [
      "User research",
      "Spreadsheets",
      "Excel",
      "Financial modeling",
      "Data analysis",
      "Project management",
      "Accounting",
      "Ops tools (Notion, Airtable)",
    ],
  },
  social: {
    label: "Social",
    blurb: "Sales, marketing, writing, people",
    skills: [
      "Sales",
      "Marketing",
      "Writing",
      "Public speaking",
      "Social media",
      "Partnerships",
      "Community building",
      "Negotiation",
    ],
  },
};

export const sideOrder: Side[] = ["technical", "creative", "social", "operational"];

/** Up to this many skills on each side. */
export const skillsPerSide = 3;

/** Landmarks on the grid, so placing yourself is quick. */
export const referencePoints: { x: number; y: number; label: string }[] = [
  { x: 0.8, y: 0, label: "Backend engineer" },
  { x: 0.58, y: 0.58, label: "Full-stack dev" },
  { x: 0, y: 0.8, label: "Designer" },
  { x: -0.58, y: 0.58, label: "Content creator" },
  { x: -0.8, y: 0, label: "Salesperson" },
  { x: -0.58, y: -0.58, label: "Partnerships" },
  { x: 0, y: -0.8, label: "Operations" },
  { x: 0.58, y: -0.58, label: "Financial analyst" },
];

/** Each pair is a three-way choice: left, either, right. */
export const environmentPairs = [
  { key: "team", left: "Solo", right: "Team" },
  { key: "pace", left: "Structure", right: "Chaos" },
  { key: "setting", left: "At a desk", right: "On the move" },
] as const;

/** Top 1% interest: each step goes one level more specific. */
export const interestLimits = { steps: 5, length: 60 };
export const interestDepth = ["Broad", "Specific", "Deep cut"] as const;
