-- Deal alerts and points alerts on separate plans (Mark, 2026-12-15).
--
--   cash (fare deal) alerts   every plan: Free 1 (a taster that can still lead to a booking), Traveller 3,
--                             Explorer, Jetsetter, Professional ('planner') 25
--   points seat alerts        Jetsetter, Professional
--   admins                    both
--
-- Replaces the check in fare-alerts.sql. Keep in step with DEAL_ALERT_PLANS / POINTS_ALERT_PLANS in
-- src/lib/plans.ts (DEAL_ALERT_LIMIT) and api/alerts-check.ts. Changing an alert's kind counts as making a new one.
-- Safe to run more than once.

create or replace function public.enforce_fare_alerts() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  p text;
begin
  if auth.uid() is null then return new; end if; -- server jobs
  if exists (select 1 from admins a where a.user_id = auth.uid()) then return new; end if;
  if tg_op = 'UPDATE' and new.kind = old.kind then return new; end if; -- pause, edit: always allowed
  select plan::text into p from profiles where id = new.user_id;
  if new.kind = 'points' and coalesce(p, '') not in ('jetsetter', 'planner') then
    raise exception 'ALERTS: Points seat alerts come with the Jetsetter plan.';
  end if;
  if new.kind = 'cash' and coalesce(p, 'free') in ('free', 'traveller')
     and (select count(*) from fare_alerts where user_id = new.user_id and kind = 'cash' and id <> new.id)
         >= case when coalesce(p, 'free') = 'traveller' then 3 else 1 end then
    raise exception 'ALERTS: Your plan includes % fare alert%. Explorer watches up to 25.',
      case when p = 'traveller' then 3 else 1 end, case when p = 'traveller' then 's' else '' end;
  end if;
  if tg_op = 'INSERT' and (select count(*) from fare_alerts where user_id = new.user_id) >= 25 then
    raise exception 'ALERTS: You can keep up to 25 alerts. Delete one to add another.';
  end if;
  return new;
end;
$$;

drop trigger if exists fare_alerts_enforce on public.fare_alerts;
create trigger fare_alerts_enforce before insert or update of kind on public.fare_alerts
  for each row execute function public.enforce_fare_alerts();

notify pgrst, 'reload schema';
