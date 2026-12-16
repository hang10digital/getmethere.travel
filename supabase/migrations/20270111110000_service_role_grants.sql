-- Give the server's own key (service_role) back its normal access to the app's tables (2026-12-16).
--
-- The Explore index job failed with "permission denied for table trips" (42501) when reading with the
-- service key: service_role had lost its table rights. Supabase grants service_role full access to every
-- table in public by default, and server jobs (index, alerts, price watch, email) rely on it. This restores
-- that default for current and future tables. It changes nothing for visitors: anon and authenticated
-- rights and RLS rules stay as they are. Safe to run more than once.

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

notify pgrst, 'reload schema';
