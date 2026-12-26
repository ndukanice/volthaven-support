-- The searchable knowledge base. Filled by: npm run ingest
create extension if not exists vector;

create table public.faq_entries (
  id bigint generated always as identity primary key,
  source text not null,
  question text not null unique,
  answer text not null,
  embedding vector(768) not null
);
-- No search index: with a few dozen rows, comparing against every one is
-- instant and exact. Project 2 needed one because it had far more chunks.
