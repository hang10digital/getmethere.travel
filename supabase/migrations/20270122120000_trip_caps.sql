-- Smaller trip caps (Mark, 2026-12-17): Free 3, Traveller 25, Explorer 50, Jetsetter 150, Professional ('planner') 1,000.
-- Every trip someone owns counts, past and archived ones too. People over the cap keep their trips, they just can't add more.
-- Keep in step with tripLimit in src/lib/plans.ts. Safe to run more than once.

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
    when 'traveller' then 25
    when 'explorer' then 50
    when 'jetsetter' then 150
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
