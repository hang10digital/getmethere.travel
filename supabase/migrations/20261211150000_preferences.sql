-- Getmethere.travel: display preferences (12h/24h time, date order, miles/km, default currency).
-- Paste into the Supabase SQL Editor and click Run. Safe to run more than once.
--
-- Stored as a small JSON object on the person's own profile, e.g.
--   {"timeFormat":"24h","dateOrder":"dm","distance":"km","currency":"EUR"}
-- Anything missing falls back to the browser's locale. Profiles are already editable only by their owner,
-- and `grant update on public.profiles to authenticated` (grants.sql) already covers new columns.

alter table public.profiles add column if not exists preferences jsonb not null default '{}'::jsonb;

alter table public.profiles drop constraint if exists profiles_preferences_shape;
alter table public.profiles add constraint profiles_preferences_shape check (
  jsonb_typeof(preferences) = 'object' and pg_column_size(preferences) < 500
);

-- The app only reads this column for the signed-in person, but make sure the API roles can use it.
grant select, update on public.profiles to authenticated;
grant select on public.profiles to anon;
