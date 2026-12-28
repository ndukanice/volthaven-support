-- Conversations waiting for a person. The admin dashboard will list these.
create table public.handoffs (
  id bigint generated always as identity primary key,
  reason text not null,
  customer_email text,
  status text not null default 'waiting' check (status in ('waiting', 'done')),
  created_at timestamptz not null default now()
);
