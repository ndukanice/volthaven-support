// Retrieval: find the FAQ entries closest in meaning to a question.
import { db } from "./db.ts";
import { embedQuestion } from "./embed.ts";

export type Match = {
  source: string;
  question: string;
  answer: string;
  similarity: number;
};

// Chosen from real scores: shop questions scored 0.67 and up, unrelated ones
// 0.59 and below. It only stops obvious junk; the agent's rules do the rest.
export const MIN_SIMILARITY = 0.63;

export const isRelevant = (matches: Match[]) =>
  matches.length > 0 && matches[0].similarity >= MIN_SIMILARITY;

export async function searchFaq(question: string, count = 3): Promise<Match[]> {
  const vector = JSON.stringify(await embedQuestion(question));
  // <=> is pgvector's cosine distance, so 1 - distance is the similarity.
  return db()<Match[]>`
    select source, question, answer,
           1 - (embedding <=> ${vector}::vector) as similarity
    from faq_entries
    order by embedding <=> ${vector}::vector
    limit ${count}`;
}
