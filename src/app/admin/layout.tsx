import Link from "next/link";
import { Suspense } from "react";
import { logout } from "./actions";

// Private pages: it is fine to wait for the sign-in check before showing them.
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex-1 bg-slate-50 text-slate-900">
      <header className="bg-gradient-to-r from-indigo-900 to-violet-700 text-white">
        <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-5 px-4 py-3 text-sm">
          <strong className="mr-auto">VoltHaven admin</strong>
          <Link href="/admin">Queue</Link>
          <Link href="/admin/faq">FAQ</Link>
          <Link href="/admin/conversations">Conversations</Link>
          <form action={logout}>
            <button className="underline">Sign out</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        {/* Pages read the sign-in cookie, so they load inside this boundary. */}
        <Suspense fallback={<p>Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
