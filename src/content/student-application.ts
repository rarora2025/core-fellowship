/**
 * Editable copy and option lists for the student application.
 * None of this is program policy: adjust freely as CORE decides.
 */

/** One question per screen, in this order. */
export type StudentQuestion = { field: string; title: string; hint?: string };

export const studentQuestions: readonly StudentQuestion[] = [
  { field: "gradYear", title: "When do you graduate?" },
  { field: "name", title: "What's your name?" },
  { field: "email", title: "What's your Columbia or Barnard email?" },
  { field: "major", title: "What are you studying?" },
  { field: "linkedin", title: "What's your LinkedIn?" },
  { field: "resume", title: "Can we see your resume?" },
  { field: "links", title: "Got links to your work?", hint: "GitHub, a portfolio, a site, something you built. Add up to five. Optional." },
  { field: "referrals", title: "Who would you refer?", hint: "The best people you know at Columbia. Up to five. Optional." },
];


// Columbia and Barnard (Dev, Dec 6). Any address ending in one of these counts.
export const studentEmailDomains = ["columbia.edu", "barnard.edu"];

// Suggestions for the major picker, across Columbia College, Engineering,
// Barnard and GS. People can still type anything.
export const majorOptions = [
  "African American and African Diaspora Studies",
  "American Studies",
  "Ancient Studies",
  "Anthropology",
  "Applied Mathematics",
  "Applied Physics",
  "Archaeology",
  "Architecture",
  "Art History",
  "Astronomy",
  "Astrophysics",
  "Biochemistry",
  "Biology",
  "Biomedical Engineering",
  "Biophysics",
  "Business (CBS)",
  "Chemical Engineering",
  "Chemistry",
  "Civil Engineering",
  "Classics",
  "Cognitive Science",
  "Comparative Literature and Society",
  "Computer Engineering",
  "Computer Science",
  "Creative Writing",
  "Dance",
  "Data Science",
  "Drama and Theatre Arts",
  "Earth and Environmental Engineering",
  "Earth and Environmental Sciences",
  "East Asian Studies",
  "Economics",
  "Economics and Mathematics",
  "Economics and Political Science",
  "Economics and Statistics",
  "Electrical Engineering",
  "Engineering Mechanics",
  "English",
  "Environmental Biology",
  "Environmental Science",
  "Ethnicity and Race Studies",
  "Film and Media Studies",
  "Financial Economics",
  "Financial Engineering",
  "French",
  "German",
  "History",
  "Human Rights",
  "Industrial Engineering",
  "Industrial Engineering and Operations Research",
  "Information Science",
  "Italian",
  "Jazz Studies",
  "Latin American and Iberian Cultures",
  "Linguistics",
  "Materials Science and Engineering",
  "Mathematics",
  "Mathematics and Computer Science",
  "Mechanical Engineering",
  "Medical Humanities",
  "Medieval and Renaissance Studies",
  "Middle Eastern, South Asian and African Studies",
  "Music",
  "Neuroscience and Behavior",
  "Operations Research",
  "Philosophy",
  "Physics",
  "Political Science",
  "Psychology",
  "Religion",
  "Russian Language and Culture",
  "Slavic Studies",
  "Sociology",
  "Spanish",
  "Statistics",
  "Sustainable Development",
  "Urban Studies",
  "Visual Arts",
  "Women's, Gender and Sexuality Studies",
  "Undeclared",
];

// Short names people actually type. Initials (CS, IEOR, BME) are matched automatically.
export const majorAliases: Record<string, string[]> = {
  "Computer Science": ["comp sci", "compsci", "coms"],
  Economics: ["econ"],
  "Financial Economics": ["fin econ", "finecon"],
  "Operations Research": ["or", "ops research"],
  "Industrial Engineering and Operations Research": ["ieor", "industrial engineering"],
  "Financial Engineering": ["fe", "fin eng", "ieor fe"],
  "Applied Mathematics": ["apam", "applied math"],
  Mathematics: ["math", "maths"],
  Statistics: ["stats", "stat"],
  "Political Science": ["poli sci", "polisci", "polysci"],
  "Neuroscience and Behavior": ["neuro", "nsb"],
  "Biomedical Engineering": ["bme", "biomed"],
  "Electrical Engineering": ["ee"],
  "Mechanical Engineering": ["meche", "mech e", "mech"],
  "Chemical Engineering": ["cheme", "chem e"],
  "Film and Media Studies": ["film"],
  Psychology: ["psych"],
  "Business (CBS)": ["cbs", "business", "mba"],
};

// TODO(CORE): confirm which class years are eligible.
export const gradYears = ["2026", "2027", "2028", "2029", "2030", "Grad student"];

export const skillSuggestions = [
  "Python",
  "TypeScript",
  "React",
  "SQL",
  "Machine learning",
  "iOS",
  "Figma",
  "User research",
  "Financial modeling",
  "Excel",
  "Writing",
  "Sales",
];

export const interestOptions = [
  "AI",
  "Fintech",
  "Climate",
  "Health",
  "Consumer",
  "Developer tools",
  "Education",
  "Media",
  "Marketplaces",
  "Hardware",
  "Crypto",
  "Open to anything",
];

export const roleOptions = [
  "Software engineering",
  "Product",
  "Design",
  "Data",
  "Growth and marketing",
  "Operations",
  "Sales and partnerships",
  "Finance",
  "Research",
];

export const resumeRules = {
  maxBytes: 5 * 1024 * 1024,
  types: ["application/pdf"],
  label: "PDF, up to 5 MB",
};

export const referralLimits = { min: 0, max: 5 };
/** Said on the referrals step. A promise to applicants: the board has to honour it. */
export const referralBoost = "If someone you refer becomes a Fellow, your own application gets a boost.";
