import "server-only";

import { createHash, createHmac, createPublicKey, randomBytes, timingSafeEqual, verify } from "node:crypto";
import { cookies } from "next/headers";

import { team } from "@/content/interviews";
import { googleClientId } from "@/content/site";
import { isSchoolEmail } from "@/lib/applications/student";

/**
 * Who is signed in. "Sign in with Google" is the way in for the board and
 * for coming back to a portal: Google has verified that email. For now an
 * applicant can also start by typing their Columbia or Barnard email
 * (`userFromEmail`): nobody has proved that address, so such a session is
 * never let onto the board and only ever opens the application it sent
 * itself (see `currentStudent`).
 *
 * Google hands the browser a signed pass (an ID token); the browser sends
 * it to /api/auth/google; it is checked here against Google's public keys;
 * then this site sets its own signed cookie, which is all later pages read.
 */
export const USER_COOKIE = "core_user";

export type User = {
  email: string;
  name: string;
  /** Google proved this email. False for someone who only typed it. */
  verified: boolean;
  /** For a typed email: this browser's own mark, kept on the application it sends, so no one else typing the address can open it. */
  sid?: string;
};

export const userCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

/**
 * The key the cookie is signed with, worked out from a secret the server
 * already has (so there's nothing new to set up). Changing that secret
 * signs everyone out. On localhost with no secrets at all, a fixed key.
 */
function signingKey() {
  const seed = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.BOARD_PASSWORD || (process.env.NODE_ENV === "development" ? "core-localhost" : "");
  return seed ? createHash("sha256").update(`core-session:${seed}`).digest() : null;
}

const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url");
const sign = (body: string, key: Buffer) => createHmac("sha256", key).update(body).digest("base64url");

/** The cookie's value for a signed-in person, or null when the site has no secret to sign with. */
export function sessionFor(user: User) {
  const key = signingKey();
  if (!key) return null;
  const how = user.verified ? { g: 1 } : { g: 0, s: user.sid ?? "" };
  const body = b64(JSON.stringify({ e: user.email, n: user.name, x: Date.now() + userCookie.maxAge * 1000, ...how }));
  return `${body}.${sign(body, key)}`;
}

/** The signed-in person, from this site's cookie. */
export async function currentUser(): Promise<User | null> {
  const key = signingKey();
  const raw = (await cookies()).get(USER_COOKIE)?.value;
  if (!key || !raw) return null;
  const [body, mac] = raw.split(".");
  if (!body || !mac) return null;
  const want = Buffer.from(sign(body, key));
  const got = Buffer.from(mac);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as { e?: unknown; n?: unknown; x?: unknown; g?: unknown; s?: unknown };
    if (typeof p.e !== "string" || typeof p.x !== "number" || p.x < Date.now()) return null;
    const name = typeof p.n === "string" ? p.n : "";
    // Cookies from before typed emails existed carry no mark: they all came from Google.
    if (p.g !== 0) return { email: p.e, name, verified: true };
    return typeof p.s === "string" && p.s ? { email: p.e, name, verified: false, sid: p.s } : null;
  } catch {
    return null;
  }
}

/** The people who run the board get it automatically when they sign in with Google. */
export const isBoardEmail = (email: string) => team.some((t) => t.email.toLowerCase() === email.trim().toLowerCase());

/* ---------- a typed email ---------- */

/**
 * Someone starting an application with only their email. Throws
 * SignInError (with words for the person) unless it is a Columbia or
 * Barnard address. The people who run the board always use Google.
 */
export function userFromEmail(raw: string): User {
  const email = raw.trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !isSchoolEmail(email)) {
    throw new SignInError("Use your Columbia or Barnard email.");
  }
  if (isBoardEmail(email)) throw new SignInError("Use Continue with Google for this account.");
  return { email, name: "", verified: false, sid: randomBytes(16).toString("base64url") };
}

/* ---------- Google's pass ---------- */

type Jwk = { kid: string; kty: string; n: string; e: string; alg?: string };
let keys: { at: number; list: Jwk[] } | null = null;

async function googleKeys() {
  if (keys && Date.now() - keys.at < 60 * 60 * 1000) return keys.list;
  const res = await fetch("https://www.googleapis.com/oauth2/v3/certs", { cache: "no-store" });
  if (!res.ok) throw new Error(`Google keys ${res.status}`);
  keys = { at: Date.now(), list: ((await res.json()) as { keys: Jwk[] }).keys };
  return keys.list;
}

export class SignInError extends Error {}

/**
 * Check the pass Google gave the browser, and return who it is for. Throws
 * SignInError (with words for the person) when it isn't a genuine, current
 * pass for this site, or isn't a Columbia or Barnard account.
 */
export async function userFromGoogle(credential: string): Promise<User> {
  const bad = new SignInError("That sign-in didn't work. Try again.");
  if (!googleClientId) throw new SignInError("Google sign-in isn't set up yet.");
  const [h, p, s] = credential.split(".");
  if (!h || !p || !s) throw bad;
  let header: { kid?: string; alg?: string };
  let claims: Record<string, unknown>;
  try {
    header = JSON.parse(Buffer.from(h, "base64url").toString());
    claims = JSON.parse(Buffer.from(p, "base64url").toString());
  } catch {
    throw bad;
  }
  if (header.alg !== "RS256") throw bad;
  let jwk = (await googleKeys()).find((k) => k.kid === header.kid);
  if (!jwk) {
    // Google rotates its keys: fetch them afresh once before giving up.
    keys = null;
    jwk = (await googleKeys()).find((k) => k.kid === header.kid);
  }
  if (!jwk) throw bad;
  const genuine = verify("RSA-SHA256", Buffer.from(`${h}.${p}`), createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(s, "base64url"));
  if (!genuine) throw bad;

  const iss = claims.iss;
  if (iss !== "accounts.google.com" && iss !== "https://accounts.google.com") throw bad;
  if (claims.aud !== googleClientId) throw bad;
  if (typeof claims.exp !== "number" || claims.exp * 1000 < Date.now()) throw bad;
  const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
  // A school account: the address ends in the school's domain, Google has verified it, and it is that school's own Google account.
  const school = typeof claims.hd === "string" && isSchoolEmail(`x@${claims.hd}`);
  if (!email || claims.email_verified !== true || !isSchoolEmail(email) || !school) {
    throw new SignInError("Use your Columbia or Barnard Google account.");
  }
  return { email, name: typeof claims.name === "string" ? claims.name.replace(/\s+/g, " ").trim().slice(0, 120) : "", verified: true };
}
