// Runs against the database in DATABASE_URL: npm run test:db
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
afterAll(() => sql.end());

describe("the database refuses bad data", () => {
  // Each statement is wrong on purpose, so none of them changes anything.
  it.each([
    ["an unknown order status", "update orders set status = 'lost'"],
    ["a delivery date on an order still processing", "update orders set delivered_at = now() where order_number = 'VH-1001'"],
    ["a ticket with almost no description", "insert into tickets (customer_email, category, summary) values ('a@example.com', 'other', 'help')"],
  ])("rejects %s", async (_, statement) => {
    await expect(sql.unsafe(statement)).rejects.toMatchObject({
      code: "23514", // Postgres: check constraint violated
    });
  });
});

// Order totals, worked out once and used by both policy tests.
const orders = () => sql<
  { order_number: string; state: string; payment_method: string; fee: number; items: number }[]
>`
  select o.order_number, c.state, o.payment_method,
         o.delivery_fee_naira as fee,
         sum(i.quantity * i.unit_price_naira)::int as items
  from orders o
  join customers c on c.id = o.customer_id
  join order_items i on i.order_id = o.id
  group by o.id, c.state`;

describe("seed data agrees with the written policies", () => {
  it("charges the delivery fee the FAQ promises", async () => {
    const rows = await orders();
    expect(rows).toHaveLength(8);

    for (const order of rows) {
      const fee = order.items >= 100_000 ? 0 : order.state === "Lagos" ? 2000 : 4500;
      expect(order.fee, order.order_number).toBe(fee);
    }
  });

  it("allows pay on delivery only in Lagos, up to N50,000", async () => {
    const rows = (await orders()).filter((o) => o.payment_method === "pay_on_delivery");
    expect(rows.length).toBeGreaterThan(0);

    for (const order of rows) {
      expect(order.state).toBe("Lagos");
      expect(order.items).toBeLessThanOrEqual(50_000);
    }
  });
});
