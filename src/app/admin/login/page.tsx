"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, "");
  return (
    <form action={action} className="mx-auto flex max-w-xs flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <input type="password" name="password" required autoComplete="current-password"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2" />
      </label>
      <button disabled={pending} className="rounded-lg bg-violet-600 py-2 font-medium text-white disabled:opacity-50">
        Sign in
      </button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>
  );
}
