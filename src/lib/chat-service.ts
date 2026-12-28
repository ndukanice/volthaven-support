// One turn of a web chat: check limits, load the history, run the agent, save.
import type { ModelMessage } from "ai";
import { z } from "zod";
import { runAgent } from "./agent.ts";
import { db } from "./db.ts";
import { DEMO_USER_IDS, DEMO_USERS } from "./demo-users.ts";
import { redact } from "./redact.ts";
import { newSession, type Session } from "./tools.ts";

export const MAX_MESSAGE = 500;
export const MAX_TURNS = 20; // per conversation
export const MAX_MESSAGES_PER_HOUR = 40; // per visitor, protects the free AI quota

const Body = z.object({
  message: z.string().trim().min(1).max(MAX_MESSAGE),
  conversationId: z.uuid().optional(),
  // Picks a sample account. The browser can never send an email of its own.
  demoUser: z.enum(DEMO_USER_IDS).optional(),
});

type SavedSession = Omit<Session, "verified"> & { verified: [string, string][] };
const save = (s: Session): SavedSession => ({ ...s, verified: [...s.verified] });
const load = (s: SavedSession): Session => ({ ...s, verified: new Map(s.verified) });
// Drops anything JSON cannot hold before it goes into a jsonb column.
const json = (value: unknown) => db().json(JSON.parse(JSON.stringify(value)));

const fail = (status: number, error: string) => ({ status, body: { error } });

async function countLastHour(clientHash: string, kind: "message" | "failed_lookup") {
  const [row] = await db()<{ n: number }[]>`
    select count(*)::int as n from chat_events
    where client_hash = ${clientHash} and kind = ${kind}
      and created_at > now() - interval '1 hour'`;
  return row.n;
}

export async function handleChat(input: unknown, clientHash: string, agent = runAgent) {
  const parsed = Body.safeParse(input);
  if (!parsed.success) return fail(400, `Send a message of 1 to ${MAX_MESSAGE} characters.`);
  const message = redact(parsed.data.message); // never keep card numbers
  const sql = db();

  await sql`insert into chat_events (client_hash, kind) values (${clientHash}, 'message')`;
  if ((await countLastHour(clientHash, "message")) > MAX_MESSAGES_PER_HOUR) {
    return fail(429, "You've sent a lot of messages. Please try again in an hour.");
  }

  let id = parsed.data.conversationId;
  if (!id) {
    // Who the customer is gets fixed when the chat starts, and never changes.
    const fresh = newSession();
    if (parsed.data.demoUser) fresh.customer = DEMO_USERS[parsed.data.demoUser];
    const [row] = await sql<{ id: string }[]>`
      insert into conversations (session) values (${json(save(fresh))}) returning id`;
    id = row.id;
  }

  // Claim the conversation, so two messages at once cannot dodge the limits.
  const [chat] = await sql<{ messages: ModelMessage[]; session: SavedSession }[]>`
    update conversations set busy_until = now() + interval '1 minute'
    where id = ${id} and (busy_until is null or busy_until < now())
    returning messages, session`;
  if (!chat) return fail(409, "Please wait for the last reply, or start a new chat.");

  const session = load(chat.session);
  session.conversationId = id;
  // Counted per visitor, so starting a new chat does not reset the lock.
  const failedBefore = await countLastHour(clientHash, "failed_lookup");
  session.failedLookups = failedBefore;
  let messages = chat.messages;

  try {
    if (messages.filter((m) => m.role === "user").length >= MAX_TURNS) {
      return fail(429, "This chat is very long. Please start a new one.");
    }
    const asked: ModelMessage[] = [...messages, { role: "user", content: message }];
    const reply = await agent(asked, session);
    messages = [...asked, ...reply.newMessages];
    // The chat shows plain text, so drop bold markers if the model adds them anyway.
    const text = reply.text.replaceAll("**", "");
    return { status: 200, body: { conversationId: id, reply: text } };
  } catch (error) {
    console.error(error);
    return fail(503, "The assistant is busy right now. Please try again shortly.");
  } finally {
    // Runs even when the AI fails: a tool may already have changed the session.
    for (let i = failedBefore; i < session.failedLookups; i++) {
      await sql`insert into chat_events (client_hash, kind) values (${clientHash}, 'failed_lookup')`;
    }
    await sql`
      update conversations
      set messages = ${json(messages)}, session = ${json(save(session))},
          busy_until = null, updated_at = now()
      where id = ${id}`;
  }
}
