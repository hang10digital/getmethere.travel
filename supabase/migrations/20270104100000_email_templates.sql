-- Email templates, the email log, and what people want to hear from us (Settings → Notifications).
--
-- email_templates      Admin edits to the default emails in src/lib/email-templates.ts (a row only once edited).
--                      Admin → Emails reads and writes them through admin_* functions; the server reads them.
-- email_log            One row per email sent (or skipped), so Admin can see counts against Resend's free tier
--                      (100 a day, 3,000 a month) and the welcome email goes out once.
-- notification_prefs   Each person's switches: per category (trips, friends, flight_day, fare_deals, price_drops,
--                      travel_docs, news) and channel (email, push, bell). Missing = on (news by email = off).
--                      token = the private key in unsubscribe links.
-- notifications        + in_bell (false when someone turned the 🔔 off for that category but still wants email or
--                      push) and pushed_at. A notification nobody wants on any channel isn't saved at all.
-- Scheduled job        Every 10 minutes Supabase calls /api/email?op=run: push + email for trip/friend
--                      notifications, price drops and visa reminders, and support ticket emails.
--
-- Needs notifications.sql, flight-alerts.sql (for the job key), support.sql and admin.sql first. Safe to run more than once.

-- 1. Templates --------------------------------------------------------------------------------------------

create table if not exists public.email_templates (
  key text primary key check (char_length(key) <= 60),
  enabled boolean not null default true,
  subject text check (char_length(subject) <= 200),
  body text check (char_length(body) <= 6000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.email_templates enable row level security;
revoke all on public.email_templates from public, anon, authenticated;
grant select on public.email_templates to service_role;

create or replace function public.admin_email_templates() returns setof public.email_templates
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  return query select * from email_templates order by key;
end;
$$;

create or replace function public.admin_save_email_template(p_key text, p_enabled boolean, p_subject text, p_body text)
returns public.email_templates
language plpgsql security definer set search_path = public as $$
declare
  r email_templates;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if p_key !~ '^[a-z0-9_]{2,60}$' then raise exception 'Bad template key'; end if;
  insert into email_templates (key, enabled, subject, body, updated_at, updated_by)
  values (p_key, coalesce(p_enabled, true), nullif(btrim(p_subject), ''), nullif(p_body, ''), now(), auth.uid())
  on conflict (key) do update set enabled = excluded.enabled, subject = excluded.subject, body = excluded.body,
    updated_at = now(), updated_by = auth.uid()
  returning * into r;
  perform log_admin('email_template', null, null, p_key);
  return r;
end;
$$;

create or replace function public.admin_reset_email_template(p_key text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  delete from email_templates where key = p_key;
  perform log_admin('email_template_reset', null, null, p_key);
end;
$$;

revoke all on function public.admin_email_templates() from public, anon;
revoke all on function public.admin_save_email_template(text, boolean, text, text) from public, anon;
revoke all on function public.admin_reset_email_template(text) from public, anon;
grant execute on function public.admin_email_templates() to authenticated;
grant execute on function public.admin_save_email_template(text, boolean, text, text) to authenticated;
grant execute on function public.admin_reset_email_template(text) to authenticated;

-- 2. The log ----------------------------------------------------------------------------------------------

create table if not exists public.email_log (
  id bigint generated always as identity primary key,
  key text not null check (char_length(key) <= 60),
  user_id uuid references auth.users (id) on delete set null,
  -- sent | failed | off (template switched off) | unsubscribed | cap (daily limit) | test
  status text not null check (status in ('sent', 'failed', 'off', 'unsubscribed', 'cap', 'test')),
  error text check (char_length(error) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists email_log_time_idx on public.email_log (created_at desc);
create index if not exists email_log_key_idx on public.email_log (key, created_at desc);
-- The welcome email goes to each person once.
create unique index if not exists email_log_welcome_once on public.email_log (user_id) where key = 'welcome' and status = 'sent';
alter table public.email_log enable row level security;
revoke all on public.email_log from public, anon, authenticated;
grant select, insert on public.email_log to service_role;

create or replace function public.admin_email_stats() returns json
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  return json_build_object(
    'today', (select count(*) from email_log where status in ('sent', 'test') and created_at >= date_trunc('day', now())),
    'month', (select count(*) from email_log where status in ('sent', 'test') and created_at >= date_trunc('month', now())),
    'failed_7d', (select count(*) from email_log where status = 'failed' and created_at >= now() - interval '7 days'),
    'last_auth_at', (select max(created_at) from email_log where key like 'auth\_%' and status = 'sent'),
    'by_key', coalesce((
      select json_agg(x) from (
        select key,
          count(*) filter (where status = 'sent' and created_at >= date_trunc('day', now())) as today,
          count(*) filter (where status = 'sent') as d30,
          count(*) filter (where status = 'failed') as failed,
          count(*) filter (where status in ('unsubscribed', 'off', 'cap')) as skipped,
          max(created_at) filter (where status = 'sent') as last_at
        from email_log where created_at >= now() - interval '30 days'
        group by key
      ) x), '[]'::json)
  );
end;
$$;
revoke all on function public.admin_email_stats() from public, anon;
grant execute on function public.admin_email_stats() to authenticated;

-- Keep 90 days.
create or replace function public.prune_email_log() returns integer
language sql security definer set search_path = public as $$
  with d as (delete from email_log where created_at < now() - interval '90 days' returning 1) select count(*)::int from d;
$$;
revoke all on function public.prune_email_log() from public, anon, authenticated;
grant execute on function public.prune_email_log() to service_role;

-- 3. What people want to hear ---------------------------------------------------------------------------

create table if not exists public.notification_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  prefs jsonb not null default '{}'::jsonb check (pg_column_size(prefs) < 4000),
  token uuid not null unique default gen_random_uuid(),
  updated_at timestamptz not null default now()
);
alter table public.notification_prefs enable row level security;
drop policy if exists "notification prefs own" on public.notification_prefs;
create policy "notification prefs own" on public.notification_prefs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update (prefs, updated_at) on public.notification_prefs to authenticated;
grant select, insert, update on public.notification_prefs to service_role;

-- Keep in step with KIND_CATEGORY in src/lib/email-templates.ts.
create or replace function public.notif_category(p_kind text) returns text
language sql immutable as $$
  select case
    when p_kind in ('trip_invite', 'comment_reply', 'todo') then 'trips'
    when p_kind in ('friend_request', 'friend_accepted', 'flight_share', 'flight_follow') then 'friends'
    when p_kind = 'flight' then 'flight_day'
    when p_kind in ('fare_alert', 'points_alert') then 'fare_deals'
    when p_kind = 'price_drop' then 'price_drops'
    when p_kind = 'entry' then 'travel_docs'
    when p_kind = 'news' then 'news'
  end;
$$;

-- Same defaults as commWants(): all on, except news and tips by email.
create or replace function public.comm_wants(p_user uuid, p_category text, p_channel text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select (prefs -> p_category ->> p_channel)::boolean from notification_prefs where user_id = p_user),
    not (p_category = 'news' and p_channel = 'email')
  );
$$;
revoke all on function public.comm_wants(uuid, text, text) from public, anon, authenticated;
grant execute on function public.comm_wants(uuid, text, text) to service_role;

-- Flight day email/push switches moved here from flight_alert_settings: carry over anyone who turned one off.
do $$
begin
  if to_regclass('public.flight_alert_settings') is not null then
    insert into notification_prefs (user_id, prefs)
    select user_id, jsonb_build_object('flight_day', jsonb_build_object('email', email, 'push', push))
    from flight_alert_settings where not email or not push
    on conflict (user_id) do nothing;
  end if;
end;
$$;

-- 4. Notifications follow the switches ------------------------------------------------------------------

alter table public.notifications add column if not exists in_bell boolean not null default true;
alter table public.notifications add column if not exists pushed_at timestamptz;
create index if not exists notifications_outbox_idx on public.notifications (created_at) where emailed_at is null or pushed_at is null;

create or replace function public.notifications_follow_prefs() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cat text := notif_category(new.kind);
  bell boolean;
begin
  if cat is null then return new; end if;
  bell := comm_wants(new.user_id, cat, 'bell');
  if not bell and not comm_wants(new.user_id, cat, 'email') and not comm_wants(new.user_id, cat, 'push') then
    return null; -- nobody wants it anywhere: don't keep it
  end if;
  new.in_bell := bell;
  return new;
end;
$$;
drop trigger if exists notifications_follow_prefs on public.notifications;
create trigger notifications_follow_prefs before insert on public.notifications
  for each row execute function public.notifications_follow_prefs();

grant select, update (emailed_at, pushed_at) on public.notifications to service_role;

-- 5. Support emails ---------------------------------------------------------------------------------------

grant select on public.support_outbox to service_role;
grant select on public.support_tickets to service_role;
grant select, update (email_status) on public.support_messages to service_role;
-- Old messages from before email was switched on aren't sent now.
update public.support_messages set email_status = 'skipped' where email_status = 'queued' and created_at < now() - interval '2 days';

-- 6. The scheduled job ------------------------------------------------------------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
begin
  perform cron.unschedule('email-run') where exists (select 1 from cron.job where jobname = 'email-run');
  perform cron.schedule(
    'email-run',
    '*/10 * * * *',
    $job$
      select net.http_get(
        url := 'https://getmethere.travel/api/email?op=run',
        headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
        timeout_milliseconds := 60000
      );
    $job$
  );
end;
$$;
