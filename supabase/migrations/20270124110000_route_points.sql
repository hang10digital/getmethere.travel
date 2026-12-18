-- Route map points: where each stop of an Explore route sits on the map, checked every night.
-- Run once in the Supabase SQL editor (safe to run again). Needs routes.sql.
--
-- Why: a town name can mean several places ("Carmel" is Carmel, Indiana and Carmel-by-the-Sea, California). The
-- map used to take the biggest one, so a California road trip drew a line to Indiana. The nightly map check
-- (api/map-check.ts) now picks each stop's town between its neighbours (src/lib/city-pick.ts), stores the result
-- here, and flags any stop that is still far off the line. Every route map, quick look and hop time reads these
-- points first, so they all agree. Admin → Data health → Map points lists the flagged ones; an admin can mark a
-- stop as right, take its pin off, or ask for a re-check. A stop an admin decided stays as they left it (locked).

create table if not exists public.route_points (
  route_key text primary key,
  -- Stop names and countries, in the direction explore_routes keeps them (to notice the route changing).
  names text[] not null,
  countries text[] not null default '{}',
  -- [[lat, lng] | null, ...], one per stop. null = left off the map.
  points jsonb not null default '[]'::jsonb check (pg_column_size(points) < 4000),
  -- Which town each stop was matched to ("Carmel-by-the-Sea, California"), for Admin.
  labels text[] not null default '{}',
  -- Stops still far off the line: [{"i": 1, "note": "...", "dropped": true, "at": [lat, lng] (the match left off)}]
  flags jsonb not null default '[]'::jsonb check (pg_column_size(flags) < 4000),
  -- Stop indexes an admin decided (kept as they are by the nightly check).
  locked smallint[] not null default '{}',
  checked_at timestamptz not null default now()
);
create index if not exists route_points_flagged on public.route_points (checked_at desc) where flags <> '[]'::jsonb;
alter table public.route_points enable row level security; -- no policies: read through the functions below
revoke all on public.route_points from anon, authenticated;

-- What the app reads: stored points for the routes on screen. No personal data (route rollups only).
create or replace function public.route_points_for(p_keys text[])
  returns table (route_key text, names text[], points jsonb)
  language sql stable security definer set search_path to 'public'
as $$
  select r.route_key, r.names, r.points
  from route_points r
  where r.route_key = any (p_keys[1:50]);
$$;
revoke all on function public.route_points_for(text[]) from public;
grant execute on function public.route_points_for(text[]) to anon, authenticated;

-- The nightly check's queue (service role only): routes with no points yet, whose stops changed, or not checked
-- in 30 days, newest problems first.
create or replace function public.map_check_queue(p_limit integer default 200)
  returns table (route_key text, slug text, names text[], countries text[], modes text[], points jsonb, labels text[], locked smallint[])
  language sql stable security definer set search_path to 'public'
as $$
  select e.route_key, e.slug, e.names, e.countries, e.modes, p.points, p.labels, coalesce(p.locked, '{}')
  from explore_routes e
  left join route_points p on p.route_key = e.route_key
  where p.route_key is null or p.names <> e.names or p.checked_at < now() - interval '30 days'
  order by (p.route_key is null) desc, p.checked_at nulls first, e.trips desc
  limit least(greatest(coalesce(p_limit, 200), 1), 1000);
$$;
revoke all on function public.map_check_queue(integer) from public, anon, authenticated;

-- Admin → Data health → Map points: routes with a stop still flagged.
create or replace function public.admin_map_points(p_limit integer default 100)
  returns table (route_key text, slug text, names text[], labels text[], flags jsonb, locked smallint[], checked_at timestamptz)
  language plpgsql stable security definer set search_path to 'public'
as $$
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  return query
    select p.route_key, e.slug, p.names, p.labels, p.flags, p.locked, p.checked_at
    from route_points p
    left join explore_routes e on e.route_key = p.route_key
    where p.flags <> '[]'::jsonb
    order by p.checked_at desc
    limit least(greatest(coalesce(p_limit, 100), 1), 500);
end;
$$;
revoke all on function public.admin_map_points(integer) from public, anon;
grant execute on function public.admin_map_points(integer) to authenticated;

-- An admin's call on one flagged stop: 'ok' (the pin is right: keep it), 'hide' (take the pin off the map) or
-- 'recheck' (forget the decision; the next nightly check picks again).
create or replace function public.admin_map_point(p_key text, p_index integer, p_action text)
  returns void
  language plpgsql security definer set search_path to 'public'
as $$
declare r route_points;
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  if p_action not in ('ok', 'hide', 'recheck') then raise exception 'Unknown action.'; end if;
  select * into r from route_points where route_key = p_key for update;
  if not found or p_index < 0 or p_index >= coalesce(array_length(r.names, 1), 0) then raise exception 'No such stop.'; end if;
  if p_action = 'recheck' then
    update route_points set locked = array_remove(locked, p_index::smallint), checked_at = now() - interval '31 days' where route_key = p_key;
    return;
  end if;
  update route_points set
    points = case
      when p_action = 'hide' then jsonb_set(points, array[p_index::text], 'null'::jsonb)
      -- A stop the check left off the map: "it's right" puts back the town it had matched.
      when points -> p_index = 'null'::jsonb then jsonb_set(points, array[p_index::text],
        coalesce((select f -> 'at' from jsonb_array_elements(flags) f where (f ->> 'i')::int = p_index limit 1), 'null'::jsonb))
      else points end,
    flags = coalesce((select jsonb_agg(f) from jsonb_array_elements(flags) f where (f ->> 'i')::int <> p_index), '[]'::jsonb),
    locked = case when p_index::smallint = any (locked) then locked else locked || p_index::smallint end
  where route_key = p_key;
end;
$$;
revoke all on function public.admin_map_point(text, integer, text) from public, anon;
grant execute on function public.admin_map_point(text, integer, text) to authenticated;
