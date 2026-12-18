-- People per trip (Mark, 2026-12-17): Free 1 (just you) · Traveller 10 · Explorer 20 · Jetsetter 50 (was no limit) ·
-- Professional ('planner') no limit. Schools, clubs and bigger groups get in touch (line on /pricing).
-- Trips already over the cap keep everyone; only new people are stopped. Keep in step with PEOPLE_CAP in src/lib/plans.ts.
-- Run after trip-people-cap.sql. Safe to run more than once.

create or replace function public.trip_people_cap(trip uuid) returns integer
language sql security definer set search_path = public as $$
  with planners as (
    select owner_id as uid from trips where id = trip
    union
    select user_id from trip_members where trip_id = trip and role = 'planner'
  )
  select case
    when exists (select 1 from planners pl join admins a on a.user_id = pl.uid) then null
    when exists (select 1 from planners pl join profiles p on p.id = pl.uid where p.plan = 'planner') then null
    when exists (select 1 from planners pl join profiles p on p.id = pl.uid where p.plan = 'jetsetter') then 50
    when exists (select 1 from planners pl join profiles p on p.id = pl.uid where p.plan = 'explorer') then 20
    when exists (select 1 from planners pl join profiles p on p.id = pl.uid where p.plan = 'traveller') then 10
    else 1
  end;
$$;
revoke all on function public.trip_people_cap(uuid) from public;

-- Clearer "trip is full" message now that Jetsetter has a cap too (trigger itself unchanged).
create or replace function public.enforce_trip_people_cap() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cap int;
  n int;
  me text;
begin
  if auth.uid() is null then return new; end if;
  if exists (select 1 from admins a where a.user_id = auth.uid()) then return new; end if;
  if new.trip_id is null then return new; end if;
  cap := public.trip_people_cap(new.trip_id);
  if cap is null then return new; end if;

  if tg_table_name = 'trip_members' then
    -- Already on the trip (an RSVP or role change through an upsert): nobody new.
    if exists (select 1 from trip_members m where m.trip_id = new.trip_id and m.user_id = new.user_id) then
      return new;
    end if;
    -- Accepting an email invite: its place was saved when the invite was sent.
    select lower(u.email) into me from auth.users u where u.id = new.user_id;
    if new.user_id = auth.uid() and exists (
      select 1 from friend_invites fi
      where fi.trip_id = new.trip_id and fi.accepted_at is null and lower(fi.email) = me
        and fi.created_at > now() - interval '30 days'
    ) then
      return new;
    end if;
  end if;

  n := public.trip_people_count(new.trip_id);
  if n >= cap then
    if public.can_edit_trip(new.trip_id) then
      raise exception 'TRIP_FULL: This trip is full: % of % people. %',
        n, cap, case when cap < 20 then 'Explorer fits 20 people and Jetsetter 50.'
                     when cap < 50 then 'Jetsetter fits 50 people.'
                     else 'For a bigger group, get in touch through Help & support.' end;
    else
      raise exception 'TRIP_FULL: This trip is full (% people). Ask the organiser to make room or upgrade their plan.', cap;
    end if;
  end if;
  return new;
end;
$$;
