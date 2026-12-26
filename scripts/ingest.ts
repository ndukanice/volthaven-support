// npm run ingest: reads the FAQ files, embeds each question, saves them.
// Safe to run again: it replaces what was there.
import { closeDb, db } from "../src/lib/db.ts";
import { asDocument, embedDocuments } from "../src/lib/embed.ts";
import { loadFaq } from "../src/lib/faq.ts";

if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  console.error("Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local");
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
      insert into faq_entries (source, question, answer, embedding)
      values (${e.source}, ${e.question}, ${e.answer},
              ${JSON.stringify(vectors[i])}::vector)`;
  }
});

console.log(`Saved ${entries.length} FAQ entries`);
await closeDb();
