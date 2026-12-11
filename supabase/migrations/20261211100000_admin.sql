-- Admin dashboard: admin role, user suspension, trip moderation (hide / feature) and an audit log.
--
-- Security model:
-- * Admins are listed in public.admins. Clients cannot read or write that table; the only way to
--   check is public.is_admin(), which answers for the signed-in user.
-- * Every admin action is a security definer function that checks is_admin() first and logs to
--   public.admin_log. The browser only ever uses the normal anon key; no service_role key is involved.
-- * Hidden trips and trips by suspended users drop out of row-level security for everyone except
--   their owner and co-planners, so they disappear from Explore, profiles and trip links.

-- ---------- Tables ----------

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now()
);

create table if not exists public.user_suspensions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reason text,
  suspended_by uuid references auth.users (id) on delete set null,
  suspended_at timestamptz not null default now()
);

create table if not exists public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_user uuid,
  target_trip uuid,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists admin_log_created_idx on public.admin_log (created_at desc);

-- RLS on with no policies: nobody reads or writes these directly through the API.
alter table public.admins enable row level security;
alter table public.user_suspensions enable row level security;
alter table public.admin_log enable row level security;
revoke all on public.admins, public.user_suspensions, public.admin_log from anon, authenticated;

alter table public.trips add column if not exists hidden_at timestamptz;
alter table public.trips add column if not exists hidden_reason text;
alter table public.trips add column if not exists featured_at timestamptz;
create index if not exists trips_featured_idx on public.trips (featured_at) where featured_at is not null;

-- ---------- Helpers ----------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;

create or replace function public.is_suspended(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_suspensions where user_id = u);
$$;

create or replace function public.require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from admins where user_id = auth.uid()) then
    raise exception 'Admins only' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.log_admin(action text, target_user uuid, target_trip uuid, detail text) returns void
language sql security definer set search_path = public as $$
  insert into admin_log (admin_id, action, target_user, target_trip, detail) values (auth.uid(), action, target_user, target_trip, detail);
$$;

-- Owners and co-planners can't set the moderation columns: only admin functions (which run as the table owner) can.
create or replace function public.protect_counts() returns trigger
language plpgsql as $$
begin
  if current_user = 'authenticated' then
    new.like_count := old.like_count;
    new.copy_count := old.copy_count;
    new.owner_id := old.owner_id;
    new.hidden_at := old.hidden_at;
    new.hidden_reason := old.hidden_reason;
    new.featured_at := old.featured_at;
  end if;
  return new;
end;
$$;

-- A brand new trip can't arrive already featured or hidden.
create or replace function public.protect_new_trip() returns trigger
language plpgsql as $$
begin
  if current_user = 'authenticated' then
    new.hidden_at := null;
    new.hidden_reason := null;
    new.featured_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists trips_protect_new on public.trips;
create trigger trips_protect_new before insert on public.trips
  for each row execute function public.protect_new_trip();

-- ---------- Visibility rules: hidden trips and suspended users ----------

create or replace function public.can_view_trip(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
      select 1 from trips
      where id = t and visibility <> 'private' and hidden_at is null and not public.is_suspended(owner_id)
    ) or public.can_edit_trip(t);
$$;

drop policy if exists "view public, unlisted or own trips" on public.trips;
create policy "view public, unlisted or own trips" on public.trips for select
  using (
    owner_id = auth.uid()
    or public.can_edit_trip(id)
    or (visibility <> 'private' and hidden_at is null and not public.is_suspended(owner_id))
  );

-- ---------- Overview ----------

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  perform require_admin();
  select jsonb_build_object(
    'users', (select count(*) from profiles),
    'users_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'suspended', (select count(*) from user_suspensions),
    'trips', (select count(*) from trips),
    'trips_7d', (select count(*) from trips where created_at > now() - interval '7 days'),
    'public_trips', (select count(*) from trips where visibility = 'public' and hidden_at is null),
    'hidden_trips', (select count(*) from trips where hidden_at is not null),
    'featured_trips', (select count(*) from trips where featured_at is not null),
    'items', (select count(*) from itinerary_items),
    'likes', (select count(*) from trip_likes),
    'copies', (select count(*) from trips where copied_from_id is not null),
    'shared_trips', (select count(distinct trip_id) from trip_members),
    'plans', (select coalesce(jsonb_object_agg(plan, n), '{}'::jsonb) from (select plan, count(*) as n from profiles group by plan) p),
    'signups', (
      select jsonb_agg(jsonb_build_object('day', g.d::date, 'users', coalesce(s.n, 0), 'trips', coalesce(t.n, 0)) order by g.d)
      from generate_series(current_date - 29, current_date, interval '1 day') as g(d)
      left join (select created_at::date as d, count(*) as n from profiles group by 1) s on s.d = g.d::date
      left join (select created_at::date as d, count(*) as n from trips group by 1) t on t.d = g.d::date
    )
  ) into result;
  return result;
end;
$$;

-- ---------- Users ----------

create or replace function public.admin_list_users(search text default '', filter text default 'all', lim int default 50, off int default 0)
returns table (
  id uuid, name text, email text, avatar_url text, plan plan_id, home_city text,
  created_at timestamptz, last_sign_in_at timestamptz, trip_count bigint,
  is_admin boolean, suspended_at timestamptz, total bigint
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform require_admin();
  return query
  select p.id, p.name, u.email::text, p.avatar_url, p.plan, p.home_city,
         p.created_at, u.last_sign_in_at,
         (select count(*) from trips t where t.owner_id = p.id),
         exists (select 1 from admins a where a.user_id = p.id),
         s.suspended_at,
         count(*) over ()
  from profiles p
  join auth.users u on u.id = p.id
  left join user_suspensions s on s.user_id = p.id
  where (coalesce(search, '') = '' or p.name ilike '%' || search || '%' or u.email ilike '%' || search || '%')
    and (filter = 'all'
      or (filter = 'paid' and p.plan <> 'free')
      or (filter = 'suspended' and s.user_id is not null)
      or (filter = 'admins' and exists (select 1 from admins a where a.user_id = p.id)))
  order by p.created_at desc
  limit least(greatest(lim, 1), 200) offset greatest(off, 0);
end;
$$;

create or replace function public.admin_user_detail(target uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  perform require_admin();
  select jsonb_build_object(
    'id', p.id, 'name', p.name, 'email', u.email, 'avatar_url', p.avatar_url, 'plan', p.plan,
    'home_city', p.home_city, 'bio', p.bio, 'created_at', p.created_at,
    'last_sign_in_at', u.last_sign_in_at, 'email_confirmed_at', u.email_confirmed_at,
    'is_admin', exists (select 1 from admins a where a.user_id = p.id),
    'suspended_at', s.suspended_at, 'suspended_reason', s.reason,
    'followers', (select count(*) from follows f where f.followee_id = p.id),
    'following', (select count(*) from follows f where f.follower_id = p.id),
    'likes_given', (select count(*) from trip_likes l where l.user_id = p.id),
    'co_planning', (select count(*) from trip_members m where m.user_id = p.id),
    'trips', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'title', t.title, 'visibility', t.visibility, 'cover_url', t.cover_url,
        'start_date', t.start_date, 'end_date', t.end_date, 'created_at', t.created_at,
        'like_count', t.like_count, 'copy_count', t.copy_count,
        'hidden_at', t.hidden_at, 'featured_at', t.featured_at,
        'item_count', (select count(*) from itinerary_items i where i.trip_id = t.id)
      ) order by t.created_at desc)
      from trips t where t.owner_id = p.id), '[]'::jsonb),
    'log', coalesce((
      select jsonb_agg(jsonb_build_object('action', l.action, 'detail', l.detail, 'created_at', l.created_at) order by l.created_at desc)
      from (select * from admin_log where target_user = p.id order by created_at desc limit 20) l), '[]'::jsonb)
  ) into result
  from profiles p
  join auth.users u on u.id = p.id
  left join user_suspensions s on s.user_id = p.id
  where p.id = target;
  return result;
end;
$$;

create or replace function public.admin_set_plan(target uuid, new_plan plan_id) returns void
language plpgsql security definer set search_path = public as $$
declare
  old_plan plan_id;
begin
  perform require_admin();
  select plan into old_plan from profiles where id = target;
  if not found then raise exception 'User not found'; end if;
  update profiles set plan = new_plan where id = target;
  perform log_admin('set_plan', target, null, old_plan || ' → ' || new_plan);
end;
$$;

-- Suspending blocks sign-in (an auth ban), ends their sessions and hides their trips from everyone else.
create or replace function public.admin_set_suspended(target uuid, suspend boolean, reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  if target = auth.uid() then raise exception 'You can''t suspend yourself'; end if;
  if suspend then
    if exists (select 1 from admins where user_id = target) then
      raise exception 'Remove admin rights before suspending an admin';
    end if;
    insert into user_suspensions (user_id, reason, suspended_by) values (target, nullif(trim(reason), ''), auth.uid())
      on conflict (user_id) do update set reason = excluded.reason, suspended_by = excluded.suspended_by, suspended_at = now();
    update auth.users set banned_until = now() + interval '100 years' where id = target;
    delete from auth.sessions where user_id = target;
    perform log_admin('suspend', target, null, nullif(trim(reason), ''));
  else
    delete from user_suspensions where user_id = target;
    update auth.users set banned_until = null where id = target;
    perform log_admin('unsuspend', target, null, null);
  end if;
end;
$$;

-- Deletes the account and everything it owns (profile, trips, items, likes, follows) via cascades.
create or replace function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  who text;
begin
  perform require_admin();
  if target = auth.uid() then raise exception 'You can''t delete your own account here'; end if;
  if exists (select 1 from admins where user_id = target) then
    raise exception 'Remove admin rights before deleting an admin';
  end if;
  select coalesce(p.name, '') || ' <' || u.email || '>' into who
    from auth.users u left join profiles p on p.id = u.id where u.id = target;
  if who is null then raise exception 'User not found'; end if;
  delete from auth.users where id = target;
  perform log_admin('delete_user', target, null, who);
end;
$$;

create or replace function public.admin_set_admin(target uuid, make_admin boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  if not make_admin and target = auth.uid() then raise exception 'You can''t remove your own admin rights'; end if;
  if make_admin then
    if exists (select 1 from user_suspensions where user_id = target) then
      raise exception 'Unsuspend this user first';
    end if;
    insert into admins (user_id, granted_by) values (target, auth.uid()) on conflict do nothing;
    perform log_admin('grant_admin', target, null, null);
  else
    delete from admins where user_id = target;
    perform log_admin('revoke_admin', target, null, null);
  end if;
end;
$$;

-- ---------- Trips ----------

create or replace function public.admin_list_trips(search text default '', filter text default 'public', lim int default 50, off int default 0)
returns table (
  id uuid, title text, owner_id uuid, owner_name text, visibility trip_visibility, cover_url text,
  start_date date, end_date date, created_at timestamptz, like_count int, copy_count int,
  item_count bigint, hidden_at timestamptz, hidden_reason text, featured_at timestamptz,
  owner_suspended boolean, total bigint
)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform require_admin();
  return query
  select t.id, t.title, t.owner_id, p.name, t.visibility, t.cover_url,
         t.start_date, t.end_date, t.created_at, t.like_count, t.copy_count,
         (select count(*) from itinerary_items i where i.trip_id = t.id),
         t.hidden_at, t.hidden_reason, t.featured_at,
         exists (select 1 from user_suspensions s where s.user_id = t.owner_id),
         count(*) over ()
  from trips t
  join profiles p on p.id = t.owner_id
  where (coalesce(search, '') = '' or t.title ilike '%' || search || '%' or p.name ilike '%' || search || '%')
    and (filter = 'all'
      or (filter = 'public' and t.visibility = 'public' and t.hidden_at is null)
      or (filter = 'hidden' and t.hidden_at is not null)
      or (filter = 'featured' and t.featured_at is not null)
      or (filter = 'private' and t.visibility <> 'public'))
  order by case when filter = 'featured' then t.featured_at end desc nulls last, t.created_at desc
  limit least(greatest(lim, 1), 200) offset greatest(off, 0);
end;
$$;

create or replace function public.admin_set_trip_hidden(trip uuid, hide boolean, reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  if hide then
    update trips set hidden_at = now(), hidden_reason = nullif(trim(reason), ''), featured_at = null where id = trip;
  else
    update trips set hidden_at = null, hidden_reason = null where id = trip;
  end if;
  if not found then raise exception 'Trip not found'; end if;
  perform log_admin(case when hide then 'hide_trip' else 'unhide_trip' end, (select owner_id from trips where id = trip), trip,
    case when hide then nullif(trim(reason), '') end);
end;
$$;

create or replace function public.admin_set_trip_featured(trip uuid, feature boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  if feature and not exists (select 1 from trips where id = trip and visibility = 'public' and hidden_at is null) then
    raise exception 'Only public, visible trips can be featured';
  end if;
  update trips set featured_at = case when feature then now() end where id = trip;
  if not found then raise exception 'Trip not found'; end if;
  perform log_admin(case when feature then 'feature_trip' else 'unfeature_trip' end, (select owner_id from trips where id = trip), trip, null);
end;
$$;

create or replace function public.admin_delete_trip(trip uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  t trips;
begin
  perform require_admin();
  select * into t from trips where id = trip;
  if not found then raise exception 'Trip not found'; end if;
  delete from trips where id = trip;
  perform log_admin('delete_trip', t.owner_id, trip, t.title);
end;
$$;

-- ---------- Activity ----------

create or replace function public.admin_activity(lim int default 100)
returns table (at timestamptz, kind text, user_id uuid, user_name text, trip_id uuid, trip_title text, detail text)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  n int := least(greatest(lim, 1), 500);
begin
  perform require_admin();
  return query
  select * from (
    (select p.created_at, 'signup'::text, p.id, p.name, null::uuid, null::text, null::text
       from profiles p order by p.created_at desc limit n)
    union all
    (select t.created_at, case when t.copied_from_id is null then 'trip' else 'copy' end, t.owner_id, p.name, t.id, t.title, t.visibility::text
       from trips t join profiles p on p.id = t.owner_id order by t.created_at desc limit n)
    union all
    (select l.created_at, 'like', l.user_id, p.name, l.trip_id, t.title, null
       from trip_likes l join profiles p on p.id = l.user_id join trips t on t.id = l.trip_id order by l.created_at desc limit n)
    union all
    (select f.created_at, 'follow', f.follower_id, p.name, null, null, q.name
       from follows f join profiles p on p.id = f.follower_id join profiles q on q.id = f.followee_id order by f.created_at desc limit n)
    union all
    (select m.added_at, 'join', m.user_id, p.name, m.trip_id, t.title, null
       from trip_members m join profiles p on p.id = m.user_id join trips t on t.id = m.trip_id order by m.added_at desc limit n)
    union all
    (select a.created_at, 'admin:' || a.action, a.target_user, coalesce(p.name, ''), a.target_trip, t.title,
            coalesce(q.name, '') || coalesce(': ' || a.detail, '')
       from admin_log a left join profiles p on p.id = a.target_user left join trips t on t.id = a.target_trip
       left join profiles q on q.id = a.admin_id order by a.created_at desc limit n)
  ) e
  order by 1 desc
  limit n;
end;
$$;

-- ---------- Grants ----------
-- Functions are executable by PUBLIC by default; lock them to signed-in users (they check is_admin() themselves).

revoke execute on function
  public.require_admin(), public.log_admin(text, uuid, uuid, text),
  public.admin_stats(), public.admin_list_users(text, text, int, int), public.admin_user_detail(uuid),
  public.admin_set_plan(uuid, plan_id), public.admin_set_suspended(uuid, boolean, text), public.admin_delete_user(uuid),
  public.admin_set_admin(uuid, boolean), public.admin_list_trips(text, text, int, int),
  public.admin_set_trip_hidden(uuid, boolean, text), public.admin_set_trip_featured(uuid, boolean),
  public.admin_delete_trip(uuid), public.admin_activity(int)
from public, anon;

-- log_admin is internal only.
revoke execute on function public.log_admin(text, uuid, uuid, text), public.require_admin() from authenticated;

grant execute on function public.is_admin(), public.is_suspended(uuid) to anon, authenticated;
grant execute on function
  public.admin_stats(), public.admin_list_users(text, text, int, int), public.admin_user_detail(uuid),
  public.admin_set_plan(uuid, plan_id), public.admin_set_suspended(uuid, boolean, text), public.admin_delete_user(uuid),
  public.admin_set_admin(uuid, boolean), public.admin_list_trips(text, text, int, int),
  public.admin_set_trip_hidden(uuid, boolean, text), public.admin_set_trip_featured(uuid, boolean),
  public.admin_delete_trip(uuid), public.admin_activity(int)
to authenticated;

-- ---------- The master admin ----------

insert into public.admins (user_id)
select id from auth.users where lower(email) = 'mark@hang10digital.com'
on conflict do nothing;
