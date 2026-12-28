// The four things the agent can do. The model chooses a tool and its inputs;
// the code here decides what is actually allowed.
import { tool } from "ai";
import { z } from "zod";
import { redact } from "./redact.ts";
import { isRelevant, searchFaq } from "./search.ts";
import { findOrder, insertHandoff, insertTicket } from "./shop.ts";

export const MAX_FAILED_LOOKUPS = 3;
export const MAX_TICKETS = 2;

// What the server remembers about one conversation. The model cannot edit it.
export type Session = {
  failedLookups: number;
  ticketsCreated: number;
  handedOff: boolean;
  conversationId?: string; // set for web chats
  verified: Map<string, string>; // order number -> email that matched it
};

export const newSession = (): Session => ({
  failedLookups: 0,
  ticketsCreated: 0,
  handedOff: false,
  verified: new Map(),
});

const orderNumber = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^VH-\d{4}$/)
  .describe("Looks like VH-1001");
const email = z.string().trim().toLowerCase().pipe(z.email());

export function createTools(session: Session) {
  return {
    searchFaq: tool({
      description: "Search VoltHaven's policies and FAQ. Use for any question about the shop.",
      inputSchema: z.object({ question: z.string().max(500) }),
      execute: async ({ question }) => {
        const matches = await searchFaq(question);
        if (!isRelevant(matches)) return { found: false };
        return {
          found: true,
          entries: matches.map((m) => ({ question: m.question, answer: m.answer })),
        };
      },
    }),

    lookupOrder: tool({
      description: "Get an order. Only call it once the customer has given BOTH values.",
      inputSchema: z.object({ orderNumber, email }),
      execute: async (input) => {
        // Guardrail: stops someone guessing order numbers and emails.
        if (session.failedLookups >= MAX_FAILED_LOOKUPS) {
          return { found: false, locked: true };
        }
        const order = await findOrder(input.orderNumber, input.email);
        if (!order) {
          session.failedLookups++;
          return { found: false, locked: false };
        }
        session.verified.set(input.orderNumber, input.email);
        return { found: true, order };
      },
    }),

    createTicket: tool({
      description: "Open a support ticket. Only after the customer has agreed to it.",
      inputSchema: z.object({
        category: z.enum(["delivery", "payment", "return", "warranty", "other"]),
        summary: z.string().min(10).max(500),
        email,
        orderNumber: orderNumber.optional(),
      }),
      execute: async (input) => {
        if (session.ticketsCreated >= MAX_TICKETS) {
          return { created: false, reason: "ticket limit reached for this chat" };
        }
        // Guardrail: a ticket can only be attached to an order proven to be theirs.
        if (input.orderNumber && session.verified.get(input.orderNumber) !== input.email) {
          return { created: false, reason: "look up the order with this email first" };
        }
        const reference = await insertTicket({ ...input, summary: redact(input.summary) });
        session.ticketsCreated++;
        return { created: true, reference };
      },
    }),

    handoffToHuman: tool({
      description: "Pass the chat to a person: when asked to, or when you cannot solve the problem.",
      inputSchema: z.object({ reason: z.string().min(5).max(300), email: email.optional() }),
      execute: async (input) => {
        if (!session.handedOff) {
          await insertHandoff(redact(input.reason), input.email, session.conversationId);
          session.handedOff = true;
        }
        return { handedOff: true };
      },
    }),
  };
}
