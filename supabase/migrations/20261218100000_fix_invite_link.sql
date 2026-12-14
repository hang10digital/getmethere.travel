-- Fix: "record "new" has no field "invited_by"" when copying your invite link on People (Mark, 2026-12-14).
--
-- The slow-down limit trigger (slow-down-limits.sql) picked the inviter with one CASE expression that named
-- both new.inviter_id (friend_invites) and new.invited_by (trip_members). Postgres checks every field in a
-- CASE against the row, so on friend_invites (which has no invited_by) it failed before running. Every new
-- invite link and email invite was refused. Same limits as before; each table now reads only its own field.
-- Safe to run more than once.

create or replace function public.enforce_slow_down() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  what text := tg_argv[0];
  who uuid;
  free boolean;
  n integer;
begin
  if what = 'plans' then
    select t.owner_id into who from trips t where t.id = new.trip_id;
  elsif what = 'invites' then
    if tg_table_name = 'friend_invites' then
      who := (to_jsonb(new) ->> 'inviter_id')::uuid;
    else
      who := (to_jsonb(new) ->> 'invited_by')::uuid;
    end if;
  else
    who := new.user_id;
  end if;
  free := slow_down_tier(who);
  if free is null then
    return new;
  end if;

  if what = 'saves' then
    n := slow_down_today(who, 'saves');
    if n >= (case when free then 300 else 1000 end) then
      raise exception 'Slow down: you''ve saved a lot today. Try again tomorrow.' using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
    if (select count(*) from hearts where user_id = who) + (select count(*) from trip_likes where user_id = who) >= (case when free then 5000 else 25000 end) then
      raise exception '%', (case when free
        then 'You''ve saved 5,000 things, the most on the Free plan. Remove a few, or upgrade to save more.'
        else 'You''ve saved 25,000 things, the most an account can hold. Remove a few to save more.' end)
        using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  elsif what = 'plans' then
    select count(*) into n from itinerary_items where trip_id = new.trip_id;
    if n >= (case when free then 300 else 1000 end) then
      raise exception 'This trip has % plans and ideas, the most a trip can hold%.', n,
        (case when free then ' on the Free plan' else '' end) using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  elsif what = 'votes' then
    n := slow_down_today(who, 'votes');
    if n >= (case when free then 200 else 600 end) then
      raise exception 'Slow down: you''ve voted and commented a lot today. Try again tomorrow.' using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  elsif what = 'invites' then
    n := slow_down_today(who, 'invites');
    if n >= (case when free then 50 else 150 end) then
      raise exception 'Slow down: you''ve sent a lot of invites today. Try again tomorrow.' using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  end if;
  return new;
end;
$$;

notify pgrst, 'reload schema';
