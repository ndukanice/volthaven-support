import { listFaq } from "@/lib/admin-data";
import { requireRole } from "@/lib/admin-session";
import { deleteFaqEntry, saveFaqEntry } from "../actions";

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm";
const button = "rounded-lg bg-violet-600 px-3 py-1 text-sm text-white";

type Entry = { id?: number; topic: string; question: string; answer: string };

function EntryForm({ entry }: { entry: Entry }) {
  return (
    <form action={saveFaqEntry} className="flex flex-col gap-2">
      {entry.id && <input type="hidden" name="id" value={entry.id} />}
      <input name="topic" aria-label="Topic" placeholder="Topic" defaultValue={entry.topic} required minLength={2} maxLength={60} className={field} />
      <input name="question" aria-label="Question" placeholder="Question" defaultValue={entry.question} required minLength={5} maxLength={200} className={field} />
      <textarea name="answer" aria-label="Answer" placeholder="Answer" defaultValue={entry.answer} required minLength={5} maxLength={2000} rows={4} className={field} />
      <button className={`${button} self-start`}>Save</button>
    </form>
  );
}

// Private pages: it is fine to wait for the sign-in check before showing them.
export const instant = false;

export default async function FaqPage() {
  const admin = (await requireRole()) === "admin";
  const entries = await listFaq();

  return (
    <>
      <h1 className="text-xl font-semibold">FAQ ({entries.length})</h1>
      {admin && (
        <details className="mt-3 rounded-xl border border-violet-300 bg-violet-50 p-4">
          <summary className="cursor-pointer font-medium">Add a question</summary>
          <div className="mt-3"><EntryForm entry={{ topic: "", question: "", answer: "" }} /></div>
        </details>
      )}
      <ul className="mt-4 flex flex-col gap-2">
        {entries.map((e) => (
          <li key={e.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <details>
              <summary className="cursor-pointer text-sm">
                <span className="text-slate-500">{e.topic} · </span>{e.question}
              </summary>
              <div className="mt-3">
                {admin ? (
                  <>
                    <EntryForm entry={e} />
                    <form action={deleteFaqEntry} className="mt-2">
                      <input type="hidden" name="id" value={e.id} />
                      <button className="text-sm text-red-700 underline">Delete</button>
                    </form>
                  </>
                ) : (
                  <p className="whitespace-pre-wrap text-sm">{e.answer}</p>
                )}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
