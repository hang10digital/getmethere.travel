-- AI credits: one month of rollover, and the order credits are used in.
--
-- Each traveller now has three buckets:
--   rollover:  last month's unused plan credits. They last one more month, then expire.
--   monthly:   this month's plan credits, given on the 1st (UTC).
--   extra:     the welcome trial, packs people buy and admin grants. These never expire.
-- Spending always takes rollover first (it expires soonest), then this month's credits, and only then
-- the extra credits people paid for.
--
-- ai_credits_get() still returns monthly_left (now rollover + this month, i.e. all plan credits left)
-- and extra, plus rollover_left so the app can say how much expires at the end of the month.
-- Needs ai-credits.sql, ai-settings.sql and ai-report.sql first. Safe to run more than once.

alter table public.ai_credits add column if not exists rollover_left int not null default 0;
do $$ begin
  alter table public.ai_credits add constraint ai_credits_rollover_ok check (rollover_left >= 0);
exception when duplicate_object then null; end $$;

drop function if exists public.ai_credits_get();
create function public.ai_credits_get()
returns table (monthly_left int, extra int, monthly_allowance int, rollover_left int)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  this_month text := to_char(now() at time zone 'utc', 'YYYY-MM');
  last_month text := to_char((now() at time zone 'utc') - interval '1 month', 'YYYY-MM');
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

  -- New month: what's left of last month's plan credits rolls over (the older rollover expires), and the
  -- plan's credits are given again. If they didn't open the planner at all last month, last month's
  -- credits were never touched, so a full month (at the smaller of the old and new plan) rolls over.
  -- Same month after an upgrade: top up to the new plan's allowance.
  update ai_credits c
     set rollover_left = case when c.month = this_month then c.rollover_left
                              when c.month = last_month then c.monthly_left
                              else least(c.month_allowance, allowance) end,
         monthly_left = case when c.month <> this_month then allowance
                             else c.monthly_left + (allowance - c.month_allowance) end,
         month_allowance = allowance,
         month = this_month,
         updated_at = now()
   where c.user_id = me and (c.month <> this_month or allowance > c.month_allowance);

  return query select c.rollover_left + c.monthly_left, c.extra, allowance, c.rollover_left from ai_credits c where c.user_id = me;
end $$;

-- Takes credits after a draft or question: rollover, then this month's, then extra. Never below zero (a
-- draft that costs a little more than what's left is still finished). Returns what's left in total.
create or replace function public.ai_credits_spend(amount int, note text default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  r int; m int; e int; from_r int; from_m int; from_e int;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if amount is null or amount <= 0 then
    select coalesce(c.rollover_left + c.monthly_left + c.extra, 0) into m from ai_credits c where c.user_id = me;
    return coalesce(m, 0);
  end if;
  perform ai_credits_get();
  select c.rollover_left, c.monthly_left, c.extra into r, m, e from ai_credits c where c.user_id = me for update;
  from_r := least(r, amount);
  from_m := least(m, amount - from_r);
  from_e := least(e, amount - from_r - from_m);
  update ai_credits set rollover_left = r - from_r, monthly_left = m - from_m, extra = e - from_e, updated_at = now()
   where user_id = me;
  insert into ai_credit_log (user_id, delta, reason, note) values (me, -amount, 'draft', left(note, 200));
  return (r - from_r) + (m - from_m) + (e - from_e);
end $$;

revoke all on function public.ai_credits_get(), public.ai_credits_spend(int, text) from public, anon;
grant execute on function public.ai_credits_get(), public.ai_credits_spend(int, text) to authenticated;

-- Admin reports count rollover credits too (same as ai-report.sql otherwise).
create or replace function public.admin_ai_report(p_start timestamptz, p_end timestamptz)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  out jsonb;
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  with l as (
    select * from ai_credit_log where created_at >= p_start and created_at < p_end
  ),
  spent as (
    select l.user_id, -l.delta as credits,
           case when l.note like 'Trip assistant:%' then 'question' else 'draft' end as kind,
           l.created_at
    from l where l.delta < 0
  )
  select jsonb_build_object(
    'credits_spent', coalesce((select sum(credits) from spent), 0),
    'drafts', (select count(*) from spent where kind = 'draft'),
    'questions', (select count(*) from spent where kind = 'question'),
    'draft_credits', coalesce((select sum(credits) from spent where kind = 'draft'), 0),
    'question_credits', coalesce((select sum(credits) from spent where kind = 'question'), 0),
    'active_users', (select count(distinct user_id) from spent),
    'trial_given', coalesce((select sum(delta) from l where reason = 'trial'), 0),
    'admin_given', coalesce((select sum(delta) from l where reason = 'admin'), 0),
    'purchased', coalesce((select sum(delta) from l where reason = 'topup'), 0),
    'balance_outstanding', coalesce((select sum(rollover_left + monthly_left + extra) from ai_credits), 0),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'credits', c) order by d)
      from (select (created_at at time zone 'utc')::date as d, sum(credits) as c from spent group by 1) x
    ), '[]'::jsonb),
    'top_users', coalesce((
      select jsonb_agg(t order by t.credits desc)
      from (
        select s.user_id, coalesce(nullif(p.name, ''), u.email) as name, p.plan,
               sum(s.credits) as credits,
               count(*) filter (where s.kind = 'draft') as drafts,
               count(*) filter (where s.kind = 'question') as questions
        from spent s
        left join profiles p on p.id = s.user_id
        left join auth.users u on u.id = s.user_id
        group by s.user_id, p.name, u.email, p.plan
        order by sum(s.credits) desc
        limit 20
      ) t
    ), '[]'::jsonb)
  ) into out;
  return out;
end $$;

create or replace function public.admin_ai_user(target uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  return jsonb_build_object(
    'balance', (select jsonb_build_object('monthly_left', c.rollover_left + c.monthly_left, 'rollover_left', c.rollover_left, 'extra', c.extra, 'month_allowance', c.month_allowance, 'month', c.month)
                from ai_credits c where c.user_id = target),
    'spent_30d', coalesce((select -sum(delta) from ai_credit_log where user_id = target and delta < 0 and created_at > now() - interval '30 days'), 0),
    'spent_all', coalesce((select -sum(delta) from ai_credit_log where user_id = target and delta < 0), 0),
    'log', coalesce((
      select jsonb_agg(jsonb_build_object('delta', l.delta, 'reason', l.reason, 'note', l.note, 'at', l.created_at) order by l.created_at desc)
      from (select * from ai_credit_log where user_id = target order by created_at desc limit 50) l
    ), '[]'::jsonb)
  );
end $$;

revoke all on function public.admin_ai_report(timestamptz, timestamptz), public.admin_ai_user(uuid) from public, anon;
grant execute on function public.admin_ai_report(timestamptz, timestamptz), public.admin_ai_user(uuid) to authenticated;

notify pgrst, 'reload schema';
