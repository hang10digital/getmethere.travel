-- How many people can be on one trip, by plan (Mark, 2026-12-15).
-- The cap belongs to the people planning the trip: the best plan among the owner and planner-role members counts.
--   Free 1 (just you; inviting is already paid-only, paid-invites.sql) · Traveller 10 · Explorer 20 ·
--   Jetsetter and Professional ('planner') no limit. Keep in step with PEOPLE_CAP in src/lib/plans.ts.
-- Joining is always free on any plan. Who counts: the owner, everyone on the trip except people who said
-- "Can't make it", and email invites still waiting (sent in the last 30 days). Budget guests don't count.
-- Trips already over the cap keep everyone; only new people are stopped. Admins and server runs are exempt.
-- Run after paid-invites.sql.

create or replace function public.trip_people_cap(trip uuid) returns integer
language sql security definer set search_path = public as $$
  with planners as (
    select owner_id as uid from trips where id = trip
    union
    select user_id from trip_members where trip_id = trip and role = 'planner'
  )
  select case
    when exists (select 1 from planners pl join admins a on a.user_id = pl.uid) then null
    when exists (select 1 from planners pl join profiles p on p.id = pl.uid where p.plan in ('jetsetter', 'planner')) then null
    when exists (select 1 from planners pl join profiles p on p.id = pl.uid where p.plan = 'explorer') then 20
    when exists (select 1 from planners pl join profiles p on p.id = pl.uid where p.plan = 'traveller') then 10
    else 1
  end;
$$;
revoke all on function public.trip_people_cap(uuid) from public;

-- Not stable on purpose: inside the trigger it must see rows added earlier in the same insert (add_trip_people).
create or replace function public.trip_people_count(trip uuid) returns integer
language sql security definer set search_path = public as $$
  select 1
    + (select count(*) from trip_members m where m.trip_id = trip and m.rsvp <> 'no')::int
    + (select count(*) from friend_invites fi
        where fi.trip_id = trip and fi.email is not null and fi.accepted_at is null
          and fi.created_at > now() - interval '30 days'
          and not exists (
            select 1 from trip_members m join auth.users u on u.id = m.user_id
            where m.trip_id = trip and lower(u.email) = lower(fi.email)
          ))::int;
$$;
revoke all on function public.trip_people_count(uuid) from public;

-- For the app: { count, cap } where cap is null when there's no limit. Only people on the trip can ask.
create or replace function public.trip_people(trip uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_trip_member(trip) and not exists (select 1 from admins a where a.user_id = auth.uid()) then
    return null;
  end if;
  return jsonb_build_object('count', public.trip_people_count(trip), 'cap', public.trip_people_cap(trip));
end;
$$;
revoke all on function public.trip_people(uuid) from public;
grant execute on function public.trip_people(uuid) to authenticated;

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
      raise exception 'TRIP_FULL: This trip is full: % of % people. % fits 20 people and Jetsetter has no limit.',
        n, cap, case when cap < 20 then 'Explorer' else 'Jetsetter' end;
    else
      raise exception 'TRIP_FULL: This trip is full (% people). Ask the organiser to make room or upgrade their plan.', cap;
    end if;
  end if;
  return new;
end;
$$;

-- Named so it runs after paid_invites (triggers fire in name order), so the paid-plan message wins on Free.
drop trigger if exists trip_people_cap on public.trip_members;
create trigger trip_people_cap before insert on public.trip_members
  for each row execute function public.enforce_trip_people_cap();

drop trigger if exists trip_people_cap on public.friend_invites;
create trigger trip_people_cap before insert on public.friend_invites
  for each row execute function public.enforce_trip_people_cap();

-- Signing up with waiting email invites: one full trip (or a trip whose planner went back to Free) must not
-- stop the sign-up or the other invites, so a trip that says no is skipped.
create or replace function public.claim_email_invites() returns integer
language plpgsql security definer set search_path = public as $$
declare
  addr text;
  i friend_invites%rowtype;
  n int := 0;
begin
  if auth.uid() is null then return 0; end if;
  select lower(u.email) into addr from auth.users u where u.id = auth.uid();
  for i in select * from friend_invites where lower(email) = addr and accepted_at is null loop
    if i.inviter_id <> auth.uid() then
      perform public.befriend(i.inviter_id, auth.uid());
      if i.trip_id is not null then
        begin
          insert into trip_members (trip_id, user_id, role, rsvp, invited_by)
            select i.trip_id, auth.uid(), i.role, 'invited', i.inviter_id
            where auth.uid() <> (select owner_id from trips where id = i.trip_id)
          on conflict do nothing;
        exception when raise_exception then
          null;
        end;
      end if;
    end if;
    update friend_invites set accepted_by = auth.uid(), accepted_at = now() where code = i.code;
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke all on function public.claim_email_invites() from public;
grant execute on function public.claim_email_invites() to authenticated;

notify pgrst, 'reload schema';
