-- Business overview dashboard for Admin → Overview (2026-12-14).
--
-- * user_activity: one row per person per hour they had the app open (the app calls touch_activity()
--   when it opens and about every hour while it stays open). Active users (DAU / WAU / MAU) come from
--   here. Older history is filled in once from what people did: signing up, last sign-in, trips,
--   plans, saves, votes, comments, follows and support tickets.
-- * plan_changes: every change to profiles.plan from now on, so upgrades and cancellations can be
--   counted. Earlier changes were not recorded anywhere, so they start at zero.
-- * partner_clicks: one row per tap on a booking link (log_partner_click from the app). Counted from now.
-- * admin_dashboard(...): every number and chart on the Overview tab for one date range, with the
--   previous period for comparison. Sample and seed accounts (@samples / @friends.getmethere.travel)
--   are left out unless include_samples is true.
--
-- Needs the baseline and support.sql first. Safe to run more than once.

-- ---------- Activity ----------

create table if not exists public.user_activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  hour timestamptz not null,
  primary key (user_id, hour)
);
create index if not exists user_activity_hour_idx on public.user_activity (hour);
alter table public.user_activity enable row level security;
-- No policies: only the functions below read or write it.

create or replace function public.touch_activity() returns void
  language sql volatile security definer set search_path = public as $$
  insert into user_activity (user_id, hour)
  select auth.uid(), date_trunc('hour', now())
  where auth.uid() is not null
  on conflict do nothing;
$$;
revoke all on function public.touch_activity() from public;
grant execute on function public.touch_activity() to authenticated;

-- One-off backfill from what people have already done (only adds hours, never removes any).
insert into public.user_activity (user_id, hour)
select distinct user_id, date_trunc('hour', at) from (
  select id as user_id, created_at as at from public.profiles
  union all select id, last_sign_in_at from auth.users where last_sign_in_at is not null
  union all select owner_id, created_at from public.trips
  union all select created_by, created_at from public.itinerary_items where created_by is not null
  union all select user_id, created_at from public.trip_likes
  union all select user_id, created_at from public.hearts
  union all select user_id, created_at from public.place_reviews
  union all select user_id, created_at from public.lounge_reviews
  union all select user_id, created_at from public.trip_comments
  union all select follower_id, created_at from public.follows
  union all select user_id, created_at from public.support_tickets where user_id is not null
) a
where user_id in (select id from auth.users)
on conflict do nothing;

-- ---------- Plan changes ----------

create table if not exists public.plan_changes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  old_plan public.plan_id not null,
  new_plan public.plan_id not null,
  changed_at timestamptz not null default now()
);
create index if not exists plan_changes_at_idx on public.plan_changes (changed_at);
alter table public.plan_changes enable row level security;

create or replace function public.log_plan_change() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if new.plan is distinct from old.plan then
    insert into plan_changes (user_id, old_plan, new_plan) values (new.id, old.plan, new.plan);
  end if;
  return new;
end;
$$;
drop trigger if exists log_plan_change on public.profiles;
create trigger log_plan_change after update of plan on public.profiles
  for each row execute function public.log_plan_change();

-- ---------- Booking link taps ----------

create table if not exists public.partner_clicks (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  brand text not null check (char_length(brand) between 1 and 60),
  source text check (char_length(source) <= 20),
  created_at timestamptz not null default now()
);
create index if not exists partner_clicks_at_idx on public.partner_clicks (created_at);
alter table public.partner_clicks enable row level security;

create or replace function public.log_partner_click(brand text, source text default null) returns void
  language sql volatile security definer set search_path = public as $$
  insert into partner_clicks (user_id, brand, source)
  select auth.uid(), left(lower(brand), 60), nullif(left(source, 20), '')
  where lower(brand) ~ '^[a-z0-9.-]+$';
$$;
revoke all on function public.log_partner_click(text, text) from public;
grant execute on function public.log_partner_click(text, text) to anon, authenticated;

-- ---------- The dashboard ----------

create or replace function public.admin_dashboard(
  range_start timestamptz,
  range_end timestamptz,
  prev_start timestamptz,
  prev_end timestamptz,
  tz text default 'UTC',
  include_samples boolean default false
) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare
  excl uuid[];
  span interval := range_end - range_start;
  bucket text;
  step interval;
  result jsonb;
begin
  perform require_admin();
  if range_end <= range_start or prev_end <= prev_start then raise exception 'Pick a range that ends after it starts.'; end if;
  if not exists (select 1 from pg_timezone_names where name = tz) then tz := 'UTC'; end if;

  excl := case when include_samples then '{}'::uuid[] else coalesce((
    select array_agg(id) from auth.users
    where email ilike '%@samples.getmethere.travel' or email ilike '%@friends.getmethere.travel'), '{}') end;

  bucket := case when span <= interval '2 days' then 'hour' when span <= interval '93 days' then 'day'
                 when span <= interval '2 years' then 'week' else 'month' end;
  step := ('1 ' || bucket)::interval;

  with
  people as (
    select p.id, p.created_at, p.plan from profiles p where not (p.id = any(excl))
  ),
  -- Counts for one window, used for both this period (c) and the previous one (p).
  win(k, s, e) as (values ('c', range_start, range_end), ('p', prev_start, prev_end)),
  kpi as (
    select w.k, jsonb_build_object(
      'total_users', (select count(*) from people where created_at < w.e),
      'new_users', (select count(*) from people where created_at >= w.s and created_at < w.e),
      'active_users', (select count(distinct a.user_id) from user_activity a
                       where a.hour >= date_trunc('hour', w.s) and a.hour < w.e and not (a.user_id = any(excl))),
      'returning_users', (select count(distinct a.user_id) from user_activity a join people u on u.id = a.user_id
                          where a.hour >= date_trunc('hour', w.s) and a.hour < w.e and u.created_at < w.s),
      'dau', (select count(distinct user_id) from user_activity where hour >= w.e - interval '1 day' and hour < w.e and not (user_id = any(excl))),
      'wau', (select count(distinct user_id) from user_activity where hour >= w.e - interval '7 days' and hour < w.e and not (user_id = any(excl))),
      'mau', (select count(distinct user_id) from user_activity where hour >= w.e - interval '30 days' and hour < w.e and not (user_id = any(excl))),
      'trips', (select count(*) from trips where created_at >= w.s and created_at < w.e and not (owner_id = any(excl))),
      'public_trips', (select count(*) from trips where created_at >= w.s and created_at < w.e and visibility = 'public' and not (owner_id = any(excl))),
      'copies', (select count(*) from trips where created_at >= w.s and created_at < w.e and copied_from_id is not null and not (owner_id = any(excl))),
      'trip_creators', (select count(distinct owner_id) from trips where created_at >= w.s and created_at < w.e and not (owner_id = any(excl))),
      'saves', (select count(*) from trip_likes where created_at >= w.s and created_at < w.e and not (user_id = any(excl)))
             + (select count(*) from hearts where created_at >= w.s and created_at < w.e and not (user_id = any(excl))),
      'votes', (select count(*) from place_reviews where created_at >= w.s and created_at < w.e and vote is not null and not (user_id = any(excl)))
             + (select count(*) from lounge_reviews where created_at >= w.s and created_at < w.e and vote is not null and not (user_id = any(excl)))
             + (select count(*) from content_votes where created_at >= w.s and created_at < w.e and vote is not null and not (user_id = any(excl))),
      'comments', (select count(*) from trip_comments where created_at >= w.s and created_at < w.e and not (user_id = any(excl))),
      'upgrades', (select count(*) from plan_changes where changed_at >= w.s and changed_at < w.e and old_plan = 'free' and new_plan <> 'free' and not (user_id = any(excl))),
      'cancellations', (select count(*) from plan_changes where changed_at >= w.s and changed_at < w.e and old_plan <> 'free' and new_plan = 'free' and not (user_id = any(excl))),
      'tickets', (select count(*) from support_tickets where created_at >= w.s and created_at < w.e),
      'clicks', (select count(*) from partner_clicks where created_at >= w.s and created_at < w.e and (user_id is null or not (user_id = any(excl))))
    ) as v
    from win w
  ),
  slots as (
    select g as local_start, (g at time zone tz) as s, ((g + step) at time zone tz) as e
    from generate_series(date_trunc(bucket, range_start at time zone tz), range_end at time zone tz - interval '1 second', step) g
  ),
  series as (
    select jsonb_agg(jsonb_build_object(
      'at', to_char(greatest(sl.local_start, range_start at time zone tz), 'YYYY-MM-DD"T"HH24:MI'),
      'signups', (select count(*) from people where created_at >= greatest(sl.s, range_start) and created_at < least(sl.e, range_end)),
      'active', (select count(distinct user_id) from user_activity where hour >= greatest(sl.s, date_trunc('hour', range_start)) and hour < least(sl.e, range_end) and not (user_id = any(excl))),
      'trips', (select count(*) from trips where created_at >= greatest(sl.s, range_start) and created_at < least(sl.e, range_end) and not (owner_id = any(excl))),
      'clicks', (select count(*) from partner_clicks where created_at >= greatest(sl.s, range_start) and created_at < least(sl.e, range_end) and (user_id is null or not (user_id = any(excl))))
    ) order by sl.local_start) as v
    from slots sl
  )
  select jsonb_build_object(
    'bucket', bucket,
    'current', (select v from kpi where k = 'c'),
    'previous', (select v from kpi where k = 'p'),
    'series', coalesce((select v from series), '[]'::jsonb),
    -- Snapshots: how things stand right now, whatever the range.
    'plans', (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb) from (select plan, count(*) as n from people group by plan) x),
    'users_now', (select count(*) from people),
    'suspended', (select count(*) from user_suspensions where not (user_id = any(excl))),
    'open_tickets', (select count(*) from support_tickets where status <> 'closed'),
    'sample_accounts', (select count(*) from auth.users
                        where email ilike '%@samples.getmethere.travel' or email ilike '%@friends.getmethere.travel'),
    'plans_since', (select min(changed_at) from plan_changes),
    'clicks_since', (select min(created_at) from partner_clicks),
    'tracking_since', (select min(hour) from user_activity where hour > now() - interval '400 days'),
    'top_brands', coalesce((select jsonb_agg(jsonb_build_object('brand', brand, 'clicks', n) order by n desc) from (
      select brand, count(*) as n from partner_clicks
      where created_at >= range_start and created_at < range_end and (user_id is null or not (user_id = any(excl)))
      group by brand order by n desc limit 8) b), '[]'::jsonb),
    'top_cities', coalesce((select jsonb_agg(jsonb_build_object('city', city, 'trips', n) order by n desc) from (
      select c.name as city, count(distinct c.trip_id) as n
      from explore_trip_cities c join trips t on t.id = c.trip_id
      where t.created_at >= range_start and t.created_at < range_end and not (t.owner_id = any(excl))
      and c.counted group by c.name order by n desc limit 8) tc), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;
revoke all on function public.admin_dashboard(timestamptz, timestamptz, timestamptz, timestamptz, text, boolean) from public;
grant execute on function public.admin_dashboard(timestamptz, timestamptz, timestamptz, timestamptz, text, boolean) to authenticated;
