-- What the admin dashboard needs on top of the earlier tables.
alter table public.faq_entries
  add column topic text not null default 'General',
  add column updated_at timestamptz not null default now();

-- Lets a person open the chat that asked for help.
alter table public.handoffs
  add column conversation_id uuid references public.conversations (id) on delete set null;

-- Wrong admin passwords are counted, to slow down guessing.
alter table public.chat_events drop constraint chat_events_kind_check;
alter table public.chat_events add constraint chat_events_kind_check
  check (kind in ('message', 'failed_lookup', 'failed_login'));
