-- AI guard: limits and a usage log for every AI call (trip planner, draft changes, trip assistant, file reads).
--
-- Before the server calls Claude it calls ai_begin(), which:
--   - turns away signed-out, anonymous, unconfirmed and suspended accounts;
--   - limits each traveller: at most 2 AI requests running at once, N a minute and N a day, and N new trip
--     drafts a day (numbers from Admin → AI, site_content setting 'ai' → limits);
--   - pauses AI for everyone once the day's Claude cost passes the daily budget (Admin → AI);
--   - takes a hold on the traveller's credits up front (about a typical request), so many requests at once
--     can't run past their balance;
--   - logs the request in ai_usage.
-- After the call, ai_finish() settles the hold against the real cost: gives back what wasn't used or takes
-- the rest (never below zero; with at most 2 running, the most anyone can go over is small). A request the
-- AI turned down because it wasn't about travel is free (up to 5 a day, then charged like any other), and so
-- are refusals and errors.
--
-- ai_begin returns a one-time ticket that only the server sees; ai_finish needs it, so a traveller can't settle
-- the server's request themselves. Admins see heavy users in Admin → Safety (admin_ai_usage).
--
-- Needs ai-credits.sql, ai-settings.sql and ai-rollover.sql first. Safe to run more than once.

begin;

create table if not exists public.ai_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,                       -- 'draft' | 'change' | 'assistant' | 'file' | 'ask'
  status text not null default 'running',   -- running | ok | off_topic | refused | error | blocked
  block_reason text,                        -- for 'blocked': minute | day | drafts | running | paused | credits | confirm | suspended
  ticket_hash text,
  hold int not null default 0,
  from_rollover int not null default 0,     -- where the hold came from, so it can go back to the same place
  from_monthly int not null default 0,
  from_extra int not null default 0,
  charged int not null default 0,           -- credits the traveller paid
  cost int not null default 0,              -- what Claude cost us, in credits (1/100 cent), charged or not
  unpaid int not null default 0,            -- cost past their balance that we absorbed
  model text,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  trip_id uuid,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists ai_usage_user_time on public.ai_usage (user_id, created_at desc);
create index if not exists ai_usage_time on public.ai_usage (created_at desc);
create index if not exists ai_usage_running on public.ai_usage (user_id) where status = 'running';

-- Nobody reads or writes it directly: only through the functions below.
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
revoke all on sequence public.ai_usage_id_seq from anon, authenticated;

-- Puts credits back in the buckets they came from (extra first, the ones people paid for).
create or replace function public.ai_usage_refund(p_user uuid, p_extra int, p_monthly int, p_rollover int)
returns void
language sql security definer set search_path = public as $$
  update ai_credits
     set extra = extra + greatest(p_extra, 0),
         monthly_left = monthly_left + greatest(p_monthly, 0),
         rollover_left = rollover_left + greatest(p_rollover, 0),
         updated_at = now()
   where user_id = p_user and (p_extra > 0 or p_monthly > 0 or p_rollover > 0);
$$;
revoke all on function public.ai_usage_refund(uuid, int, int, int) from public, anon, authenticated;

-- Settles one request: charge p_charge credits against its hold. Returns the credits left.
create or replace function public.ai_usage_settle(p_id bigint, p_status text, p_charge int, p_cost int, p_model text, p_in int, p_out int, p_note text default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  u ai_usage;
  charge int := greatest(coalesce(p_charge, 0), 0);
  back int; give_e int; give_m int; give_r int;
  more int; r int; m int; e int; take_r int; take_m int; take_e int;
  left_total int;
begin
  select * into u from ai_usage where id = p_id for update;
  if not found or u.status <> 'running' then return null; end if;
  if charge <= u.hold then
    back := u.hold - charge;
    give_e := least(back, u.from_extra);
    give_m := least(back - give_e, u.from_monthly);
    give_r := least(back - give_e - give_m, u.from_rollover);
    perform ai_usage_refund(u.user_id, give_e, give_m, give_r);
    more := 0;
  else
    more := charge - u.hold;
    select c.rollover_left, c.monthly_left, c.extra into r, m, e from ai_credits c where c.user_id = u.user_id for update;
    take_r := least(coalesce(r, 0), more);
    take_m := least(coalesce(m, 0), more - take_r);
    take_e := least(coalesce(e, 0), more - take_r - take_m);
    update ai_credits set rollover_left = r - take_r, monthly_left = m - take_m, extra = e - take_e, updated_at = now()
     where user_id = u.user_id;
    more := more - take_r - take_m - take_e;   -- what they didn't have: we absorb it
  end if;
  update ai_usage
     set status = p_status,
         charged = charge - more,
         unpaid = more,
         cost = greatest(coalesce(p_cost, 0), 0),
         model = left(p_model, 60),
         input_tokens = greatest(coalesce(p_in, 0), 0),
         output_tokens = greatest(coalesce(p_out, 0), 0),
         ticket_hash = null,
         finished_at = now()
   where id = p_id;
  if charge - more > 0 then
    insert into ai_credit_log (user_id, delta, reason, note) values (u.user_id, -(charge - more), 'draft', left(coalesce(p_note, u.kind), 200));
  end if;
  select c.rollover_left + c.monthly_left + c.extra into left_total from ai_credits c where c.user_id = u.user_id;
  return coalesce(left_total, 0);
end $$;
revoke all on function public.ai_usage_settle(bigint, text, int, int, text, int, int, text) from public, anon, authenticated;

/**
 * Before an AI call (as the signed-in traveller). p_kind: draft | change | assistant | file | ask.
 * p_hold: credits to set aside (0 for calls paid another way, e.g. file reads).
 * Returns {ok, id, ticket, available} or {ok:false, reason, retry_after (seconds)}.
 */
create or replace function public.ai_begin(p_kind text, p_hold int default 0, p_trip uuid default null)
returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  confirmed timestamptz;
  anon boolean;
  v_hold int := greatest(coalesce(p_hold, 0), 0);
  per_min int := public.ai_setting_int(array['limits', 'perMinute'], 6, 1, 1000);
  per_day int := public.ai_setting_int(array['limits', 'perDay'], 100, 1, 100000);
  drafts_day int := public.ai_setting_int(array['limits', 'draftsPerDay'], 20, 1, 10000);
  budget bigint := public.ai_setting_int(array['limits', 'dailyBudgetUsd'], 50, 0, 1000000)::bigint * 10000;
  day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  stale record; spent bigint;
  r int; m int; e int; take_r int; take_m int; take_e int;
  ticket text := replace(gen_random_uuid()::text, '-', '');
  new_id bigint;
  why text;
  wait int := 0;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'signin'); end if;
  if p_kind not in ('draft', 'change', 'assistant', 'file', 'ask') then raise exception 'Unknown AI use.'; end if;

  select u.email_confirmed_at, coalesce(u.is_anonymous, false) into confirmed, anon from auth.users u where u.id = me;
  if not found or anon then return jsonb_build_object('ok', false, 'reason', 'signin'); end if;

  -- Requests a server never finished (it timed out or crashed): give the hold back, after 10 minutes.
  for stale in select id from ai_usage where user_id = me and status = 'running' and created_at < now() - interval '10 minutes' loop
    perform ai_usage_settle(stale.id, 'error', 0, 0, null, 0, 0, null);
  end loop;

  if confirmed is null then why := 'confirm';
  elsif exists (select 1 from user_suspensions s where s.user_id = me) then why := 'suspended';
  elsif (select count(*) from ai_usage where user_id = me and status = 'running') >= 2 then why := 'running'; wait := 20;
  elsif (select count(*) from ai_usage where user_id = me and status <> 'blocked' and created_at > now() - interval '1 minute') >= per_min then why := 'minute'; wait := 60;
  elsif (select count(*) from ai_usage where user_id = me and status <> 'blocked' and created_at >= day_start) >= per_day then why := 'day';
  elsif p_kind = 'draft' and (select count(*) from ai_usage where user_id = me and kind = 'draft' and status not in ('blocked', 'error') and created_at >= day_start) >= drafts_day then why := 'drafts';
  end if;
  if why is null and budget > 0 then
    select coalesce(sum(case when status = 'running' then hold else cost end), 0) into spent from ai_usage where created_at >= day_start and status <> 'blocked';
    if spent >= budget then why := 'paused'; end if;
  end if;

  if why is null then
    perform ai_credits_get();   -- creates the row and applies the new month
    select c.rollover_left, c.monthly_left, c.extra into r, m, e from ai_credits c where c.user_id = me for update;
    if v_hold > 0 and coalesce(r + m + e, 0) < v_hold then why := 'credits'; end if;
  end if;

  if why is not null then
    if why = 'day' or why = 'drafts' or why = 'paused' then
      wait := greatest(1, extract(epoch from (day_start + interval '1 day' - now()))::int);
    end if;
    -- Logged for admins, at most once a minute per traveller so a script can't fill the table.
    if why not in ('signin') and not exists (select 1 from ai_usage where user_id = me and status = 'blocked' and created_at > now() - interval '1 minute') then
      insert into ai_usage (user_id, kind, status, block_reason, trip_id, finished_at) values (me, p_kind, 'blocked', why, p_trip, now());
    end if;
    return jsonb_build_object('ok', false, 'reason', why, 'retry_after', wait, 'available', coalesce(r + m + e, 0));
  end if;

  take_r := least(r, v_hold);
  take_m := least(m, v_hold - take_r);
  take_e := least(e, v_hold - take_r - take_m);
  update ai_credits set rollover_left = r - take_r, monthly_left = m - take_m, extra = e - take_e, updated_at = now() where user_id = me;
  insert into ai_usage (user_id, kind, ticket_hash, hold, from_rollover, from_monthly, from_extra, trip_id)
  values (me, p_kind, md5(ticket), v_hold, take_r, take_m, take_e, p_trip)
  returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id, 'ticket', ticket, 'available', r + m + e);
end $$;

/**
 * After the AI call: p_status ok | off_topic | refused | error; p_cost = what Claude cost (credits);
 * p_charge = what to charge (usually p_cost; 0 when paid another way). off_topic is free for the first 5
 * a day (Admin → AI limits.freeOffTopic), refused and error are always free. Returns the credits left.
 */
create or replace function public.ai_finish(p_id bigint, p_ticket text, p_status text, p_cost int, p_charge int, p_model text default null, p_in int default 0, p_out int default 0, p_note text default null)
returns int
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  free_off int := public.ai_setting_int(array['limits', 'freeOffTopic'], 5, 0, 1000);
  charge int := greatest(coalesce(p_charge, 0), 0);
  day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if p_status not in ('ok', 'off_topic', 'refused', 'error') then raise exception 'Unknown status.'; end if;
  if not exists (select 1 from ai_usage where id = p_id and user_id = me and status = 'running' and ticket_hash = md5(coalesce(p_ticket, ''))) then
    return null;
  end if;
  if p_status in ('refused', 'error') then charge := 0;
  elsif p_status = 'off_topic'
    and (select count(*) from ai_usage where user_id = me and status = 'off_topic' and created_at >= day_start) < free_off then charge := 0;
  end if;
  return ai_usage_settle(p_id, p_status, charge, p_cost, p_model, p_in, p_out, p_note);
end $$;

revoke all on function public.ai_begin(text, int, uuid), public.ai_finish(bigint, text, text, int, int, text, int, int, text) from public, anon;
grant execute on function public.ai_begin(text, int, uuid), public.ai_finish(bigint, text, text, int, int, text, int, int, text) to authenticated;

-- Admin → Safety: today's AI use, and the heaviest users of the last p_days days.
create or replace function public.admin_ai_usage(p_days int default 7)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 7), 1), 90));
  day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  return jsonb_build_object(
    'budget', public.ai_setting_int(array['limits', 'dailyBudgetUsd'], 50, 0, 1000000)::bigint * 10000,
    'today', (select jsonb_build_object(
        'requests', count(*) filter (where status <> 'blocked'),
        'cost', coalesce(sum(cost), 0),
        'charged', coalesce(sum(charged), 0),
        'blocked', count(*) filter (where status = 'blocked'),
        'off_topic', count(*) filter (where status = 'off_topic'),
        'people', count(distinct user_id) filter (where status <> 'blocked'))
      from ai_usage where created_at >= day_start),
    'users', coalesce((select jsonb_agg(x order by x.cost desc, x.requests desc) from (
        select a.user_id,
               p.name,
               au.email,
               p.plan::text as plan,
               exists (select 1 from user_suspensions s where s.user_id = a.user_id) as suspended,
               count(*) filter (where a.status <> 'blocked') as requests,
               count(*) filter (where a.status <> 'blocked' and a.created_at >= day_start) as today,
               coalesce(sum(a.cost), 0) as cost,
               coalesce(sum(a.charged), 0) as charged,
               coalesce(sum(a.unpaid), 0) as unpaid,
               count(*) filter (where a.status = 'off_topic') as off_topic,
               count(*) filter (where a.status = 'refused') as refused,
               count(*) filter (where a.status = 'blocked') as blocked,
               max(a.created_at) as last_at
          from ai_usage a
          left join profiles p on p.id = a.user_id
          left join auth.users au on au.id = a.user_id
         where a.created_at >= since
         group by a.user_id, p.name, au.email, p.plan
         order by coalesce(sum(a.cost), 0) desc
         limit 50) x), '[]'::jsonb)
  );
end $$;
revoke all on function public.admin_ai_usage(int) from public, anon;
grant execute on function public.admin_ai_usage(int) to authenticated;

commit;

notify pgrst, 'reload schema';
