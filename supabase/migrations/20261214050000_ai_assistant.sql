-- AI history: recent AI trip drafts (per person) and each trip's AI assistant chat (shared by its planners).
-- Run after ai-credits.sql. Safe to run more than once.

-- Recent drafts on the "Plan with AI" page. Only the person who drafted it sees it. We keep each person's
-- last 20, and none older than 90 days (cleaned up whenever they draft again).
create table if not exists public.ai_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prompt text not null check (char_length(prompt) <= 1000),
  details jsonb not null default '{}'::jsonb,
  draft jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_drafts_user on public.ai_drafts (user_id, created_at desc);

alter table public.ai_drafts enable row level security;
drop policy if exists "own drafts: read" on public.ai_drafts;
create policy "own drafts: read" on public.ai_drafts for select to authenticated using (user_id = auth.uid());
drop policy if exists "own drafts: add" on public.ai_drafts;
create policy "own drafts: add" on public.ai_drafts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own drafts: delete" on public.ai_drafts;
create policy "own drafts: delete" on public.ai_drafts for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.ai_drafts to authenticated;

create or replace function public.ai_drafts_trim() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from ai_drafts d
   where d.user_id = new.user_id
     and (d.created_at < now() - interval '90 days'
          or d.id in (select id from ai_drafts where user_id = new.user_id order by created_at desc offset 20));
  return null;
end $$;
drop trigger if exists ai_drafts_trim on public.ai_drafts;
create trigger ai_drafts_trim after insert on public.ai_drafts for each row execute function public.ai_drafts_trim();

-- The trip assistant's conversation. Everyone who can plan the trip sees it and can ask it things.
create table if not exists public.trip_ai_messages (
  id bigserial primary key,
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,   -- who asked (null for the assistant's replies)
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 8000),
  suggestions jsonb,                                            -- plans the assistant suggested, to add with one tap
  created_at timestamptz not null default now()
);
create index if not exists trip_ai_messages_trip on public.trip_ai_messages (trip_id, created_at);

alter table public.trip_ai_messages enable row level security;
drop policy if exists "planners: read" on public.trip_ai_messages;
create policy "planners: read" on public.trip_ai_messages for select to authenticated using (public.can_edit_trip(trip_id));
drop policy if exists "planners: add" on public.trip_ai_messages;
create policy "planners: add" on public.trip_ai_messages for insert to authenticated
  with check (public.can_edit_trip(trip_id) and (role = 'assistant' or user_id = auth.uid()));
drop policy if exists "planners: clear" on public.trip_ai_messages;
create policy "planners: clear" on public.trip_ai_messages for delete to authenticated using (public.can_edit_trip(trip_id));
grant select, insert, delete on public.trip_ai_messages to authenticated;
grant usage on sequence public.trip_ai_messages_id_seq to authenticated;
