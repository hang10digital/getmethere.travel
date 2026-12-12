-- Trip caps: 50 owned trips on the free plan, 250 on every paid plan (stops bots filling the site).
-- Run once in the Supabase SQL editor. Replaces the old "free = 2 trips" trigger function.
-- Admins are exempt, and so are statements with no signed-in user (SQL editor, sample-data scripts).
create or replace function public.enforce_trip_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  user_plan plan_id;
  owned integer;
  cap integer;
begin
  if auth.uid() is null or exists (select 1 from admins a where a.user_id = new.owner_id) then
    return new;
  end if;
  select plan into user_plan from profiles where id = new.owner_id;
  cap := case when user_plan = 'free' then 50 else 250 end;
  select count(*) into owned from trips where owner_id = new.owner_id;
  if owned >= cap then
    raise exception 'PLAN_LIMIT: % plan allows % trips', user_plan, cap;
  end if;
  return new;
end;
$$;
-- The trigger trips_enforce_limit already exists (setup.sql) and keeps calling this function.
