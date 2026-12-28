// Database reads and writes for the dashboard. Callers check the role first.
import type { ModelMessage } from "ai";
import { z } from "zod";
import { db } from "./db.ts";
import { asDocument, embedDocuments } from "./embed.ts";

export const FaqInput = z.object({
  id: z.coerce.number().int().positive().optional(),
  topic: z.string().trim().min(2).max(60),
  question: z.string().trim().min(5).max(200),
  answer: z.string().trim().min(5).max(2000),
});

export const listFaq = () => db()<
  { id: number; topic: string; question: string; answer: string }[]
>`select id::int as id, topic, question, answer from faq_entries order by topic, id`;

// The embedding is redone on every save, or search would use the old meaning.
export async function saveFaq(input: z.infer<typeof FaqInput>, embed = embedDocuments) {
  const { id, topic, question, answer } = input;
  const [vector] = await embed([asDocument(topic, `${question}\n${answer}`)]);
  const embedding = JSON.stringify(vector);
  if (id) {
    await db()`
      update faq_entries set topic = ${topic}, question = ${question}, answer = ${answer},
        embedding = ${embedding}::vector, updated_at = now()
      where id = ${id}`;
  } else {
    await db()`
      insert into faq_entries (source, topic, question, answer, embedding)
      values ('admin', ${topic}, ${question}, ${answer}, ${embedding}::vector)`;
  }
}

export const deleteFaq = (id: number) => db()`delete from faq_entries where id = ${id}`;

export const listConversations = () => db()<
  { id: string; updated_at: Date; first: string | null; messages: number }[]
>`
  select id, updated_at, messages->0->>'content' as first,
         jsonb_array_length(messages) as messages
  from conversations where jsonb_array_length(messages) > 0
  order by updated_at desc limit 50`;

export async function getTranscript(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row] = await db()<{ messages: ModelMessage[] }[]>`
    select messages from conversations where id = ${id}`;
  if (!row) return null;
  // Turns stored model messages into lines a person can read.
  return row.messages.flatMap((message) => {
    if (typeof message.content === "string") return [{ who: message.role, text: message.content }];
    return message.content.flatMap((part) => {
      if (part.type === "text" && part.text) return [{ who: message.role, text: part.text }];
      if (part.type === "tool-call") return [{ who: "tool", text: `used ${part.toolName}` }];
      return [];
    });
  });
}

export const listHandoffs = () => db()<
  { id: number; reason: string; email: string | null; conversation_id: string | null; created_at: Date }[]
>`
  select id::int as id, reason, customer_email as email, conversation_id, created_at
  from handoffs where status = 'waiting' order by created_at`;

export const listTickets = () => db()<
  { id: number; category: string; summary: string; email: string; order_number: string | null; created_at: Date }[]
>`
  select t.id::int as id, t.category, t.summary, t.customer_email as email,
         o.order_number, t.created_at
  from tickets t left join orders o on o.id = t.order_id
  where t.status = 'open' order by t.created_at`;

export const closeHandoff = (id: number) => db()`update handoffs set status = 'done' where id = ${id}`;
export const resolveTicket = (id: number) => db()`update tickets set status = 'resolved' where id = ${id}`;
