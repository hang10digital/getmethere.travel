-- Trip caps per plan, v2 (Mark, 2026-12-14): Free 10, Traveller 100, Explorer 250, Planner 1,000.
-- Keep in step with tripLimit in src/lib/plans.ts. Admins and SQL runs without a signed-in user are exempt.
-- People already over a new cap keep every trip; they just can't create another until they're under it.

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
  cap := case user_plan
    when 'free' then 10
    when 'traveller' then 100
    when 'explorer' then 250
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

notify pgrst, 'reload schema';

-- Who is already over their new cap (admins left out). Read-only: it changes nothing.
select p.id, p.name, p.plan, count(t.id) as trips_owned,
  case p.plan when 'free' then 10 when 'traveller' then 100 when 'explorer' then 250 when 'planner' then 1000 end as new_cap
from profiles p
join trips t on t.owner_id = p.id
where not exists (select 1 from admins a where a.user_id = p.id)
group by p.id, p.name, p.plan
having count(t.id) > case p.plan when 'free' then 10 when 'traveller' then 100 when 'explorer' then 250 when 'planner' then 1000 end
order by trips_owned desc;
