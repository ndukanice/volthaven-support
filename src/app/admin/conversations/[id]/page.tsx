import { notFound } from "next/navigation";
import { getTranscript } from "@/lib/admin-data";
import { requireRole } from "@/lib/admin-session";

// Private pages: it is fine to wait for the sign-in check before showing them.
export const instant = false;

export default async function TranscriptPage({ params }: PageProps<"/admin/conversations/[id]">) {
  await requireRole();
  const lines = await getTranscript((await params).id);
  if (!lines) notFound();

  return (
    <>
      <h1 className="text-xl font-semibold">Conversation</h1>
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {lines.map((line, i) => (
          <li key={i} className={line.who === "tool" ? "text-slate-500 italic" : "rounded-xl border border-slate-200 bg-white p-3"}>
            <strong>{line.who === "user" ? "Customer" : line.who === "tool" ? "Bot" : "Assistant"}: </strong>
            <span className="whitespace-pre-wrap">{line.text}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
