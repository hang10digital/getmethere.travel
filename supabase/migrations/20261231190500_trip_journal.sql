-- Trip recaps: a journal for trips that have happened.
-- Each person on a trip writes their own notes: one for the whole trip ("what you'd tell a friend") and one
-- per day. Notes are private to the people on the trip unless the writer chooses to show them on the trip
-- when the trip itself is public or link-shared (shared = true). Everything else on a recap (numbers,
-- route, photo reel) is worked out from the trip's plans, so it needs no storage.
-- Safe to run more than once.

create table if not exists public.trip_journal (
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  -- 'trip' for the whole-trip note, else the day it's about (YYYY-MM-DD).
  entry text not null check (entry = 'trip' or entry ~ '^\d{4}-\d{2}-\d{2}$'),
  body text not null check (char_length(body) between 1 and 2000),
  shared boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (trip_id, user_id, entry)
);
alter table public.trip_journal enable row level security;

-- Read: your own notes; everyone on the trip reads each other's; shared notes on a trip you can see.
drop policy if exists "journal readers" on public.trip_journal;
create policy "journal readers" on public.trip_journal for select to anon, authenticated
  using (
    user_id = auth.uid()
    or public.is_trip_member(trip_id)
    or (shared and public.can_view_trip(trip_id))
  );

-- Write: only your own notes, only on a trip you're on.
drop policy if exists "journal writers add" on public.trip_journal;
create policy "journal writers add" on public.trip_journal for insert to authenticated
  with check (user_id = auth.uid() and public.is_trip_member(trip_id));

drop policy if exists "journal writers change" on public.trip_journal;
create policy "journal writers change" on public.trip_journal for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_trip_member(trip_id));

drop policy if exists "journal writers remove" on public.trip_journal;
create policy "journal writers remove" on public.trip_journal for delete to authenticated
  using (user_id = auth.uid());

grant select on table public.trip_journal to anon;
grant select, insert, update, delete on table public.trip_journal to authenticated;

create index if not exists trip_journal_trip on public.trip_journal (trip_id);
