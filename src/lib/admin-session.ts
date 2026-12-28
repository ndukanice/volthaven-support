// Reads who is signed in from the cookie. Server code only.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { readToken, type Role } from "./admin-auth.ts";

export const COOKIE = "vh_admin";

// Call this at the top of every admin page: any role may look.
export async function requireRole(): Promise<Role> {
  // Token expiry depends on the clock, so this can only run for a real request.
  await connection();
  const role = readToken((await cookies()).get(COOKIE)?.value);
  if (!role) redirect("/admin/login");
  return role;
}

// Call this in every action that changes data. Hiding a button is not security:
// anyone can send the request without it.
export async function requireAdmin() {
  if ((await requireRole()) !== "admin") throw new Error("Only an admin can do that");
}
