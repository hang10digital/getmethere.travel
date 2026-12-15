-- Getmethere.travel: named guests on trip budgets, picked per plan (Mark, 2026-12-15). Paste into the
-- Supabase SQL Editor and click Run. Run after guest-hosts.sql and budget-splits.sql. Safe to run more than once.
--
-- trip_budgets.guest_ids, guest_names and guest_picked sit beside guest_hosts, one entry per guest: a stable
-- id (so a plan can name its guests), an optional name ("Jo"; empty shows as "Mark's guest") and whether they
-- only join plans they're picked for (a friend met for one dinner) instead of all their person's plans.
-- item_costs.guests lists the guest ids on that plan. Null means each guest comes along whenever the
-- person they're with does (unless they're an "only picked plans" guest). Like the rest of the budget, these are private to the trip's planners.
-- Guests with someone other than the owner stay a paid group tool (guest_hosts, unchanged).

begin;

alter table public.trip_budgets add column if not exists guest_ids text[];
alter table public.trip_budgets add column if not exists guest_names text[];
alter table public.trip_budgets add column if not exists guest_picked boolean[];
alter table public.item_costs add column if not exists guests text[];

-- Older budgets: give their guests the ids the app already uses for them (g1, g2, ...).
update public.trip_budgets
   set guest_ids = array(select 'g' || i from generate_series(1, cardinality(guest_hosts)) as i)
 where guest_hosts is not null and cardinality(guest_hosts) > 0 and guest_ids is null;

-- Keep names short (40 characters, like the app's box) and at most 50 guests.
create or replace function public.all_short(texts text[], max_len int) returns boolean
  language sql immutable as $$
  select coalesce(bool_and(length(t) <= max_len), true) from unnest(texts) as t;
$$;
alter table public.trip_budgets drop constraint if exists trip_budgets_guest_names_len;
alter table public.trip_budgets add constraint trip_budgets_guest_names_len
  check (guest_names is null or (cardinality(guest_names) <= 50 and public.all_short(guest_names, 40)));

commit;
