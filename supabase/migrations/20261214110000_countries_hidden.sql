-- Countries found on someone's past trips that they marked as wrong (a layover, a bad guess).
-- They stay off the profile map, travel numbers and badges. Safe to run more than once.
alter table public.profiles add column if not exists countries_hidden text[] not null default '{}';

-- Country codes are two letters; keep the list short and tidy.
alter table public.profiles drop constraint if exists profiles_countries_hidden_check;
alter table public.profiles add constraint profiles_countries_hidden_check
  check (cardinality(countries_hidden) <= 300 and public.longest_text(countries_hidden) <= 2);

notify pgrst, 'reload schema';
