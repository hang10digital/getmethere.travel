-- Admin → Users table: sorting, filters, followers.
-- Adds admin_users_table(); the old admin_list_users() stays as it was. Safe to re-run.

create or replace function public.admin_users_table(
  search text default '',
  plans text[] default '{}',          -- plan ids; empty = any
  statuses text[] default '{}',       -- 'active' | 'suspended'; empty = any
  kinds text[] default '{}',          -- 'admin' | 'real' | 'sample'; empty = any
  joined_days integer default 0,      -- joined in the last N days; 0 = any
  seen text default 'any',            -- any | day | week | month | stale (not in 30 days) | never
  trips_filter text default 'any',    -- any | yes | no
  city text default '',               -- home city contains
  sort_key text default 'joined',     -- name | email | plan | trips | followers | city | joined | seen
  sort_dir text default 'desc',
  lim integer default 50,
  off integer default 0
) returns table(
  id uuid, name text, email text, avatar_url text, plan public.plan_id, home_city text,
  created_at timestamptz, last_sign_in_at timestamptz, trip_count bigint, follower_count bigint,
  is_admin boolean, is_sample boolean, suspended_at timestamptz, total bigint)
language plpgsql stable security definer set search_path to 'public'
as $$
#variable_conflict use_column
begin
  perform require_admin();
  return query
  with base as (
    select p.id, p.name, u.email::text as email, p.avatar_url, p.plan, p.home_city,
           p.created_at, u.last_sign_in_at,
           (select count(*) from trips t where t.owner_id = p.id) as trip_count,
           (select count(*) from follows f where f.followee_id = p.id) as follower_count,
           exists (select 1 from admins a where a.user_id = p.id) as is_admin,
           (u.email ~* '@(sd-samples\.|samples\.|friends\.)getmethere\.travel$') as is_sample,
           s.suspended_at
    from profiles p
    join auth.users u on u.id = p.id
    left join user_suspensions s on s.user_id = p.id
  ), b as (
    select base.*,
           case sort_key when 'name' then lower(base.name) when 'email' then lower(base.email)
                         when 'city' then lower(base.home_city) end as s_text,
           case sort_key when 'plan' then array_position(enum_range(null::public.plan_id), base.plan)::numeric
                         when 'trips' then base.trip_count::numeric
                         when 'followers' then base.follower_count::numeric end as s_num,
           case sort_key when 'seen' then base.last_sign_in_at
                         when 'joined' then base.created_at end as s_time
    from base
  )
  select b.id, b.name, b.email, b.avatar_url, b.plan, b.home_city, b.created_at, b.last_sign_in_at,
         b.trip_count, b.follower_count, b.is_admin, b.is_sample, b.suspended_at,
         count(*) over ()
  from b
  where (coalesce(search, '') = '' or b.name ilike '%' || search || '%' or b.email ilike '%' || search || '%')
    and (coalesce(cardinality(plans), 0) = 0 or b.plan::text = any (plans))
    and (coalesce(cardinality(statuses), 0) = 0
         or ('suspended' = any (statuses) and b.suspended_at is not null)
         or ('active' = any (statuses) and b.suspended_at is null))
    and (coalesce(cardinality(kinds), 0) = 0
         or ('admin' = any (kinds) and b.is_admin)
         or ('sample' = any (kinds) and b.is_sample)
         or ('real' = any (kinds) and not b.is_sample))
    and (coalesce(joined_days, 0) <= 0 or b.created_at >= now() - make_interval(days => joined_days))
    and (coalesce(seen, 'any') = 'any'
         or (seen = 'never' and b.last_sign_in_at is null)
         or (seen = 'day' and b.last_sign_in_at >= now() - interval '1 day')
         or (seen = 'week' and b.last_sign_in_at >= now() - interval '7 days')
         or (seen = 'month' and b.last_sign_in_at >= now() - interval '30 days')
         or (seen = 'stale' and b.last_sign_in_at < now() - interval '30 days'))
    and (coalesce(trips_filter, 'any') = 'any'
         or (trips_filter = 'yes' and b.trip_count > 0)
         or (trips_filter = 'no' and b.trip_count = 0))
    and (coalesce(city, '') = '' or b.home_city ilike '%' || city || '%')
  order by
    case when sort_dir = 'asc' then b.s_text end asc nulls last,
    case when sort_dir <> 'asc' then b.s_text end desc nulls last,
    case when sort_dir = 'asc' then b.s_num end asc nulls last,
    case when sort_dir <> 'asc' then b.s_num end desc nulls last,
    case when sort_dir = 'asc' then b.s_time end asc nulls last,
    case when sort_dir <> 'asc' then b.s_time end desc nulls last,
    b.created_at desc, b.id
  limit least(greatest(lim, 1), 200) offset greatest(off, 0);
end;
$$;

revoke all on function public.admin_users_table(text, text[], text[], text[], integer, text, text, text, text, text, integer, integer) from public;
grant execute on function public.admin_users_table(text, text[], text[], text[], integer, text, text, text, text, text, integer, integer) to authenticated;
