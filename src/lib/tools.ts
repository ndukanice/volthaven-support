// The four things the agent can do. The model chooses a tool and its inputs;
// the code here decides what is actually allowed.
import { tool } from "ai";
import { z } from "zod";
import { redact } from "./redact.ts";
import { isRelevant, searchFaq } from "./search.ts";
import { findOrder, insertHandoff, insertTicket, listOrders } from "./shop.ts";

export const MAX_FAILED_LOOKUPS = 3;
export const MAX_TICKETS = 2;

// What the server remembers about one conversation. The model cannot edit it.
export type Session = {
  failedLookups: number;
  ticketsCreated: number;
  handedOff: boolean;
  conversationId?: string; // set for web chats
  customer?: { name: string; email: string }; // set by the server after sign-in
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
  // Guests must give an email. Signed-in customers never need to.
  const emailInput = session.customer ? email.optional() : (email as z.ZodType<string | undefined>);

  return {
    listMyOrders: tool({
      description: "List the signed-in customer's orders. Use when they don't give an order number.",
      inputSchema: z.object({}),
      // Takes no input on purpose: there is nothing for anyone to tamper with.
      execute: async () =>
        session.customer
          ? { signedIn: true, orders: await listOrders(session.customer.email) }
          : { signedIn: false },
    }),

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
      description: session.customer
        ? "Get one of the signed-in customer's orders by number."
        : "Get an order. Only call it once the customer has given BOTH values.",
      inputSchema: z.object({ orderNumber, email: emailInput }),
      execute: async (input) => {
        // Guardrail: stops someone guessing order numbers and emails.
        if (session.failedLookups >= MAX_FAILED_LOOKUPS) {
          return { found: false, locked: true };
        }
        // Guardrail: a signed-in customer's email always wins over anything typed.
        const who = session.customer?.email ?? input.email;
        if (!who) return { found: false, needEmail: true };
        const order = await findOrder(input.orderNumber, who);
        if (!order) {
          session.failedLookups++;
          return { found: false, locked: false };
        }
        session.verified.set(input.orderNumber, who);
        return { found: true, order };
      },
    }),

    createTicket: tool({
      description: "Open a support ticket. Only after the customer has agreed to it.",
      inputSchema: z.object({
        category: z.enum(["delivery", "payment", "return", "warranty", "other"]),
        summary: z.string().min(10).max(500),
        email: emailInput,
        orderNumber: orderNumber.optional(),
      }),
      execute: async (input) => {
        if (session.ticketsCreated >= MAX_TICKETS) {
          return { created: false, reason: "ticket limit reached for this chat" };
        }
        const who = session.customer?.email ?? input.email;
        if (!who) return { created: false, reason: "ask for their email first" };
        // Guardrail: a ticket can only be attached to an order proven to be theirs.
        if (input.orderNumber && session.verified.get(input.orderNumber) !== who) {
          return { created: false, reason: "look up the order with this email first" };
        }
        const reference = await insertTicket({ ...input, email: who, summary: redact(input.summary) });
        session.ticketsCreated++;
        return { created: true, reference };
      },
    }),

    handoffToHuman: tool({
      description: "Pass the chat to a person: when asked to, or when you cannot solve the problem.",
      inputSchema: z.object({ reason: z.string().min(5).max(300), email: email.optional() }),
      execute: async (input) => {
        if (!session.handedOff) {
          const who = session.customer?.email ?? input.email;
          await insertHandoff(redact(input.reason), who, session.conversationId);
          session.handedOff = true;
        }
        return { handedOff: true };
      },
    }),
  };
}
