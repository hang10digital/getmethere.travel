-- AI credits: what the AI trip planner (api/plan-trip.ts) spends.
-- 1 credit = 1/100 of a US cent of what Claude costs us. A trip draft uses about 2,000.
--
-- Each traveller has two buckets:
--   monthly: the plan's allowance, refilled at the start of every month (unused credits don't carry over)
--   extra:   the one-time trial (2,500 credits) plus credit packs people buy; never expire
-- Spending takes from monthly first, then extra.
--
-- Monthly allowance per plan (keep in step with AI_MONTHLY in src/lib/ai-trip.ts):
--   free 0, traveller 1500, explorer 4000, planner 10000
--
-- Safe to run more than once.

create table if not exists public.ai_credits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  month text not null,            -- 'YYYY-MM' the monthly bucket belongs to
  monthly_left int not null default 0 check (monthly_left >= 0),
  month_allowance int not null default 0,  -- the allowance already given this month
  extra int not null default 0 check (extra >= 0),
  updated_at timestamptz not null default now()
);

-- Every change, for support and the admin dashboard.
create table if not exists public.ai_credit_log (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  delta int not null,             -- negative = spent
  reason text not null,           -- 'trial' | 'draft' | 'topup' | 'admin'
  note text,
  created_at timestamptz not null default now()
);
create index if not exists ai_credit_log_user on public.ai_credit_log (user_id, created_at desc);

-- Nobody reads or writes these tables directly: only through the functions below.
alter table public.ai_credits enable row level security;
alter table public.ai_credit_log enable row level security;
revoke all on public.ai_credits, public.ai_credit_log from anon, authenticated;

create or replace function public.ai_monthly_allowance(p public.plan_id) returns int
language sql immutable as $$
  select case p::text when 'traveller' then 1500 when 'explorer' then 4000 when 'planner' then 10000 else 0 end
$$;

-- The signed-in traveller's credits, refilling the monthly bucket when a new month starts.
create or replace function public.ai_credits_get()
returns table (monthly_left int, extra int, monthly_allowance int)
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  this_month text := to_char(now() at time zone 'utc', 'YYYY-MM');
  allowance int;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select ai_monthly_allowance(p.plan) into allowance from profiles p where p.id = me;
  allowance := coalesce(allowance, 0);

  insert into ai_credits (user_id, month, monthly_left, month_allowance, extra) values (me, this_month, allowance, allowance, 2500)
  on conflict (user_id) do nothing;
  if found then
    insert into ai_credit_log (user_id, delta, reason, note) values (me, 2500, 'trial', 'Welcome credits');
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

-- Takes credits after a draft. Monthly first, then extra; never below zero (a draft that costs a little
-- more than what's left is still finished). Returns what's left in total.
create or replace function public.ai_credits_spend(amount int, note text default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  m int; e int; from_monthly int; from_extra int;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if amount is null or amount <= 0 then
    select coalesce(c.monthly_left + c.extra, 0) into m from ai_credits c where c.user_id = me;
    return coalesce(m, 0);
  end if;
  perform ai_credits_get();
  select c.monthly_left, c.extra into m, e from ai_credits c where c.user_id = me for update;
  from_monthly := least(m, amount);
  from_extra := least(e, amount - from_monthly);
  update ai_credits set monthly_left = m - from_monthly, extra = e - from_extra, updated_at = now() where user_id = me;
  insert into ai_credit_log (user_id, delta, reason, note) values (me, -amount, 'draft', left(note, 200));
  return (m - from_monthly) + (e - from_extra);
end $$;

-- Admins can give credits (support, comps). Top-ups bought by card will use the same path from the
-- payment webhook once payments are connected.
create or replace function public.admin_grant_ai_credits(target uuid, amount int, note text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  insert into ai_credits (user_id, month, monthly_left, extra)
  values (target, to_char(now() at time zone 'utc', 'YYYY-MM'), 0, greatest(amount, 0))
  on conflict (user_id) do update set extra = greatest(ai_credits.extra + amount, 0), updated_at = now();
  insert into ai_credit_log (user_id, delta, reason, note) values (target, amount, 'admin', left(note, 200));
end $$;

revoke all on function public.ai_credits_get(), public.ai_credits_spend(int, text), public.admin_grant_ai_credits(uuid, int, text) from public, anon;
grant execute on function public.ai_credits_get(), public.ai_credits_spend(int, text), public.admin_grant_ai_credits(uuid, int, text) to authenticated;
