import { describe, expect, it } from "vitest";
import { loadFaq, parseFaq } from "./faq";

describe("parseFaq", () => {
  it("makes one entry per question, keeping lists in the answer", () => {
    const entries = parseFaq("x.md", "# Delivery\r\n\r\n## How much?\r\nN2,000.\r\n\r\n## Where?\r\n- Lagos\r\n- Abuja\r\n");
    expect(entries).toEqual([
      { source: "x.md", topic: "Delivery", question: "How much?", answer: "N2,000." },
      { source: "x.md", topic: "Delivery", question: "Where?", answer: "- Lagos\n- Abuja" },
    ]);
  });

  it("rejects a question with no answer", () => {
    expect(() => parseFaq("x.md", "# T\n## Empty?\n")).toThrow("has no answer");
  });

  it("rejects a file with no topic", () => {
    expect(() => parseFaq("x.md", "## Q?\nA.")).toThrow("Topic");
  });
});

describe("the real FAQ files", () => {
  it("all parse, with no question asked twice", () => {
    const questions = loadFaq().map((e) => e.question);
    expect(questions.length).toBeGreaterThanOrEqual(24);
    expect(new Set(questions).size).toBe(questions.length);
  });
});
