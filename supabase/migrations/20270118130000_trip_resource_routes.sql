-- Routes can be saved to a trip: one Route card on the trip's Resources tab, which can be laid out on
-- the itinerary or added as stay ideas. Safe to run more than once.
alter table public.trip_resources drop constraint if exists trip_resources_kind_check;
alter table public.trip_resources add constraint trip_resources_kind_check
  check (kind in ('city', 'area', 'list', 'day', 'flight', 'guide', 'trip', 'country', 'route'));
