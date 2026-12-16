-- Countries can be saved to a trip ("Saved for this trip" on the Resources tab), like cities.
-- Safe to run more than once.
alter table public.trip_resources drop constraint if exists trip_resources_kind_check;
alter table public.trip_resources add constraint trip_resources_kind_check
  check (kind in ('city', 'area', 'list', 'day', 'flight', 'guide', 'trip', 'country'));
