-- Free credit guard (Mark, 2026-12-18): stops new and fake accounts from burning the welcome credits and
-- Free plan's monthly allowances.
--
-- 1. Confirmed email for flights and voice. usage_allow() (flight number lookups, live flight searches, live
--    flight updates, voice clips) now turns away unconfirmed, anonymous and suspended accounts, like
--    ai_begin() already does for AI. Answers {ok false, via 'confirm'} or {via 'suspended'}.
-- 2. Welcome credits wait for a real account. The 1,500 welcome credits (ai setting 'trial') are only given
--    once trial_ready(): confirmed email, not suspended, the app has seen the account's network
--    (account_ips, written by note_account() on sign-in), and the account isn't held as one of many new
--    accounts from one network (account-trust.sql). A held account gets them once an admin trusts it
--    (Admin → Safety), or once it is 7 days old and has done something real (a trip, a joined trip, a list
--    or 3+ saves). Until then they wait in ai_credits.trial_pending, and ai_begin answers 'trial_held'
--    when someone runs out because of it.
-- 3. A separate daily budget for free use (ai setting limits.freeDailyBudgetUsd, default $10, 0 = no cap).
--    Free use = AI by Free accounts that never paid (their welcome credits) plus their monthly flight
--    lookups, live searches and voice clips. Once the day's free use costs that much, free use pauses until
--    midnight UTC (ai_begin 'free_paused', usage_allow via 'paused'). Paying travellers are never affected,
--    and the site-wide budget stays as it was.
-- 4. Email tricks (Mark, 2026-12-18):
--    - email_key() also folds Yahoo's disposable addresses (name-anything@yahoo.com → name@yahoo.com) and
--      Fastmail's subdomain addresses (anything@name.fastmail.com → name@fastmail.com), so they can't make
--      extra accounts. Existing accounts that now share a key are grandfathered (still work, listed in
--      Admin → Safety "Shared inboxes"), exactly like email-aliases.sql.
--    - Spam forwarders (33mail, Spamgourmet and the like) join the throwaway list.
--    - Email relay services (Firefox Relay, DuckDuckGo, SimpleLogin, addy.io, Proton Pass, Apple Hide My
--      Email): still allowed, but their welcome credits wait like a held account's (a week + a trip or list).
--    - Busy small domains: more than 3 new accounts from one domain that isn't a big mail provider in a day
--      (a catch-all custom domain) are held, like more than 5 from one network.
--    - add_blocked_email_domains(): the monthly refresh (api/email-domains-refresh.ts, Vercel Cron) adds new
--      throwaway domains from the community list.
--
-- Needs ai-guard.sql, usage-allowance.sql, account-trust.sql, billing-history.sql, points-statements.sql,
-- email-aliases.sql and blocked-email-domains.sql first. Safe to run more than once.

begin;

-- What's waiting, and what counts as free use.
alter table public.ai_credits add column if not exists trial_pending int not null default 0;
do $$ begin
  alter table public.ai_credits add constraint ai_credits_trial_pending_ok check (trial_pending >= 0);
exception when duplicate_object then null; end $$;

alter table public.ai_usage add column if not exists free_tier boolean not null default false;
create index if not exists ai_usage_free_time on public.ai_usage (created_at desc) where free_tier;

-- usage_log.cost: what the use roughly cost us (credits units, 1/100 cent): half of what it would charge.
alter table public.usage_log add column if not exists cost int not null default 0;
alter table public.usage_log add column if not exists free_tier boolean not null default false;
create index if not exists usage_log_free_at on public.usage_log (at desc) where free_tier;

-- A Free account that has never paid (no real payment, no credits granted by an admin). Admins never count.
create or replace function public.is_free_tier(uid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.plan::text = 'free' from profiles p where p.id = uid), true)
     and not exists (select 1 from admins a where a.user_id = uid)
     and not exists (select 1 from payments y where y.user_id = uid and y.provider <> 'test' and y.status <> 'failed')
     and not exists (select 1 from ai_credit_log l where l.user_id = uid and l.reason = 'admin' and l.delta > 0)
$$;
revoke all on function public.is_free_tier(uuid) from public, anon, authenticated;

-- Email relay services: real privacy-minded people use them, but each gives endless fresh addresses, so
-- their welcome credits wait (trial_ready). Subdomains count (name.anonaddy.com).
create table if not exists public.relay_email_domains (
  domain text primary key check (domain = lower(domain) and char_length(domain) between 3 and 253),
  service text,
  added_at timestamptz not null default now()
);
alter table public.relay_email_domains enable row level security;
revoke all on public.relay_email_domains from public, anon, authenticated;
insert into public.relay_email_domains (domain, service) values
  ('mozmail.com', 'Firefox Relay'), ('relay.firefox.com', 'Firefox Relay'),
  ('duck.com', 'DuckDuckGo Email Protection'),
  ('simplelogin.com', 'SimpleLogin'), ('simplelogin.co', 'SimpleLogin'), ('simplelogin.fr', 'SimpleLogin'),
  ('aleeas.com', 'SimpleLogin'), ('slmail.me', 'SimpleLogin'), ('silomails.com', 'SimpleLogin'),
  ('anonaddy.com', 'addy.io'), ('anonaddy.me', 'addy.io'), ('addy.io', 'addy.io'),
  ('passmail.net', 'Proton Pass'), ('passmail.com', 'Proton Pass'), ('passinbox.com', 'Proton Pass'), ('passfwd.com', 'Proton Pass'),
  ('privaterelay.appleid.com', 'Apple Hide My Email')
on conflict (domain) do nothing;

/** Whether this email's domain (or a domain above it) is an email relay service. */
create or replace function public.email_is_relay(p_email text)
returns boolean
language sql stable security definer set search_path to '' as $$
  with parts as (select string_to_array(lower(trim(split_part(p_email, '@', 2))), '.') as p)
  select exists (
    select 1 from parts, generate_series(1, greatest(array_length(parts.p, 1) - 1, 0)) as i
    where array_to_string(parts.p[i:], '.') in (select r.domain from public.relay_email_domains r)
  )
$$;
revoke all on function public.email_is_relay(text) from public, anon, authenticated;

-- Whether this account gets its welcome credits now. Held accounts (busy network or busy domain) and relay
-- addresses wait until the account is a week old and has done something real, or an admin trusts it.
create or replace function public.trial_ready(uid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select u.email_confirmed_at is not null and not coalesce(u.is_anonymous, false) from auth.users u where u.id = uid), false)
     and not exists (select 1 from user_suspensions s where s.user_id = uid)
     and exists (select 1 from account_ips a where a.user_id = uid)
     and (
       exists (select 1 from account_trust t where t.user_id = uid and t.status = 'trusted' and t.set_by is not null)
       or (
         not exists (select 1 from account_trust t where t.user_id = uid and t.status = 'held')
         and not coalesce((select public.email_is_relay(u.email) from auth.users u where u.id = uid), false)
       )
       or (
         coalesce((select u.created_at <= now() - interval '7 days' from auth.users u where u.id = uid), false)
         and (exists (select 1 from trips t where t.owner_id = uid)
              or exists (select 1 from trip_members m where m.user_id = uid)
              or exists (select 1 from lists l where l.owner_id = uid)
              or (select count(*) from (select 1 from hearts h where h.user_id = uid limit 3) x) >= 3)
       )
     )
$$;
revoke all on function public.trial_ready(uuid) from public, anon, authenticated;

-- What free use has cost today (UTC), in credits units (1/100 cent): AI (running requests count their hold)
-- plus metered lookups/searches/voice.
create or replace function public.free_spent_today()
returns bigint
language sql stable security definer set search_path = public as $$
  with d as (select date_trunc('day', now() at time zone 'utc') at time zone 'utc' as start)
  select coalesce((select sum(case when a.status = 'running' then a.hold else a.cost end)
                     from ai_usage a, d where a.free_tier and a.created_at >= d.start and a.status <> 'blocked'), 0)
       + coalesce((select sum(u.cost) from usage_log u, d where u.free_tier and u.at >= d.start), 0)
$$;
revoke all on function public.free_spent_today() from public, anon, authenticated;

-- Same as ai-rollover.sql, except the welcome credits wait in trial_pending until trial_ready().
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
  ready boolean;
  pending int;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select ai_monthly_allowance(p.plan) into allowance from profiles p where p.id = me;
  allowance := coalesce(allowance, 0);
  ready := public.trial_ready(me);

  insert into ai_credits (user_id, month, monthly_left, month_allowance, extra, trial_pending)
  values (me, this_month, allowance, allowance, case when ready then trial else 0 end, case when ready then 0 else trial end)
  on conflict (user_id) do nothing;
  if found and ready and trial > 0 then
    insert into ai_credit_log (user_id, delta, reason, note) values (me, trial, 'trial', 'Welcome credits');
  end if;

  -- Welcome credits that were waiting: give them now the account is ready.
  if ready then
    select c.trial_pending into pending from ai_credits c where c.user_id = me and c.trial_pending > 0 for update;
    if pending > 0 then
      update ai_credits c set extra = c.extra + pending, trial_pending = 0, updated_at = now() where c.user_id = me;
      insert into ai_credit_log (user_id, delta, reason, note) values (me, pending, 'trial', 'Welcome credits');
    end if;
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
revoke all on function public.ai_credits_get() from public, anon;
grant execute on function public.ai_credits_get() to authenticated;

-- Same as ai-guard.sql, plus 'trial_held' and the free-use budget ('free_paused').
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
  free_budget bigint := public.ai_setting_int(array['limits', 'freeDailyBudgetUsd'], 10, 0, 1000000)::bigint * 10000;
  day_start timestamptz := date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  stale record; spent bigint;
  r int; m int; e int; p int; take_r int; take_m int; take_e int;
  ticket text := replace(gen_random_uuid()::text, '-', '');
  new_id bigint;
  why text;
  wait int := 0;
  free_tier boolean;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'signin'); end if;
  if p_kind not in ('draft', 'change', 'assistant', 'file', 'ask') then raise exception 'Unknown AI use.'; end if;

  select u.email_confirmed_at, coalesce(u.is_anonymous, false) into confirmed, anon from auth.users u where u.id = me;
  if not found or anon then return jsonb_build_object('ok', false, 'reason', 'signin'); end if;

  -- Requests a server never finished (it timed out or crashed): give the hold back, after 10 minutes.
  for stale in select id from ai_usage where user_id = me and status = 'running' and created_at < now() - interval '10 minutes' loop
    perform ai_usage_settle(stale.id, 'error', 0, 0, null, 0, 0, null);
  end loop;

  free_tier := public.is_free_tier(me);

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
  if why is null and free_tier and free_budget > 0 and public.free_spent_today() >= free_budget then why := 'free_paused'; end if;

  if why is null then
    perform ai_credits_get();   -- creates the row, applies the new month, gives waiting welcome credits
    select c.rollover_left, c.monthly_left, c.extra, c.trial_pending into r, m, e, p from ai_credits c where c.user_id = me for update;
    if v_hold > 0 and coalesce(r + m + e, 0) < v_hold then
      why := case when coalesce(p, 0) > 0 then 'trial_held' else 'credits' end;
    end if;
  end if;

  if why is not null then
    if why in ('day', 'drafts', 'paused', 'free_paused') then
      wait := greatest(1, extract(epoch from (day_start + interval '1 day' - now()))::int);
    end if;
    -- Logged for admins, at most once a minute per traveller so a script can't fill the table.
    if why not in ('signin') and not exists (select 1 from ai_usage where user_id = me and status = 'blocked' and created_at > now() - interval '1 minute') then
      insert into ai_usage (user_id, kind, status, block_reason, trip_id, finished_at, free_tier) values (me, p_kind, 'blocked', why, p_trip, now(), free_tier);
    end if;
    return jsonb_build_object('ok', false, 'reason', why, 'retry_after', wait, 'available', coalesce(r + m + e, 0), 'pending', coalesce(p, 0));
  end if;

  take_r := least(r, v_hold);
  take_m := least(m, v_hold - take_r);
  take_e := least(e, v_hold - take_r - take_m);
  update ai_credits set rollover_left = r - take_r, monthly_left = m - take_m, extra = e - take_e, updated_at = now() where user_id = me;
  insert into ai_usage (user_id, kind, ticket_hash, hold, from_rollover, from_monthly, from_extra, trip_id, free_tier)
  values (me, p_kind, md5(ticket), v_hold, take_r, take_m, take_e, p_trip, free_tier)
  returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id, 'ticket', ticket, 'available', r + m + e);
end $$;
revoke all on function public.ai_begin(text, int, uuid) from public, anon;
grant execute on function public.ai_begin(text, int, uuid) to authenticated;

-- Same as usage-allowance.sql, plus the confirmed-email check and the free-use budget.
create or replace function public.usage_allow(p_user uuid, p_kind text, p_free int, p_cost int, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  month_start timestamptz := date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  free_budget bigint := public.ai_setting_int(array['limits', 'freeDailyBudgetUsd'], 10, 0, 1000000)::bigint * 10000;
  used int;
  bal int;
  confirmed timestamptz;
  anon boolean;
  free_tier boolean;
  est int := greatest(coalesce(p_cost, 0), 0) / 2;
begin
  if exists (select 1 from admins where user_id = p_user) then
    insert into usage_log (user_id, kind, via) values (p_user, p_kind, 'admin');
    return jsonb_build_object('ok', true, 'via', 'admin');
  end if;
  select u.email_confirmed_at, coalesce(u.is_anonymous, false) into confirmed, anon from auth.users u where u.id = p_user;
  if not found or anon or confirmed is null then
    return jsonb_build_object('ok', false, 'via', 'confirm', 'free_left', 0);
  end if;
  if exists (select 1 from user_suspensions s where s.user_id = p_user) then
    return jsonb_build_object('ok', false, 'via', 'suspended', 'free_left', 0);
  end if;
  free_tier := public.is_free_tier(p_user);
  if free_tier and free_budget > 0 and public.free_spent_today() >= free_budget then
    return jsonb_build_object('ok', false, 'via', 'paused', 'free_left', 0);
  end if;
  -- One at a time per person, so two quick taps can't both take the last free one.
  perform pg_advisory_xact_lock(hashtext('usage:' || p_user::text || ':' || p_kind));
  select count(*) into used from usage_log where user_id = p_user and kind = p_kind and via = 'free' and at >= month_start;
  if used < greatest(coalesce(p_free, 0), 0) then
    insert into usage_log (user_id, kind, via, cost, free_tier) values (p_user, p_kind, 'free', est, free_tier);
    return jsonb_build_object('ok', true, 'via', 'free', 'free_left', p_free - used - 1);
  end if;
  if coalesce(p_cost, 0) <= 0 then
    return jsonb_build_object('ok', false, 'via', 'none', 'free_left', 0);
  end if;
  -- Travel credits, as the person themselves (ai_credits_get applies a new month's allowance first).
  perform email_import_act_as(p_user);
  perform ai_credits_get();
  select c.rollover_left + c.monthly_left + c.extra - coalesce(c.debt, 0) into bal from ai_credits c where c.user_id = p_user;
  bal := coalesce(bal, 0);
  if bal < p_cost then
    return jsonb_build_object('ok', false, 'via', 'none', 'free_left', 0, 'credits_left', greatest(bal, 0));
  end if;
  perform ai_credits_spend(p_cost, coalesce(p_note, p_kind));
  insert into usage_log (user_id, kind, via, credits, cost, free_tier) values (p_user, p_kind, 'credits', p_cost, est, free_tier);
  return jsonb_build_object('ok', true, 'via', 'credits', 'free_left', 0, 'credits_left', bal - p_cost);
end $$;
revoke all on function public.usage_allow(uuid, text, int, int, text) from public, anon, authenticated;
grant execute on function public.usage_allow(uuid, text, int, int, text) to service_role;

-- What's waiting for this traveller: welcome credits held back, and why (for the credits pages).
create or replace function public.my_trial_status()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  pending int;
  confirmed boolean;
begin
  if me is null then return null; end if;
  select c.trial_pending into pending from ai_credits c where c.user_id = me;
  -- No credits row yet: say what ai_credits_get() will do when it makes one.
  if not found then
    pending := case when public.trial_ready(me) then 0 else public.ai_setting_int(array['trial'], 2500, 0, 1000000) end;
  end if;
  select u.email_confirmed_at is not null into confirmed from auth.users u where u.id = me;
  return jsonb_build_object(
    'pending', coalesce(pending, 0),
    'confirmed', coalesce(confirmed, false),
    'held', exists (select 1 from account_trust t where t.user_id = me and t.status = 'held')
            or coalesce((select public.email_is_relay(u.email) from auth.users u where u.id = me), false));
end $$;
revoke all on function public.my_trial_status() from public, anon;
grant execute on function public.my_trial_status() to authenticated;

-- 4. Email tricks -----------------------------------------------------------------------------------

-- Same as email-aliases.sql, plus Yahoo's "-keyword" disposable addresses (Yahoo names can't contain "-")
-- and Fastmail's subdomain addresses.
create or replace function public.email_key(p_email text)
returns text
language sql immutable parallel safe
set search_path to ''
as $$
  with e as (select lower(trim(p_email)) as v),
       p as (
         select split_part(e.v, '@', 1) as local_part,
                case when split_part(e.v, '@', 2) = 'googlemail.com' then 'gmail.com' else split_part(e.v, '@', 2) end as host
         from e
         where e.v like '%_@_%'
       ),
       f as (
         -- anything@name.fastmail.com → name@fastmail.com
         select case when p.host ~ '^[a-z0-9-]+\.(fastmail\.com|fastmail\.fm)$' then split_part(p.host, '.', 1) else p.local_part end as local_part,
                case when p.host ~ '^[a-z0-9-]+\.(fastmail\.com|fastmail\.fm)$' then substr(p.host, strpos(p.host, '.') + 1) else p.host end as host
         from p
       ),
       k as (select split_part(f.local_part, '+', 1) as local_part, f.host from f)
  select case
           when k.host = 'gmail.com' then replace(k.local_part, '.', '') || '@' || k.host
           when k.host ~ '^(yahoo\.[a-z.]+|ymail\.com|rocketmail\.com)$' and k.local_part like '_%-%' then split_part(k.local_part, '-', 1) || '@' || k.host
           else k.local_part || '@' || k.host
         end
  from k
$$;
revoke all on function public.email_key(text) from public;
grant execute on function public.email_key(text) to anon, authenticated;

-- Re-key existing accounts. Where two now share a key, the oldest keeps it and the others are
-- grandfathered (they still sign in; Admin → Safety lists them). Grandfather first so the unique index holds.
with fresh as (
  select k.user_id, public.email_key(u.email) as new_key,
         row_number() over (partition by public.email_key(u.email) order by k.grandfathered, u.created_at, u.id) as rn
    from public.account_email_keys k join auth.users u on u.id = k.user_id
   where u.email is not null
)
update public.account_email_keys k set grandfathered = true, updated_at = now()
  from fresh where fresh.user_id = k.user_id and fresh.rn > 1 and not k.grandfathered;
update public.account_email_keys k set email_key = public.email_key(u.email)
  from auth.users u
 where u.id = k.user_id and u.email is not null and k.email_key is distinct from public.email_key(u.email);

-- Spam forwarders: endless addresses that forward anywhere. Subdomains count (name.33mail.com).
insert into public.blocked_email_domains (domain) values
  ('33mail.com'), ('spamgourmet.com'), ('spamgourmet.net'), ('spamgourmet.org'), ('spamex.com'),
  ('mailnull.com'), ('sneakemail.com'), ('mailmoat.com')
on conflict (domain) do nothing;

/** The monthly refresh adds new throwaway domains (never removes, never a relay service). Returns how many were new. */
create or replace function public.add_blocked_email_domains(p_domains text[])
returns int
language plpgsql security definer set search_path to '' as $$
declare n int;
begin
  insert into public.blocked_email_domains (domain)
  select distinct lower(trim(d)) from unnest(p_domains[1:50000]) as d
   where lower(trim(d)) ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$'
     and char_length(trim(d)) between 3 and 253
     and lower(trim(d)) not in (select r.domain from public.relay_email_domains r)
  on conflict (domain) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.add_blocked_email_domains(text[]) from public, anon, authenticated;
grant execute on function public.add_blocked_email_domains(text[]) to service_role;

-- Busy small domains. A catch-all custom domain gives endless addresses (a1@, a2@...): more than 3 new
-- accounts in a day from one domain that isn't a big mail provider are held (votes don't count, welcome
-- credits wait), like more than 5 from one network. Admins trust them in Admin → Safety.
create or replace function public.big_mail_provider(p_host text)
returns boolean
language sql immutable parallel safe set search_path to '' as $$
  select lower(p_host) ~ '^(gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|windowslive|icloud|me|mac|aol|aim|proton|protonmail|pm|gmx|web|mail|email|yandex|zoho|qq|163|126|yeah|sina|naver|daum|hanmail|libero|virgilio|orange|wanadoo|free|laposte|sfr|t-online|freenet|bluewin|seznam|wp|o2|onet|interia|rambler|bk|inbox|list|ukr|rediffmail|fastmail|hey|tutanota|tuta|comcast|att|sbcglobal|bellsouth|verizon|cox|charter|spectrum|earthlink|optonline|shaw|rogers|sympatico|telus|btinternet|sky|virginmedia|talktalk|ntlworld|bigpond|optusnet|xtra|telstra)(\.[a-z]{2,3}){1,2}$'
$$;

create index if not exists account_email_keys_domain_time
  on public.account_email_keys (split_part(email_key, '@', 2), updated_at desc);

create or replace function public.email_domain_burst()
returns trigger
language plpgsql security definer set search_path to '' as $$
declare
  host text := lower(split_part(coalesce(new.email, ''), '@', 2));
  same int;
begin
  if host = '' or public.big_mail_provider(host) or public.email_is_relay(new.email) then return new; end if;
  select count(*) into same
    from public.account_email_keys k join auth.users u on u.id = k.user_id
   where split_part(k.email_key, '@', 2) = host and k.updated_at > now() - interval '1 day' and u.created_at > now() - interval '1 day';
  if same > 3 then
    insert into public.account_trust (user_id, status, reason)
    values (new.id, 'held', 'One of ' || same || ' new accounts from ' || host || ' in a day')
    on conflict (user_id) do nothing;
  end if;
  return new;
end $$;
revoke all on function public.email_domain_burst() from public, anon, authenticated;
-- Named to run after email_alias_guard (triggers fire in name order), so this account's key row exists.
drop trigger if exists email_domain_burst on auth.users;
drop trigger if exists email_zz_domain_burst on auth.users;
create trigger email_zz_domain_burst after insert on auth.users for each row execute function public.email_domain_burst();

commit;

notify pgrst, 'reload schema';
