import Link from "next/link";
import { listConversations } from "@/lib/admin-data";
import { requireRole } from "@/lib/admin-session";

// Private pages: it is fine to wait for the sign-in check before showing them.
export const instant = false;

export default async function ConversationsPage() {
  await requireRole();
  const chats = await listConversations();

  return (
    <>
      <h1 className="text-xl font-semibold">Latest conversations</h1>
      <ul className="mt-3 flex flex-col gap-2">
        {chats.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/conversations/${c.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 text-sm hover:border-violet-400">
              <span className="line-clamp-1 font-medium">{c.first}</span>
              <span className="text-slate-500">
                {c.updated_at.toLocaleString("en-NG", { timeZone: "Africa/Lagos" })} · {c.messages} messages
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
