-- Lets the fare alert matcher (api/alerts-check.ts, service role key) read and write what it needs.
--
-- This project doesn't hand new tables to the API roles automatically, so a table only the signed-in
-- traveller was granted (fare_alerts, notifications) or nobody was granted (fare_alert_matches) is closed
-- to the service role too. The matcher then couldn't read the alert and "Check now" / "Send test" said
-- "That alert was deleted." Run after fare-alerts.sql and notifications.sql.
--
-- Safe to run more than once.

grant select, insert, update, delete on public.fare_alerts to service_role;
grant select, insert, update, delete on public.fare_alert_matches to service_role;
grant select, insert, update, delete on public.notifications to service_role;
grant select on public.profiles to service_role;
grant select on public.admins to service_role;
grant execute on function public.prune_notifications() to service_role;

notify pgrst, 'reload schema';
