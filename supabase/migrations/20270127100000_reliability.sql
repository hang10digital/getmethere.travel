-- Reliable email import and flight alerts (thread "Make email import and flight alerts reliable"). Safe to run
-- more than once.
--
-- 1. reliability_log      one row for everything worth checking later: each forwarded email (read, turned away,
--                         failed, retried), each flight alert sent (with how late or how early it was), failed
--                         status checks, and check runs that hit a limit. Server writes only; admins read it in
--                         Admin → Reliability. ok = false marks a problem.
-- 2. report_import_problem "Something wrong?" on a forwarded email's card: the traveller says what was misread.
-- 3. Admin reads           admin_reliability (summary), admin_reliability_events (the list),
--                         admin_recent_imports (every forwarded email, what happened to it).
-- 4. email_import kind     the 🔔 "Your booking email was read" note counts as Trip activity in Settings.
-- 5. Schedules            flight checks every 5 minutes (was 10), so the closer checks before take-off land on
--                         time; and a sweep every 10 minutes that retries, once, emails that got stuck or failed
--                         (failed ones only when no Travel credits were spent, so nobody pays twice).

-- 1. The log ---------------------------------------------------------------------------------------------

create table if not exists public.reliability_log (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  area text not null check (area in ('flight', 'email', 'run')),
  kind text not null check (char_length(kind) <= 40),
  ok boolean not null default true,
  user_id uuid references auth.users (id) on delete set null,
  -- The flight watch key ("UA123|2027-01-15|SFO") or the email's id.
  ref text check (char_length(ref) <= 200),
  -- Minutes after the thing happened that we told people (late), or before take-off (lead), by kind.
  lag_min int,
  note text check (char_length(note) <= 500),
  detail jsonb not null default '{}'::jsonb
);
create index if not exists reliability_log_at_idx on public.reliability_log (at desc);
create index if not exists reliability_log_area_idx on public.reliability_log (area, at desc);
create index if not exists reliability_log_problems_idx on public.reliability_log (at desc) where not ok;
create index if not exists reliability_log_ref_idx on public.reliability_log (ref, kind);
alter table public.reliability_log enable row level security;
revoke all on public.reliability_log from public, anon, authenticated;
grant select, insert, delete on public.reliability_log to service_role;

-- Kept 30 days; problems 90 days. Called by the flight check run once an hour.
create or replace function public.prune_reliability_log() returns void
language sql security definer set search_path = public as $$
  delete from reliability_log where (ok and at < now() - interval '30 days') or at < now() - interval '90 days';
$$;
revoke all on function public.prune_reliability_log() from public, anon, authenticated;
grant execute on function public.prune_reliability_log() to service_role;

-- 2. A traveller reports a misread email -----------------------------------------------------------------

create or replace function public.report_import_problem(p_import uuid, p_note text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  imp email_imports;
  note text := left(trim(coalesce(p_note, '')), 500);
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into imp from email_imports where id = p_import;
  if imp.id is null or not (imp.user_id = auth.uid() or (imp.trip_id is not null and can_edit_trip(imp.trip_id))) then
    raise exception 'That email isn’t yours';
  end if;
  if (select count(*) from reliability_log where user_id = auth.uid() and kind = 'reported' and at > now() - interval '1 day') >= 20 then
    raise exception 'Thanks, we have plenty of reports from you today';
  end if;
  insert into reliability_log (area, kind, ok, user_id, ref, note, detail)
  values ('email', 'reported', false, auth.uid(), imp.email_id, nullif(note, ''),
          jsonb_build_object('importId', imp.id, 'subject', left(imp.subject, 200), 'status', imp.status,
                             'plans', jsonb_array_length(imp.items), 'tripId', imp.trip_id));
end;
$$;
revoke all on function public.report_import_problem(uuid, text) from public, anon;
grant execute on function public.report_import_problem(uuid, text) to authenticated;

-- 3. Admin reads -----------------------------------------------------------------------------------------

create or replace function public.admin_reliability(p_days int default 7)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 90)));
begin
  perform require_admin();
  return jsonb_build_object(
    'kinds', coalesce((
      select jsonb_agg(k order by k->>'area', k->>'kind')
      from (
        select jsonb_build_object('area', area, 'kind', kind, 'total', count(*), 'problems', count(*) filter (where not ok),
                                  'avgLag', round(avg(lag_min)), 'worstLag', max(lag_min), 'last', max(at)) as k
        from reliability_log where at >= since group by area, kind
      ) s), '[]'::jsonb),
    'lastFlightRun', (select last_run_at from flight_watch_key where id = 1),
    'imports', coalesce((
      select jsonb_object_agg(status, n) from (
        select status, count(*) as n from email_imports
        where created_at >= since and email_id not like 'file:%' and email_id not like 'link:%' and email_id not like 'shot:%'
        group by status
      ) s), '{}'::jsonb),
    'stuck', (select count(*) from email_imports where status = 'processing' and updated_at < now() - interval '15 minutes'),
    'watching', (select count(*) from flight_watches where next_check_at is not null)
  );
end;
$$;
revoke all on function public.admin_reliability(int) from public, anon;
grant execute on function public.admin_reliability(int) to authenticated;

create or replace function public.admin_reliability_events(p_area text default null, p_problems boolean default false, p_limit int default 100)
returns table (id uuid, at timestamptz, area text, kind text, ok boolean, ref text, lag_min int, note text, detail jsonb, user_id uuid, user_name text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return query
    select l.id, l.at, l.area, l.kind, l.ok, l.ref, l.lag_min, l.note, l.detail, l.user_id, p.name
    from reliability_log l left join profiles p on p.id = l.user_id
    where (p_area is null or l.area = p_area) and (not coalesce(p_problems, false) or not l.ok)
    order by l.at desc
    limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;
revoke all on function public.admin_reliability_events(text, boolean, int) from public, anon;
grant execute on function public.admin_reliability_events(text, boolean, int) to authenticated;

create or replace function public.admin_recent_imports(p_limit int default 50)
returns table (id uuid, created_at timestamptz, updated_at timestamptz, status text, subject text, summary text, plans int, files int,
               handled int, credits int, trip_id uuid, user_id uuid, user_name text, reported boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return query
    select e.id, e.created_at, e.updated_at, e.status, e.subject, e.summary, jsonb_array_length(e.items), jsonb_array_length(e.files),
           coalesce(array_length(e.handled, 1), 0), e.credits, e.trip_id, e.user_id, p.name,
           exists (select 1 from reliability_log l where l.ref = e.email_id and l.kind = 'reported')
    from email_imports e left join profiles p on p.id = e.user_id
    where e.email_id not like 'file:%' and e.email_id not like 'link:%' and e.email_id not like 'shot:%'
    order by e.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 300));
end;
$$;
revoke all on function public.admin_recent_imports(int) from public, anon;
grant execute on function public.admin_recent_imports(int) to authenticated;

-- 4. The 🔔 note for a read email follows Trip activity in Settings → Notifications -------------------------

create or replace function public.notif_category(p_kind text) returns text
language sql immutable as $$
  select case
    when p_kind in ('trip_invite', 'comment_reply', 'todo', 'email_import') then 'trips'
    when p_kind in ('friend_request', 'friend_accepted', 'flight_share', 'flight_follow') then 'friends'
    when p_kind = 'message' then 'messages'
    when p_kind = 'flight' then 'flight_day'
    when p_kind in ('fare_alert', 'points_alert') then 'fare_deals'
    when p_kind = 'price_drop' then 'price_drops'
    when p_kind = 'entry' then 'travel_docs'
    when p_kind = 'news' then 'news'
  end;
$$;

-- Server access for the retry sweep (this project doesn't grant new things to the service role by itself).
grant select, insert, update, delete on public.email_imports to service_role;
grant select, insert, update on public.notifications to service_role;
-- A retried email's half-saved files are cleared first, so they aren't saved twice.
grant select, insert, update, delete on public.item_attachments to service_role;

-- 5. Schedules -------------------------------------------------------------------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
begin
  perform cron.unschedule('flight-watch') where exists (select 1 from cron.job where jobname = 'flight-watch');
  perform cron.schedule('flight-watch', '*/5 * * * *', $job$
    select net.http_get(
      url := public.site_url() || '/api/flight-watch',
      headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
      timeout_milliseconds := 60000
    );
  $job$);

  perform cron.unschedule('email-in-sweep') where exists (select 1 from cron.job where jobname = 'email-in-sweep');
  perform cron.schedule('email-in-sweep', '3-59/10 * * * *', $job$
    select net.http_get(
      url := public.site_url() || '/api/email-in?op=sweep',
      headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
      timeout_milliseconds := 60000
    )
    where exists (select 1 from public.email_imports where status = 'processing' and updated_at < now() - interval '15 minutes'
                  and created_at > now() - interval '1 day')
       or exists (select 1 from public.email_imports e where e.status = 'failed' and e.credits = 0 and e.created_at > now() - interval '1 day'
                  and not exists (select 1 from public.reliability_log r where r.ref = e.email_id and r.kind = 'retried'))
       or exists (select 1 from public.reliability_log where kind = 'failed_early' and at > now() - interval '1 day'
                  and not exists (select 1 from public.reliability_log r where r.ref = reliability_log.ref and r.kind = 'retried'));
  $job$);
end;
$$;

notify pgrst, 'reload schema';
