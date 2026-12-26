import { describe, expect, it } from "vitest";
import { redact } from "./redact";

describe("redact", () => {
  it.each(["5399 8312 3456 7890", "5399-8312-3456-7890", "5399831234567890"])("removes %s", (card) => {
    expect(redact(`Charged on ${card} twice`)).toBe("Charged on [number removed] twice");
  });

  it("keeps order numbers, amounts and phone numbers", () => {
    const text = "VH-1001, N45,000, call 08031234567";
    expect(redact(text)).toBe(text);
  });
});
