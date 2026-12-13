-- Saved for this trip (2026-12-13).
--
-- trip_resources: guides (lists), neighbourhoods, cities and sample days that the people planning a
-- trip keep with it while they plan. Shown at the top of the trip's Ideas tab. Places and experiences
-- don't go here: they go into the trip as ideas, as before.
--
-- * kind/key are the same as in hearts: city = city key, area = "<city key>|<area slug>",
--   list = list id, day = "<city key>|<day id>".
-- * Only people on the trip (owner, planners, viewers) see them, even on a public trip.
-- * Planners add and remove them. At most 100 per trip.
--
-- Safe to run more than once.

create table if not exists public.trip_resources (
  trip_id uuid not null references public.trips (id) on delete cascade,
  kind text not null check (kind in ('city', 'area', 'list', 'day')),
  key text not null check (char_length(key) between 1 and 220),
  name text not null check (char_length(name) between 1 and 160),
  location text check (char_length(location) <= 120),
  photo_url text check (photo_url is null or (photo_url like 'https://%' and char_length(photo_url) <= 800)),
  added_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (trip_id, kind, key)
);

create index if not exists trip_resources_trip on public.trip_resources (trip_id, created_at);

alter table public.trip_resources enable row level security;

drop policy if exists "people on the trip see its saves" on public.trip_resources;
create policy "people on the trip see its saves" on public.trip_resources for select to authenticated
  using (public.is_trip_member(trip_id));
drop policy if exists "planners save to the trip" on public.trip_resources;
create policy "planners save to the trip" on public.trip_resources for insert to authenticated
  with check (added_by = auth.uid() and public.can_edit_trip(trip_id));
drop policy if exists "planners remove trip saves" on public.trip_resources;
create policy "planners remove trip saves" on public.trip_resources for delete to authenticated
  using (public.can_edit_trip(trip_id));

grant select, insert, delete on public.trip_resources to authenticated;

-- At most 100 saves per trip.
create or replace function public.trip_resources_limit() returns trigger
language plpgsql security definer
set search_path to ''
as $$
begin
  if (select count(*) from public.trip_resources where trip_id = new.trip_id) >= 100 then
    raise exception 'A trip can keep up to 100 saved guides, neighbourhoods and days.';
  end if;
  return new;
end;
$$;

drop trigger if exists trip_resources_limit on public.trip_resources;
create trigger trip_resources_limit before insert on public.trip_resources
  for each row execute function public.trip_resources_limit();
