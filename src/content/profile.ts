/**
 * Editable copy and options for the student profile.
 *
 * The flow: place yourself on the skills grid → pick the skills you're
 * most fluent in, from the part of the grid you chose → name your top 1%
 * interest and dig into it → how you like to
 * work. Quick to answer, nothing to polish with ChatGPT; the deeper
 * questions stay for the interview.
 */

export type ProfileQuestion = { field: string; title: string; hint?: string };

/**
 * One question per screen, in this order. The first two are logistics and
 * sit with the basics in the application. The diamond archetype is worked
 * out from the grid and skills, and only the board sees it (Dev, Dec 2:
 * students would game it, and it keeps the interview comparison honest).
 */
export const profileQuestions: readonly ProfileQuestion[] = [
  { field: "location", title: "Where could you work this summer?" },
  { field: "workAuth", title: "Can you work in the US without sponsorship?" },
  { field: "place", title: "Where do you sit?", hint: "This one is *really* important." },
  { field: "skills", title: "What are you most fluent in?", hint: "Pick your strongest three in each + more if you *really* want." },
  { field: "interest", title: "What's your top 1% interest?", hint: "The thing you know more about than everyone around you." },
  { field: "environment", title: "How do you like to work?" },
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
  hint: "We want to figure out what you're obsessed with.",
  button: "Let's go",
};

/** Shown after the application is in, on the way to booking. */
export const profileOutro = {
  /** The heading once there are times to book. */
  title: "Pick a time to talk.",
  button: "Pick a time",
  /** The heading until there are times to book. */
  soon: "Interview times will be released soon.",
  portal: "Go to my portal",
};

/* ------------------------------------------------------------------ */
/* The skills grid                                                       */
/* ------------------------------------------------------------------ */

/**
 * The four skill groups. On the grid each one is a corner (see
 * `src/lib/archetype.ts`); on the diamond each one is a point.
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

/**
 * The grid's two either-or questions. x: with people (−1) or heads-down
 * (+1); y: keeping things running (−1) or making new things (+1).
 */
export const gridAxes = {
  left: "With people",
  right: "Heads-down",
  top: "Making new things",
  bottom: "Keeping things running",
};

/** What each end of the two lines means, said under the grid. */
export const gridAxisNotes = [
  {
    key: "across",
    heading: "Left to right",
    ends: [
      { label: gridAxes.left, means: "you'd rather spend the day talking to customers, users or a team." },
      { label: gridAxes.right, means: "you'd rather have long stretches alone on one problem." },
    ],
  },
  {
    key: "up",
    heading: "Top to bottom",
    ends: [
      { label: gridAxes.top, means: "you'd rather start from a blank page." },
      { label: gridAxes.bottom, means: "you'd rather make what already exists work well." },
    ],
  },
] as const;

/** Which skill group sits in each corner of the grid. */
export const gridCorners: { side: Side; corner: "tl" | "tr" | "bl" | "br" }[] = [
  { side: "creative", corner: "tl" },
  { side: "technical", corner: "tr" },
  { side: "social", corner: "bl" },
  { side: "operational", corner: "br" },
];

/** Each pair is a three-way choice: left, either, right. */
export const environmentPairs = [
  { key: "team", left: "Solo", right: "Team" },
  { key: "pace", left: "Structure", right: "Chaos" },
  { key: "setting", left: "At a desk", right: "On the move" },
] as const;

/** Top 1% interest: each step goes one level more specific. */
export const interestLimits = { steps: 5, length: 300, title: 120 }; // no word limit; 300 characters is only a safety cap
/**
 * How niche the interest is. They can't continue until it's a Deep cut;
 * One of one is there for anyone who wants to go further.
 */
export const interestDepth = ["Broad", "Specific", "Deep cut", "One of one"] as const;
export const DEEP_CUT = 2;
export const TOP_LEVEL = 3;
