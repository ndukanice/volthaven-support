// Everything the agent can read or change in the shop database.
// The business rules live here, in code, so the AI never has to work them out.
import { db } from "./db.ts";

const RETURN_DAYS = 7;
const WARRANTY_MONTHS: Record<string, number> = {
  power_bank: 6, earbuds: 6, speaker: 6, smartwatch: 6, charger: 3, cable: 3,
};

type Row = {
  status: string;
  delivery_fee: number;
  days_since_delivery: number | null;
  months_since_delivery: number | null;
  name: string;
  category: string;
  quantity: number;
  unit_price: number;
};

// Returns null unless BOTH the order number and the email match. The caller
// cannot tell which one was wrong.
export async function findOrder(orderNumber: string, email: string) {
  const rows = await db()<Row[]>`
    select o.status, o.delivery_fee_naira as delivery_fee,
           extract(day from now() - o.delivered_at)::int as days_since_delivery,
           (extract(year from age(now(), o.delivered_at)) * 12
             + extract(month from age(now(), o.delivered_at)))::int as months_since_delivery,
           p.name, p.category, i.quantity, i.unit_price_naira as unit_price
    from orders o
    join customers c on c.id = o.customer_id
    join order_items i on i.order_id = o.id
    join products p on p.sku = i.sku
    where o.order_number = ${orderNumber} and c.email = ${email}`;
  if (rows.length === 0) return null;

  const [order] = rows;
  const delivered = order.status === "delivered";
  const itemsTotal = rows.reduce((sum, r) => sum + r.quantity * r.unit_price, 0);
  return {
    orderNumber,
    status: order.status,
    totalNaira: itemsTotal + order.delivery_fee,
    deliveryFeeNaira: order.delivery_fee,
    daysSinceDelivery: order.days_since_delivery,
    canCancel: order.status === "processing",
    withinReturnWindow: delivered && order.days_since_delivery! <= RETURN_DAYS,
    items: rows.map((r) => ({
      name: r.name,
      quantity: r.quantity,
      underWarranty: delivered && order.months_since_delivery! < WARRANTY_MONTHS[r.category],
    })),
  };
}

export const listOrders = (email: string) => db()<
  { orderNumber: string; status: string; items: string }[]
>`
  select o.order_number as "orderNumber", o.status,
         string_agg(p.name, ', ' order by p.name) as items
  from orders o
  join customers c on c.id = o.customer_id
  join order_items i on i.order_id = o.id
  join products p on p.sku = i.sku
  where c.email = ${email}
  group by o.id order by o.placed_at desc`;

export async function insertTicket(ticket: {
  orderNumber?: string;
  email: string;
  category: string;
  summary: string;
}) {
  const [row] = await db()<{ id: number }[]>`
    insert into tickets (order_id, customer_email, category, summary)
    values ((select id from orders where order_number = ${ticket.orderNumber ?? null}),
            ${ticket.email}, ${ticket.category}, ${ticket.summary})
    returning id::int as id`;
  return `TKT-${row.id}`;
}

export async function insertHandoff(reason: string, email?: string, conversationId?: string) {
  await db()`insert into handoffs (reason, customer_email, conversation_id)
             values (${reason}, ${email ?? null}, ${conversationId ?? null})`;
}
