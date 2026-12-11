-- Trips are now just a name; dates and places come from the itinerary.
-- Items are grouped into four categories (travel, stay, activity, other), each with a subtype,
-- and can be left unscheduled (no day yet).

-- Trips: destination is no longer entered, and dates are filled in from the items.
alter table public.trips alter column destination drop not null;
alter table public.trips alter column start_date drop not null;
alter table public.trips alter column end_date drop not null;

-- Items: kind (flight/hotel/transport/activity) becomes category + subtype.
alter table public.itinerary_items alter column day drop not null;
alter table public.itinerary_items alter column kind type text using kind::text;
alter table public.itinerary_items rename column kind to category;
alter table public.itinerary_items add column subtype text not null default 'other';

-- Convert anything created with the old shape.
update public.itinerary_items set
  category = 'travel',
  subtype = 'flight',
  sort_time = coalesce(sort_time, nullif(substr(details ->> 'departAt', 12, 5), '')::time),
  details = jsonb_strip_nulls(jsonb_build_object(
    'airline', details ->> 'airline', 'flightNumber', details ->> 'flightNumber',
    'from', details ->> 'from', 'to', details ->> 'to',
    'endDay', nullif(substr(details ->> 'arriveAt', 1, 10), ''), 'endTime', nullif(substr(details ->> 'arriveAt', 12, 5), ''),
    'confirmation', details ->> 'confirmation'))
where category = 'flight';

update public.itinerary_items set
  category = 'stay',
  subtype = 'hotel',
  details = jsonb_strip_nulls(jsonb_build_object(
    'location', coalesce(details ->> 'address', details ->> 'name'), 'endDay', details ->> 'checkOut',
    'confirmation', details ->> 'confirmation'))
where category = 'hotel';

update public.itinerary_items set
  category = 'travel',
  subtype = case details ->> 'mode' when 'transfer' then 'other' else coalesce(details ->> 'mode', 'other') end,
  sort_time = coalesce(sort_time, nullif(substr(details ->> 'departAt', 12, 5), '')::time),
  details = jsonb_strip_nulls(jsonb_build_object(
    'from', details ->> 'from', 'to', details ->> 'to',
    'endTime', nullif(substr(details ->> 'arriveAt', 12, 5), ''), 'confirmation', details ->> 'confirmation'))
where category = 'transport';

update public.itinerary_items set
  subtype = 'other',
  sort_time = coalesce(sort_time, nullif(details ->> 'startsAt', '')::time),
  details = jsonb_strip_nulls(jsonb_build_object('location', details ->> 'place', 'notes', details ->> 'notes'))
where category = 'activity' and details ? 'place';

alter table public.itinerary_items
  add constraint itinerary_items_category_check check (category in ('travel', 'stay', 'activity', 'other'));
drop type if exists item_kind;

-- copy_trip referred to the old column name.
create or replace function public.copy_trip(source uuid) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  src trips;
  new_id uuid;
begin
  select * into src from trips where id = source;
  if not found then
    raise exception 'Trip not found';
  end if;
  insert into trips (owner_id, title, destination, start_date, end_date, cover_emoji, cover_url, visibility, copied_from_id)
  values (auth.uid(), src.title || ' (my copy)', src.destination, src.start_date, src.end_date, src.cover_emoji, src.cover_url, 'private', src.id)
  returning id into new_id;
  insert into itinerary_items (trip_id, day, category, subtype, title, details, sort_time, created_by)
  select new_id, day, category, subtype, title, details, sort_time, auth.uid() from itinerary_items where trip_id = source;
  return new_id;
end;
$$;

-- Keep each trip's start and end date in step with its items.
create or replace function public.sync_trip_dates() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t uuid := coalesce(new.trip_id, old.trip_id);
begin
  update trips set
    start_date = (select min(day) from itinerary_items where trip_id = t),
    end_date = (
      select max(d) from (
        select day as d from itinerary_items where trip_id = t
        union all
        select (details ->> 'endDay')::date from itinerary_items where trip_id = t and details ->> 'endDay' ~ '^\d{4}-\d{2}-\d{2}$'
      ) days
    )
  where id = t;
  return null;
end;
$$;
create trigger itinerary_items_sync_dates after insert or update or delete on public.itinerary_items
  for each row execute function public.sync_trip_dates();

-- Backfill dates for existing trips.
update public.trips t set
  start_date = (select min(day) from public.itinerary_items where trip_id = t.id),
  end_date = greatest(
    (select max(day) from public.itinerary_items where trip_id = t.id),
    (select max((details ->> 'endDay')::date) from public.itinerary_items where trip_id = t.id and details ->> 'endDay' ~ '^\d{4}-\d{2}-\d{2}$'));
