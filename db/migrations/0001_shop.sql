-- VoltHaven's mock shop: customers, products, orders and support tickets.

create table public.customers (
  id bigint generated always as identity primary key,
  full_name text not null,
  email text not null unique check (email = lower(email)),
  state text not null
);

-- Money is stored as whole naira in integers, never as decimals.
create table public.products (
  sku text primary key,
  name text not null,
  category text not null check (category in
    ('charger', 'cable', 'power_bank', 'earbuds', 'speaker', 'smartwatch')),
  price_naira integer not null check (price_naira > 0)
);

create table public.orders (
  id bigint generated always as identity primary key,
  order_number text not null unique check (order_number ~ '^VH-[0-9]{4}$'),
  customer_id bigint not null references public.customers (id),
  status text not null check (status in ('processing', 'shipped',
    'out_for_delivery', 'delivered', 'cancelled', 'returned')),
  payment_method text not null check (payment_method in
    ('card', 'bank_transfer', 'pay_on_delivery')),
  delivery_fee_naira integer not null check (delivery_fee_naira >= 0),
  placed_at timestamptz not null,
  delivered_at timestamptz,
  -- a delivered or returned order has a delivery date; nothing else does
  check ((delivered_at is not null) = (status in ('delivered', 'returned')))
);

create table public.order_items (
  order_id bigint not null references public.orders (id) on delete cascade,
  sku text not null references public.products (sku),
  quantity integer not null check (quantity > 0),
  -- the price when ordered, so later price changes do not rewrite history
  unit_price_naira integer not null check (unit_price_naira > 0),
  primary key (order_id, sku)
);

create table public.tickets (
  id bigint generated always as identity primary key,
  order_id bigint references public.orders (id),
  customer_email text not null,
  category text not null check (category in
    ('delivery', 'payment', 'return', 'warranty', 'other')),
  summary text not null check (char_length(summary) between 10 and 500),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

create index orders_customer_id_idx on public.orders (customer_id);
create index tickets_order_id_idx on public.tickets (order_id);

-- This data is private. Neon gives no public web API to these tables: the only
-- way in is the connection string (DATABASE_URL), which stays on our server.
