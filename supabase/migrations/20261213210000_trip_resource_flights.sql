-- Flight fares saved to a trip (2026-12-13).
--
-- trip_resources can also keep a flight fare found on Discover → Flights (kind 'flight'). Fares are
-- live and change, so the row keeps a snapshot of what was seen (route, dates, airline, stops, price,
-- when it was seen) in `details`, and the card offers "Check price" for today's fare.
--
-- Needs trip-resources.sql first. Safe to run more than once.

alter table public.trip_resources add column if not exists details jsonb
  check (details is null or (jsonb_typeof(details) = 'object' and pg_column_size(details) <= 4000));

alter table public.trip_resources drop constraint if exists trip_resources_kind_check;
alter table public.trip_resources add constraint trip_resources_kind_check
  check (kind in ('city', 'area', 'list', 'day', 'flight'));
