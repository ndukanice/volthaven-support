// Two roles. "admin" can change things; "viewer" can only look.
// Signing in gives a token signed with SESSION_SECRET, so it cannot be edited.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type Role = "admin" | "viewer";
export const SESSION_HOURS = 8;

// Compares in constant time, so response speed reveals nothing.
const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function roleForPassword(password: string): Role | null {
  const { ADMIN_PASSWORD, VIEWER_PASSWORD } = process.env;
  // A short or missing password switches that role off.
  const matches = (real?: string) => !!real && real.length >= 12 && same(password, real);
  if (matches(ADMIN_PASSWORD)) return "admin";
  if (matches(VIEWER_PASSWORD)) return "viewer";
  return null;
}

function sign(payload: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be 32+ characters");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function makeToken(role: Role, now = Date.now()) {
  const payload = `${role}.${now + SESSION_HOURS * 3_600_000}`;
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined, now = Date.now()): Role | null {
  const [role, expires, signature] = token?.split(".") ?? [];
  if ((role !== "admin" && role !== "viewer") || !signature) return null;
  if (!same(signature, sign(`${role}.${expires}`))) return null;
  return Number(expires) > now ? role : null;
}
