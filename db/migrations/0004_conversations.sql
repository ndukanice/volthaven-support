-- Chats are stored on the server, so a visitor cannot edit the history.
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  messages jsonb not null default '[]',
  session jsonb not null,
  busy_until timestamptz, -- set while a reply is being written
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Used for hourly limits. client_hash is a scrambled IP address.
create table public.chat_events (
  client_hash text not null,
  kind text not null check (kind in ('message', 'failed_lookup')),
  created_at timestamptz not null default now()
);
create index chat_events_recent_idx on public.chat_events (client_hash, kind, created_at);
