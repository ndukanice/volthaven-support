// The dashboard's rules. A fake embedding is used, so no AI calls.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { makeToken } from "../src/lib/admin-auth";
import { listFaq, saveFaq } from "../src/lib/admin-data";
import { closeDb, db } from "../src/lib/db";

// Stand in for the browser's cookie.
let cookie: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie ? { value: cookie } : undefined) }),
  headers: async () => new Headers(),
}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ refresh: () => {} }));

const actions = await import("../src/app/admin/actions");
const question = "A test question from admin.db.test?";
const fakeEmbed = async () => [Array(768).fill(0.1)];

beforeEach(() => vi.stubEnv("SESSION_SECRET", "s".repeat(32)));
afterAll(async () => {
  await db()`delete from faq_entries where question = ${question}`;
  await closeDb();
});

const form = () => {
  const data = new FormData();
  for (const [k, v] of Object.entries({ id: "1", topic: "Test", question, answer: "An answer." })) data.set(k, v);
  return data;
};

describe.each(["saveFaqEntry", "deleteFaqEntry", "finishHandoff", "finishTicket"] as const)("%s", (name) => {
  it("is refused for a viewer", async () => {
    cookie = makeToken("viewer");
    await expect(actions[name](form())).rejects.toThrow("Only an admin");
  });

  it("is refused when signed out", async () => {
    cookie = undefined;
    await expect(actions[name](form())).rejects.toThrow("NEXT_REDIRECT");
  });
});

describe("saveFaq", () => {
  it("adds an entry, then updates the same one", async () => {
    await saveFaq({ topic: "Test", question, answer: "First." }, fakeEmbed);
    const added = (await listFaq()).find((e) => e.question === question)!;
    await saveFaq({ id: added.id, topic: "Test", question, answer: "Second." }, fakeEmbed);
    const matching = (await listFaq()).filter((e) => e.question === question);
    expect(matching.map((e) => e.answer)).toEqual(["Second."]);
  });
});
