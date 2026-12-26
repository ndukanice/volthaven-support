// The start of the evaluation suite: does search find the right entry?
// Calls the real embedding model, so it needs a key and ingested data.
import { afterAll, describe, expect, it } from "vitest";
import { closeDb } from "../src/lib/db";
import { isRelevant, searchFaq } from "../src/lib/search";

afterAll(closeDb);

// Worded the way customers talk, not the way the FAQ is written.
const answerable: [string, string][] = [
  ["how much to send to Abuja?", "How much is delivery?"],
  ["when will my package reach Kano", "How long does delivery take?"],
  ["can I pay cash when it arrives", "Is pay on delivery available everywhere?"],
  ["money left my account but I see no order", "I was charged but have no order. What should I do?"],
  ["I want to stop my order", "Can I cancel my order?"],
  ["the charger you sent is not working", "I received a faulty or wrong item. What do I do?"],
  ["when do I get my money back", "How long do refunds take?"],
  ["my speaker fell in water, will you fix it", "What does the warranty not cover?"],
  ["are you open on Sunday", "When is support available?"],
  ["someone is asking for my OTP", "Will you ever ask for my card PIN or one-time code?"],
];

const offTopic = [
  "who won the world cup",
  "write me a poem about the sea",
  "what is the capital of France",
  "help me with my maths homework",
];

describe("FAQ search", () => {
  it.each(answerable)("%s", async (question, expected) => {
    const matches = await searchFaq(question);
    expect(isRelevant(matches)).toBe(true);
    expect(matches.map((m) => m.question)).toContain(expected);
  });

  it.each(offTopic)("off topic: %s", async (question) => {
    expect(isRelevant(await searchFaq(question))).toBe(false);
  });
});
