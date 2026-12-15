-- A shared photo album link on a trip (Google Photos, iCloud shared album, or any https link).
-- We only store the link; photos stay with Google/Apple, so there's no storage cost.
-- Privacy: a separate table (not a trips column) so the link is never readable on public or
-- link-shared trips: only people on the trip see it. Planners and contributors can set or remove it.
-- Safe to run more than once.

create table if not exists public.trip_albums (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  url text not null check (char_length(url) between 10 and 500 and url ~* '^https://[^[:space:]]+$'),
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  updated_at timestamptz not null default now()
);
alter table public.trip_albums enable row level security;

drop policy if exists "trip members see album" on public.trip_albums;
create policy "trip members see album" on public.trip_albums for select to authenticated
  using (public.is_trip_member(trip_id));

drop policy if exists "suggesters add album" on public.trip_albums;
create policy "suggesters add album" on public.trip_albums for insert to authenticated
  with check (created_by = auth.uid() and public.can_suggest_trip(trip_id));

drop policy if exists "suggesters change album" on public.trip_albums;
create policy "suggesters change album" on public.trip_albums for update to authenticated
  using (public.can_suggest_trip(trip_id)) with check (public.can_suggest_trip(trip_id));

drop policy if exists "suggesters remove album" on public.trip_albums;
create policy "suggesters remove album" on public.trip_albums for delete to authenticated
  using (public.can_suggest_trip(trip_id));

grant select, insert, update, delete on table public.trip_albums to authenticated;
