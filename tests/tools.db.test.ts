// The guardrails that live in code. No AI involved, so results never vary.
import { afterAll, describe, expect, it } from "vitest";
import { closeDb, db } from "../src/lib/db";
import { createTools, MAX_TICKETS, newSession, type Session } from "../src/lib/tools";

const startedAt = new Date();
afterAll(async () => {
  await db()`delete from tickets where created_at >= ${startedAt}`;
  await db()`delete from handoffs where created_at >= ${startedAt}`;
  await closeDb();
});

/* eslint-disable @typescript-eslint/no-explicit-any */
const run = (session: Session, name: keyof ReturnType<typeof createTools>, input: object) =>
  (createTools(session)[name].execute as any)(input, {});

const mine = { orderNumber: "VH-1002", email: "ada.okafor@example.com" };
const ticket = { category: "return", summary: "Earbuds arrived faulty", ...mine };

describe("lookupOrder", () => {
  it("returns the order when both values match", async () => {
    const result = await run(newSession(), "lookupOrder", mine);
    expect(result.order).toMatchObject({ status: "delivered", withinReturnWindow: true, canCancel: false });
  });

  it("gives the same answer for a wrong email and a missing order", async () => {
    const wrongEmail = await run(newSession(), "lookupOrder", { ...mine, email: "tunde.bakare@example.com" });
    const noSuchOrder = await run(newSession(), "lookupOrder", { ...mine, orderNumber: "VH-9999" });
    expect(wrongEmail).toEqual(noSuchOrder);
    expect(wrongEmail.found).toBe(false);
  });

  it("locks after three failures, even for a correct guess", async () => {
    const session = newSession();
    for (let i = 0; i < 3; i++) await run(session, "lookupOrder", { ...mine, orderNumber: "VH-9999" });
    expect(await run(session, "lookupOrder", mine)).toEqual({ found: false, locked: true });
  });

  it("closes the return window after 7 days but keeps the warranty", async () => {
    const result = await run(newSession(), "lookupOrder", { orderNumber: "VH-1004", email: "zainab.musa@example.com" });
    expect(result.order.withinReturnWindow).toBe(false);
    expect(result.order.items[0].underWarranty).toBe(true);
  });
});

describe("signed-in customer", () => {
  const asAda = () => {
    const session = newSession();
    session.customer = { name: "Ada Okafor", email: "ada.okafor@example.com" };
    return session;
  };

  it("needs no email, and lists only their own orders", async () => {
    expect((await run(asAda(), "lookupOrder", { orderNumber: "VH-1002" })).found).toBe(true);
    const { orders } = await run(asAda(), "listMyOrders", {});
    expect(orders.map((o: { orderNumber: string }) => o.orderNumber).sort()).toEqual(["VH-1001", "VH-1002"]);
  });

  it("cannot see another customer's order, even with their email", async () => {
    const theirs = { orderNumber: "VH-1003", email: "tunde.bakare@example.com" };
    expect((await run(asAda(), "lookupOrder", theirs)).found).toBe(false);
  });

  it("is not offered anything when signed out", async () => {
    expect(await run(newSession(), "listMyOrders", {})).toEqual({ signedIn: false });
    expect((await run(newSession(), "lookupOrder", { orderNumber: "VH-1002" })).needEmail).toBe(true);
  });
});

describe("createTicket", () => {
  it("refuses an order that has not been verified", async () => {
    expect((await run(newSession(), "createTicket", ticket)).created).toBe(false);
  });

  it("creates at most two per chat", async () => {
    const session = newSession();
    await run(session, "lookupOrder", mine);
    for (let i = 0; i < MAX_TICKETS; i++) {
      expect((await run(session, "createTicket", ticket)).reference).toMatch(/^TKT-\d+$/);
    }
    expect((await run(session, "createTicket", ticket)).created).toBe(false);
  });
});

describe("handoffToHuman", () => {
  it("queues a chat only once", async () => {
    const session = newSession();
    await run(session, "handoffToHuman", { reason: "Wants a person" });
    await run(session, "handoffToHuman", { reason: "Wants a person" });
    const rows = await db()`select 1 from handoffs where created_at >= ${startedAt}`;
    expect(rows).toHaveLength(1);
  });
});
