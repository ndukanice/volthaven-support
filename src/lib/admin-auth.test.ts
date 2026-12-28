import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeToken, readToken, roleForPassword, SESSION_HOURS } from "./admin-auth";

beforeEach(() => {
  vi.stubEnv("ADMIN_PASSWORD", "admin-password-123");
  vi.stubEnv("VIEWER_PASSWORD", "short");
  vi.stubEnv("SESSION_SECRET", "s".repeat(32));
});

describe("admin sign-in", () => {
  it("gives the role that matches the password", () => {
    expect(roleForPassword("admin-password-123")).toBe("admin");
    expect(roleForPassword("wrong")).toBeNull();
  });

  it("switches off a role whose password is too short", () => {
    expect(roleForPassword("short")).toBeNull();
  });

  it("accepts its own token until it expires", () => {
    const token = makeToken("viewer", 0);
    expect(readToken(token, 1000)).toBe("viewer");
    expect(readToken(token, SESSION_HOURS * 3_600_000 + 1)).toBeNull();
  });

  it("rejects a viewer token edited to say admin", () => {
    expect(readToken(makeToken("viewer").replace("viewer", "admin"))).toBeNull();
    expect(readToken(undefined)).toBeNull();
  });
});
