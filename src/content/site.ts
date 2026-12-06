/**
 * Central place for site copy and links.
 * Keep facts here so they can be edited (or later pulled from a CMS)
 * without touching components. Do not add stats, partners, or
 * policies that CORE has not confirmed.
 */
export const siteConfig = {
  name: "CORE Fellowship",
  shortName: "CORE",
  org: "Columbia Organization of Rising Entrepreneurs",
  // The live address. Set NEXT_PUBLIC_SITE_URL in Vercel once the domain is ready.
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  description:
    "CORE Fellowship matches Columbia students with early-stage startups through real conversations, not just resumes.",
};


/**
 * The site's Google sign-in ID (Google Cloud → Google Auth Platform → Clients).
 * Public, not a secret: it's in every page that shows the button.
 * NEXT_PUBLIC_GOOGLE_CLIENT_ID overrides it.
 */
export const googleClientId =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "568536727656-eltdd6e5fdlb51p95pd014pjike66fnl.apps.googleusercontent.com";

export const applyLinks = {
  student: { label: "Apply as a Student", href: "/apply/student" },
} as const;

export const heroContent = {
  title: "CORE Fellowship",
};
