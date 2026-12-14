-- Archive a trip (Trip settings -> Archive trip). Owner only, because only the owner can update the trip.
-- Archived trips drop out of My travel's shelves and Home (shown under "Archived"), stay open by link,
-- and still count towards enforce_trip_limit (it counts every trip you own) and profile numbers/badges.
-- Safe to run twice.

alter table public.trips add column if not exists archived_at timestamptz;

notify pgrst, 'reload schema';
