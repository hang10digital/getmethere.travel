-- AI settings an admin changes in Admin → AI (site_content kind 'setting', key 'ai'): monthly credits per
-- plan and the welcome trial. Until an admin saves anything, the built-in numbers apply. Pack prices and the
-- model live in the same row and are read by the app and the server.
--
-- Needs ai-credits.sql first. Safe to run more than once.

create or replace function public.ai_setting_int(path text[], fallback int, lo int, hi int) returns int
language sql stable security definer set search_path = public as $$
  select least(greatest(coalesce(
    (select case when jsonb_typeof(c.data #> path) = 'number' then (c.data #>> path)::numeric::int end
       from site_content c where c.kind = 'setting' and c.key = 'ai'),
    fallback), lo), hi)
$$;

-- Monthly credits per plan: the admin's number, else the built-in one.
create or replace function public.ai_monthly_allowance(p public.plan_id) returns int
language sql stable security definer set search_path = public as $$
  select case p::text
    when 'traveller' then public.ai_setting_int(array['monthly', 'traveller'], 1500, 0, 1000000)
    when 'explorer' then public.ai_setting_int(array['monthly', 'explorer'], 4000, 0, 1000000)
    when 'planner' then public.ai_setting_int(array['monthly', 'planner'], 10000, 0, 1000000)
    else public.ai_setting_int(array['monthly', 'free'], 0, 0, 1000000)
  end
$$;

create or replace function public.ai_credits_get()
returns table (monthly_left int, extra int, monthly_allowance int)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  this_month text := to_char(now() at time zone 'utc', 'YYYY-MM');
  allowance int;
  trial int := public.ai_setting_int(array['trial'], 2500, 0, 1000000);
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select ai_monthly_allowance(p.plan) into allowance from profiles p where p.id = me;
  allowance := coalesce(allowance, 0);

  insert into ai_credits (user_id, month, monthly_left, month_allowance, extra) values (me, this_month, allowance, allowance, trial)
  on conflict (user_id) do nothing;
  if found then
    insert into ai_credit_log (user_id, delta, reason, note) values (me, trial, 'trial', 'Welcome credits');
  end if;

  -- New month: fresh allowance. Same month after an upgrade: top up to the new plan's allowance.
  update ai_credits c
     set monthly_left = case when c.month <> this_month then allowance
                             else c.monthly_left + (allowance - c.month_allowance) end,
         month_allowance = allowance,
         month = this_month,
         updated_at = now()
   where c.user_id = me and (c.month <> this_month or allowance > c.month_allowance);

  return query select c.monthly_left, c.extra, allowance from ai_credits c where c.user_id = me;
end $$;

revoke all on function public.ai_setting_int(text[], int, int, int) from public, anon;
grant execute on function public.ai_setting_int(text[], int, int, int) to authenticated;
revoke all on function public.ai_credits_get() from public, anon;
grant execute on function public.ai_credits_get() to authenticated;

notify pgrst, 'reload schema';
