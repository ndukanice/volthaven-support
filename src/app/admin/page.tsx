import Link from "next/link";
import { listHandoffs, listTickets } from "@/lib/admin-data";
import { requireRole } from "@/lib/admin-session";
import { finishHandoff, finishTicket } from "./actions";

const card = "rounded-xl border border-slate-200 bg-white p-4 text-sm";
const button = "rounded-lg bg-violet-600 px-3 py-1 text-white";

// Private pages: it is fine to wait for the sign-in check before showing them.
export const instant = false;

export default async function QueuePage() {
  const admin = (await requireRole()) === "admin";
  const [handoffs, tickets] = await Promise.all([listHandoffs(), listTickets()]);

  return (
    <>
      <h1 className="text-xl font-semibold">Waiting for a person ({handoffs.length})</h1>
      <ul className="mt-3 flex flex-col gap-3">
        {handoffs.map((h) => (
          <li key={h.id} className={card}>
            <p className="font-medium">{h.reason}</p>
            <p className="text-slate-500">
              {h.email ?? "No email given"} · {h.created_at.toLocaleString("en-NG", { timeZone: "Africa/Lagos" })}
            </p>
            <div className="mt-2 flex items-center gap-4">
              {h.conversation_id && (
                <Link className="underline" href={`/admin/conversations/${h.conversation_id}`}>Read the chat</Link>
              )}
              {admin && (
                <form action={finishHandoff}>
                  <input type="hidden" name="id" value={h.id} />
                  <button className={button}>Mark done</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-xl font-semibold">Open tickets ({tickets.length})</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {tickets.map((t) => (
          <li key={t.id} className={card}>
            <p className="font-medium">TKT-{t.id} · {t.category}{t.order_number && ` · ${t.order_number}`}</p>
            <p>{t.summary}</p>
            <p className="text-slate-500">{t.email}</p>
            {admin && (
              <form action={finishTicket} className="mt-2">
                <input type="hidden" name="id" value={t.id} />
                <button className={button}>Resolve</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
