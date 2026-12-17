-- Lists can be about anything: whole cities, countries and places mixed, not just one city's places.
--
-- * lists.city_key is optional now: "My favourite cities" belongs to no single city.
-- * list_items keep their place_key column; whole cities and countries use "city:<city key>" and
--   "country:<code>" there (place items stay "<city key>/<slug>"), so nothing else changes.
--
-- Run in the Supabase SQL Editor. Safe to run more than once.

alter table public.lists alter column city_key drop not null;
