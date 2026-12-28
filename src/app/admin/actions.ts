"use server";

import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { makeToken, roleForPassword, SESSION_HOURS } from "../../lib/admin-auth";
import { closeHandoff, deleteFaq, FaqInput, resolveTicket, saveFaq } from "../../lib/admin-data";
import { COOKIE, requireAdmin } from "../../lib/admin-session";
import { clientHash } from "../../lib/client-hash";
import { db } from "../../lib/db";

const MAX_FAILED_LOGINS = 5; // per visitor per hour

export async function login(_: string, form: FormData) {
  const visitor = clientHash(await headers());
  const [{ n }] = await db()<{ n: number }[]>`
    select count(*)::int as n from chat_events
    where client_hash = ${visitor} and kind = 'failed_login'
      and created_at > now() - interval '1 hour'`;
  if (n >= MAX_FAILED_LOGINS) return "Too many attempts. Try again in an hour.";

  const role = roleForPassword(String(form.get("password") ?? ""));
  if (!role) {
    await db()`insert into chat_events (client_hash, kind) values (${visitor}, 'failed_login')`;
    return "Wrong password.";
  }
  (await cookies()).set(COOKIE, makeToken(role), {
    httpOnly: true, // page scripts cannot read it
    sameSite: "strict", // other sites cannot send it
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: SESSION_HOURS * 3600,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
  redirect("/admin/login");
}

const id = (form: FormData) => Number(form.get("id"));

export async function saveFaqEntry(form: FormData) {
  await requireAdmin();
  const input = FaqInput.parse({
    id: form.get("id") || undefined,
    topic: form.get("topic"),
    question: form.get("question"),
    answer: form.get("answer"),
  });
  await saveFaq(input);
  refresh();
}

export async function deleteFaqEntry(form: FormData) {
  await requireAdmin();
  await deleteFaq(id(form));
  refresh();
}

export async function finishHandoff(form: FormData) {
  await requireAdmin();
  await closeHandoff(id(form));
  refresh();
}

export async function finishTicket(form: FormData) {
  await requireAdmin();
  await resolveTicket(id(form));
  refresh();
}
