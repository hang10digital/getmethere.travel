-- Ask AI, round 2 (2026-12-15). Two small tables:
--   ai_traveller_notes  what Ask AI remembers about a traveller
--   ai_ask_shares       answers someone chose to share as a read-only link (/answers/<id>)
-- Run after ai-ask.sql. Safe to run more than once.

-- Ask AI remembers: short travel preferences a traveller told Ask AI ("Hates early flights",
-- "Travels with a toddler"), used in later answers. One row per person, a dozen notes at most. Private:
-- only the person can read, change or clear theirs (they can remove any note in Ask AI).
create table if not exists public.ai_traveller_notes (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  notes text[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint ai_traveller_notes_size check (cardinality(notes) <= 12 and length(array_to_string(notes, '|')) <= 1200)
);

alter table public.ai_traveller_notes enable row level security;
drop policy if exists "own ai notes: read" on public.ai_traveller_notes;
create policy "own ai notes: read" on public.ai_traveller_notes for select to authenticated using (user_id = auth.uid());
drop policy if exists "own ai notes: add" on public.ai_traveller_notes;
create policy "own ai notes: add" on public.ai_traveller_notes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own ai notes: change" on public.ai_traveller_notes;
create policy "own ai notes: change" on public.ai_traveller_notes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own ai notes: clear" on public.ai_traveller_notes;
create policy "own ai notes: clear" on public.ai_traveller_notes for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.ai_traveller_notes to authenticated;

-- Shared answers: a copy of one question and its answer, made when the asker taps Share. Anyone with the
-- link can read it (signed in or not); opening it never calls the AI or uses anyone's credits. Only the
-- person who shared it can remove it. No names are stored with it.
create table if not exists public.ai_ask_shares (
  id text primary key check (id ~ '^[A-Za-z0-9]{10}$'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 1000),
  reply text not null check (char_length(reply) between 1 and 8000),
  cards jsonb check (cards is null or (jsonb_typeof(cards) = 'array' and pg_column_size(cards) < 60000)),
  created_at timestamptz not null default now()
);
create index if not exists ai_ask_shares_user on public.ai_ask_shares (user_id, created_at desc);

alter table public.ai_ask_shares enable row level security;
drop policy if exists "shared answers: anyone with the link" on public.ai_ask_shares;
create policy "shared answers: anyone with the link" on public.ai_ask_shares for select to anon, authenticated using (true);
drop policy if exists "shared answers: share own" on public.ai_ask_shares;
create policy "shared answers: share own" on public.ai_ask_shares for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "shared answers: remove own" on public.ai_ask_shares;
create policy "shared answers: remove own" on public.ai_ask_shares for delete to authenticated using (user_id = auth.uid());
grant select on public.ai_ask_shares to anon, authenticated;
grant insert, delete on public.ai_ask_shares to authenticated;

notify pgrst, 'reload schema';
