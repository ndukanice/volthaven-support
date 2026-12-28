// npm run ask -- "your question": shows what the search finds.
import { closeDb } from "../src/lib/db.ts";
import { isRelevant, searchFaq } from "../src/lib/search.ts";

const question = process.argv.slice(2).join(" ").trim();
if (!question) {
  console.error('Usage: npm run ask -- "How much is delivery?"');
  process.exit(1);
}

const matches = await searchFaq(question);
for (const m of matches) {
  console.log(`${m.similarity.toFixed(3)}  ${m.question}  (${m.source})`);
}
console.log(isRelevant(matches) ? "-> relevant enough to answer from" : "-> not in the FAQ");
await closeDb();
