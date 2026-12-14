-- Saving someone else's trip to one of yours (2026-12-14). The + on another traveller's trip card keeps
-- that trip with a trip you're planning (Saved for this trip, top of its Ideas), where it opens in a sheet
-- and its plans can be added to your days.
--
-- * trip_resources.kind also takes 'trip' (key: the saved trip's id).
--   Who can see or change saves is unchanged: only people on your trip. The saved trip itself is read
--   with its own rules, so if its owner makes it private it simply stops showing its plans.
--
-- Needs guide-saves.sql first. Safe to run more than once.

alter table public.trip_resources drop constraint if exists trip_resources_kind_check;
alter table public.trip_resources add constraint trip_resources_kind_check
  check (kind in ('city', 'area', 'list', 'day', 'flight', 'guide', 'trip'));
