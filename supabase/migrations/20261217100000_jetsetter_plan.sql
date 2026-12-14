-- Plans split into travellers and professionals (Mark, 2026-12-14).
--
-- Travellers (/pricing): Free, Traveller $19, Explorer $39 and a new top plan, Jetsetter $99/yr.
-- Professionals (/pro): the existing 'planner' plan, now called Professional on screen, $199/yr.
-- The 'planner' key is kept on purpose: every pro tool (client links, branding, the planner directory) checks
-- plan = 'planner', and everyone already on it (including the sample planners) stays on it with nothing to move.
--
-- Per plan, keep in step with src/lib/plans.ts:
--   trips:          Free 10, Traveller 50, Explorer 150, Jetsetter 500, Professional 1,000 (enforce_trip_limit)
--   file space:     50 MB, 250 MB, 1 GB, 2 GB, 5 GB per trip (trip_storage_cap_mb)
--   AI credits/mo:  0, 1,500, 4,000, 8,000, 15,000 (ai_monthly_allowance; Admin → AI can change them)
-- Paid-plan rules (invites, group budget) already test plan <> 'free', so Jetsetter gets them with no change.
--
-- Safe to run more than once. Plans are compared as text below so the new value can be used in the same run.

alter type public.plan_id add value if not exists 'jetsetter' before 'planner';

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
    when 'free' then 10
    when 'traveller' then 50
    when 'explorer' then 150
    when 'jetsetter' then 500
    when 'planner' then 1000
    else 10
  end;
  select count(*) into owned from trips where owner_id = new.owner_id;
  if owned >= cap then
    raise exception 'PLAN_LIMIT: % plan allows % trips', user_plan, cap;
  end if;
  return new;
end;
$$;

create or replace function public.trip_storage_cap_mb(trip uuid) returns integer
language sql stable security definer set search_path = public as $$
  select case p.plan::text when 'traveller' then 250 when 'explorer' then 1024 when 'jetsetter' then 2048 when 'planner' then 5120 else 50 end
  from trips t join profiles p on p.id = t.owner_id
  where t.id = trip;
$$;

create or replace function public.ai_monthly_allowance(p public.plan_id) returns int
language sql stable security definer set search_path = public as $$
  select case p::text
    when 'traveller' then public.ai_setting_int(array['monthly', 'traveller'], 1500, 0, 1000000)
    when 'explorer' then public.ai_setting_int(array['monthly', 'explorer'], 4000, 0, 1000000)
    when 'jetsetter' then public.ai_setting_int(array['monthly', 'jetsetter'], 8000, 0, 1000000)
    when 'planner' then public.ai_setting_int(array['monthly', 'planner'], 15000, 0, 1000000)
    else public.ai_setting_int(array['monthly', 'free'], 0, 0, 1000000)
  end
$$;

notify pgrst, 'reload schema';

-- Who is on the Professional plan now (read-only: it changes nothing).
select p.id, p.name, p.plan from profiles p where p.plan::text = 'planner' order by p.name;
