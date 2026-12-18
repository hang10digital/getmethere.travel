-- Plan reshuffle (Mark, 2026-12-17): Free previews the app and leads to booking links; paid plans watch your trips.
--
--   trips you own      Free 3 (was 10; past and archived trips count), Traveller 50, Explorer 150, Jetsetter 500,
--                      Professional ('planner') 1,000. People over the cap keep their trips, they just can't add more.
--   fare deal alerts   Free 1, Traveller 5 (was 3), Explorer 25, Jetsetter and Professional 100 (was 25);
--                      100 alerts of both kinds together (was 25)
--   notifications      new kinds 'trip_check' (Trip activity) and 'points_watch' (new "Points and miles" category)
--
-- Price watch, live flight-day updates and printing move to paid plans in the app and API (no SQL needed).
-- Keep in step with src/lib/plans.ts (tripLimit, DEAL_ALERT_LIMIT, MAX_ALERTS) and api/alerts-check.ts.
-- Safe to run more than once.

-- 1. Trip caps -------------------------------------------------------------------------------------------
create or replace function public.enforce_trip_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  user_plan text;
  owned integer;
  cap integer;
begin
  if auth.uid() is null or exists (select 1 from admins a where a.user_id = new.owner_id) then
    return new;
  end if;
  select plan::text into user_plan from profiles where id = new.owner_id;
  cap := case user_plan
    when 'free' then 3
    when 'traveller' then 50
    when 'explorer' then 150
    when 'jetsetter' then 500
    when 'planner' then 1000
    else 3
  end;
  -- Every trip they own counts, past and archived ones too.
  select count(*) into owned from trips where owner_id = new.owner_id;
  if owned >= cap then
    raise exception 'PLAN_LIMIT: % plan allows % trips', user_plan, cap;
  end if;
  return new;
end;
$$;

-- 2. Fare alerts -----------------------------------------------------------------------------------------
create or replace function public.enforce_fare_alerts() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  p text;
  cap integer;
begin
  if auth.uid() is null then return new; end if; -- server jobs
  if exists (select 1 from admins a where a.user_id = auth.uid()) then return new; end if;
  if tg_op = 'UPDATE' and new.kind = old.kind then return new; end if; -- pause, edit: always allowed
  select plan::text into p from profiles where id = new.user_id;
  if new.kind = 'points' and coalesce(p, '') not in ('jetsetter', 'planner') then
    raise exception 'ALERTS: Points seat alerts come with the Jetsetter plan.';
  end if;
  cap := case coalesce(p, 'free') when 'traveller' then 5 when 'explorer' then 25 when 'jetsetter' then 100 when 'planner' then 100 else 1 end;
  if new.kind = 'cash'
     and (select count(*) from fare_alerts where user_id = new.user_id and kind = 'cash' and id <> new.id) >= cap then
    raise exception 'ALERTS: Your plan includes % fare alert%. See plans for more.', cap, case when cap = 1 then '' else 's' end;
  end if;
  if tg_op = 'INSERT' and (select count(*) from fare_alerts where user_id = new.user_id) >= 100 then
    raise exception 'ALERTS: You can keep up to 100 alerts. Delete one to add another.';
  end if;
  return new;
end;
$$;

drop trigger if exists fare_alerts_enforce on public.fare_alerts;
create trigger fare_alerts_enforce before insert or update of kind on public.fare_alerts
  for each row execute function public.enforce_fare_alerts();

-- 3. Notification categories (keep in step with KIND_CATEGORY in src/lib/email-templates.ts) -------------
create or replace function public.notif_category(p_kind text) returns text
language sql immutable as $$
  select case
    when p_kind in ('trip_invite', 'comment_reply', 'todo', 'trip_check') then 'trips'
    when p_kind in ('friend_request', 'friend_accepted', 'flight_share', 'flight_follow') then 'friends'
    when p_kind = 'message' then 'messages'
    when p_kind = 'flight' then 'flight_day'
    when p_kind in ('fare_alert', 'points_alert') then 'fare_deals'
    when p_kind = 'points_watch' then 'points'
    when p_kind = 'price_drop' then 'price_drops'
    when p_kind = 'entry' then 'travel_docs'
    when p_kind = 'news' then 'news'
  end;
$$;

-- The daily Trip check job finds earlier alerts for a trip by data->>tripId.
create index if not exists notifications_trip_check_idx on public.notifications ((data->>'tripId')) where kind = 'trip_check';

notify pgrst, 'reload schema';
