-- Getmethere.travel: save other people's trips. Paste into Supabase SQL Editor and click Run.
-- Safe to run more than once.
--
-- A saved trip is a private bookmark: only you can see what you've saved. You can only save trips
-- you're allowed to see (public, link-shared, or ones you plan).

create table if not exists public.trip_saves (
  user_id uuid not null references public.profiles (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, trip_id)
);

alter table public.trip_saves enable row level security;
revoke all on public.trip_saves from anon;

drop policy if exists "see your own saves" on public.trip_saves;
create policy "see your own saves" on public.trip_saves for select to authenticated using (user_id = auth.uid());

drop policy if exists "save trips you can see" on public.trip_saves;
create policy "save trips you can see" on public.trip_saves for insert to authenticated
  with check (user_id = auth.uid() and public.can_view_trip(trip_id));

drop policy if exists "unsave your own" on public.trip_saves;
create policy "unsave your own" on public.trip_saves for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.trip_saves to authenticated;
