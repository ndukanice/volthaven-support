// npm run ingest: reads the FAQ files, embeds each question, saves them.
// Safe to run again: it replaces what was there.
import { closeDb, db } from "../src/lib/db.ts";
import { asDocument, embedDocuments } from "../src/lib/embed.ts";
import { loadFaq } from "../src/lib/faq.ts";

if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  console.error("Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local");
  process.exit(1);
}

// Guardrail: the dashboard can edit the FAQ, and loading the files would undo that.
const [{ n }] = await db()<{ n: number }[]>`select count(*)::int as n from faq_entries`;
if (n > 0 && !process.argv.includes("--replace")) {
  console.error(`The FAQ already has ${n} entries. Add --replace to overwrite them with the files.`);
  await closeDb();
  process.exit(1);
}

const entries = loadFaq();
const vectors = await embedDocuments(
  entries.map((e) => asDocument(e.topic, `${e.question}\n${e.answer}`)),
);

// One transaction, so a failure leaves the old knowledge base in place.
await db().begin(async (tx) => {
  await tx`delete from faq_entries`;
  for (const [i, e] of entries.entries()) {
    await tx`
      insert into faq_entries (source, topic, question, answer, embedding)
      values (${e.source}, ${e.topic}, ${e.question}, ${e.answer},
              ${JSON.stringify(vectors[i])}::vector)`;
  }
});

console.log(`Saved ${entries.length} FAQ entries`);
await closeDb();
