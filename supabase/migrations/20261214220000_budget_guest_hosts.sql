-- Getmethere.travel: guests on a trip budget belong to someone. Paste into Supabase SQL Editor and click Run.
-- Run after budget.sql. Safe to run more than once.
--
-- Guests are travellers who aren't on Getmethere (a partner, kids). Each one is now listed with the
-- person on the trip they're with, whose share covers theirs when settling up: one user id per guest.
-- Null means the budget was saved before this, when extra travellers counted as the owner's guests.
-- Planners only, like the rest of trip_budgets (existing policies cover the new column).

alter table public.trip_budgets add column if not exists guest_hosts uuid[];

alter table public.trip_budgets drop constraint if exists trip_budgets_guest_hosts_size;
alter table public.trip_budgets add constraint trip_budgets_guest_hosts_size
  check (guest_hosts is null or coalesce(array_length(guest_hosts, 1), 0) <= 49);
