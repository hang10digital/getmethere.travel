-- Getmethere.travel: Explore → Routes. The cities travellers hop between ("Rome → Florence → Venice"), rolled up
-- from real public trips, plus the numbers the route builder suggests stops from.
-- Paste into the Supabase SQL Editor and click Run. Safe to run more than once. Takes seconds.
--
-- How it works
-- * The Explore index job works out each trip's route in the app's own code (src/lib/route-facts.ts) and stores it
--   in explore_trips.facts -> 'route' (FACTS_VERSION 5). After this file, Admin → Content → Explore index → Build
--   (or the 2-minute job) re-indexes every trip once, which fills everything below.
-- * explore_trip_routes: one row per visible trip per route it includes: its whole route, and every 2- and 3-city
--   stretch of it (so "Florence → Venice" counts the trips that went Rome → Florence → Venice too). A trigger on
--   explore_trips keeps it in step (route changes, the trip goes private or hidden, saves change its score).
-- * Routes are stored in the direction that sorts first, so "Venice → Rome" and "Rome → Venice" are one route;
--   pages show the direction most travellers took.
-- * explore_routes: one row per route (travellers, typical nights per stop, how people got between stops, months),
--   refreshed for changed routes every 2 minutes and from scratch nightly (pg_cron), like explore_cities.
-- * Visitors read through list_routes, route_by_slug, route_trip_ids, route_ideas and route_countries (security
--   definer: the tables themselves are not readable).

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- 0. Helpers -------------------------------------------------------------------------------------------------

create or replace function public.array_rev(a anyarray) returns anyarray
language sql immutable parallel safe set search_path = '' as $$
  select coalesce(array(select x from unnest(a) with ordinality u(x, o) order by o desc), a)
$$;

-- The rows a route gives: the whole route, and each 2- and 3-stop stretch, each in the direction that sorts first.
create or replace function public.route_rows(p_route jsonb)
returns table (route_key text, stops text[], slugs text[], names text[], countries text[], continents text[], nights integer[], modes text[], fwd boolean, whole boolean)
language plpgsql immutable set search_path = '' as $$
declare
  n int;
  len int;
  a int;
  k text[]; g text[]; nm text[]; c text[]; ct text[]; ni int[]; m text[];
  fk text; rk text;
begin
  if jsonb_typeof(p_route) <> 'object' or jsonb_typeof(p_route -> 's') <> 'array' then return; end if;
  n := least(jsonb_array_length(p_route -> 's'), 10);
  if n < 2 then return; end if;
  for len in 2 .. n loop
    continue when len > 3 and len < n;
    for a in 0 .. n - len loop
      select array_agg(left(coalesce(v ->> 'k', ''), 80) order by o), array_agg(left(coalesce(v ->> 'g', ''), 120) order by o),
             array_agg(left(coalesce(v ->> 'n', ''), 80) order by o), array_agg(left(coalesce(v ->> 'c', ''), 60) order by o),
             array_agg(left(coalesce(v ->> 'ct', ''), 40) order by o),
             array_agg(least(greatest(coalesce((v ->> 'ni')::int, 0), 0), 365) order by o)
        into k, g, nm, c, ct, ni
      from jsonb_array_elements(p_route -> 's') with ordinality e(v, o)
      where o between a + 1 and a + len;
      continue when exists (select 1 from unnest(k) x where x = '') or exists (select 1 from unnest(g) x where x = '');
      select coalesce(array_agg(case when x in ('flight', 'train', 'bus', 'car', 'ferry', 'other') then x else '' end order by o), '{}')
        into m
      from jsonb_array_elements_text(case when jsonb_typeof(p_route -> 'm') = 'array' then p_route -> 'm' else '[]' end) with ordinality e(x, o)
      where o between a + 1 and a + len - 1;
      while cardinality(m) < len - 1 loop m := m || ''; end loop;
      fk := array_to_string(k, '>');
      rk := array_to_string(public.array_rev(k), '>');
      if fk <= rk then
        route_key := fk; stops := k; slugs := g; names := nm; countries := c; continents := ct; nights := ni; modes := m; fwd := true;
      else
        route_key := rk; stops := public.array_rev(k); slugs := public.array_rev(g); names := public.array_rev(nm);
        countries := public.array_rev(c); continents := public.array_rev(ct); nights := public.array_rev(ni); modes := public.array_rev(m); fwd := false;
      end if;
      whole := len = n;
      return next;
    end loop;
  end loop;
end;
$$;
revoke all on function public.route_rows(jsonb) from public, anon, authenticated;

-- 1. One row per trip per route --------------------------------------------------------------------------------

create table if not exists public.explore_trip_routes (
  trip_id uuid not null references public.explore_trips (trip_id) on delete cascade,
  route_key text not null,
  stops text[] not null,
  slugs text[] not null,
  names text[] not null,
  countries text[] not null,
  continents text[] not null,
  nights integer[] not null,
  modes text[] not null,
  fwd boolean not null,
  whole boolean not null,
  trip_month smallint,
  owner_id uuid,
  score integer not null default 0,
  primary key (trip_id, route_key)
);
create index if not exists explore_trip_routes_route on public.explore_trip_routes (route_key, whole desc, score desc, trip_id);
alter table public.explore_trip_routes enable row level security;
revoke all on public.explore_trip_routes from anon, authenticated;

create or replace function public.explore_trip_routes_sync() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.visible = new.visible and (old.facts -> 'route') is not distinct from (new.facts -> 'route')
     and old.trip_month is not distinct from new.trip_month and old.owner_id is not distinct from new.owner_id then
    if old.score <> new.score then
      update public.explore_trip_routes set score = new.score where trip_id = new.trip_id;
    end if;
    return null;
  end if;
  delete from public.explore_trip_routes where trip_id = new.trip_id;
  if new.visible and jsonb_typeof(new.facts -> 'route') = 'object' then
    insert into public.explore_trip_routes (trip_id, route_key, stops, slugs, names, countries, continents, nights, modes, fwd, whole, trip_month, owner_id, score)
    select new.trip_id, r.route_key, r.stops, r.slugs, r.names, r.countries, r.continents, r.nights, r.modes, r.fwd, r.whole,
           (array_position(array['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], new.trip_month) - 1)::smallint,
           new.owner_id, new.score
    from public.route_rows(new.facts -> 'route') r
    on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists explore_trips_routes on public.explore_trips;
create trigger explore_trips_routes after insert or update on public.explore_trips
  for each row execute function public.explore_trip_routes_sync();

-- 2. One row per route -----------------------------------------------------------------------------------------

create table if not exists public.explore_routes (
  route_key text primary key,
  -- All in the direction most travellers took.
  stops text[] not null,
  slugs text[] not null,
  names text[] not null,
  countries text[] not null,
  country_set text[] not null default '{}',
  continents text[] not null default '{}',
  n_stops smallint not null,
  trips integer not null default 0,
  travellers integer not null default 0,
  -- Trips whose whole route this is (the rest went on to other places too).
  whole_trips integer not null default 0,
  -- Typical nights at each stop (median of trips that slept there), and their total.
  nights integer[] not null default '{}',
  days integer not null default 0,
  -- How most people got between each pair of stops ('' when no trip said), and every way they did: [{"train": 4, "car": 1}, ...].
  modes text[] not null default '{}',
  mode_counts jsonb not null default '[]',
  month_counts integer[] not null default '{}',
  slug text not null,
  rev_slug text not null,
  search text not null default '',
  refreshed_at timestamptz not null default now()
);
create index if not exists explore_routes_rank on public.explore_routes (trips desc, travellers desc, route_key);
create index if not exists explore_routes_stops on public.explore_routes using gin (stops);
create index if not exists explore_routes_countries on public.explore_routes using gin (country_set);
create index if not exists explore_routes_search on public.explore_routes using gin (search extensions.gin_trgm_ops);
create index if not exists explore_routes_slug on public.explore_routes (slug);
create index if not exists explore_routes_rev_slug on public.explore_routes (rev_slug);
alter table public.explore_routes enable row level security;
revoke all on public.explore_routes from anon, authenticated;

create table if not exists public.explore_route_dirty (route_key text primary key, since timestamptz not null default now());
alter table public.explore_route_dirty enable row level security;
revoke all on public.explore_route_dirty from anon, authenticated;

create or replace function public.explore_route_mark() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    insert into public.explore_route_dirty (route_key) values (old.route_key) on conflict do nothing;
  end if;
  if tg_op in ('UPDATE', 'INSERT') then
    insert into public.explore_route_dirty (route_key) values (new.route_key) on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists explore_trip_routes_dirty on public.explore_trip_routes;
create trigger explore_trip_routes_dirty after insert or delete on public.explore_trip_routes
  for each row execute function public.explore_route_mark();

-- Works out the given routes again from explore_trip_routes.
create or replace function public.explore_routes_build(p_keys text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.explore_routes x where x.route_key = any (p_keys)
    and not exists (select 1 from public.explore_trip_routes r where r.route_key = x.route_key);

  with rows as (
    select r.* from public.explore_trip_routes r where r.route_key = any (p_keys)
  ),
  -- Names as the most saved trip wrote them.
  best as (
    select distinct on (r.route_key) r.route_key, r.stops, r.slugs, r.names, r.countries, r.continents
    from rows r order by r.route_key, r.score desc, r.trip_id
  ),
  counts as (
    select r.route_key,
      count(distinct r.trip_id)::int as trips,
      count(distinct r.owner_id)::int as travellers,
      count(*) filter (where r.whole)::int as whole_trips,
      count(*) filter (where r.fwd)::int as fwd_n,
      array[
        count(*) filter (where r.trip_month = 0), count(*) filter (where r.trip_month = 1),
        count(*) filter (where r.trip_month = 2), count(*) filter (where r.trip_month = 3),
        count(*) filter (where r.trip_month = 4), count(*) filter (where r.trip_month = 5),
        count(*) filter (where r.trip_month = 6), count(*) filter (where r.trip_month = 7),
        count(*) filter (where r.trip_month = 8), count(*) filter (where r.trip_month = 9),
        count(*) filter (where r.trip_month = 10), count(*) filter (where r.trip_month = 11)
      ]::int[] as month_counts
    from rows r
    group by r.route_key
  ),
  agg as (
    select b.*, c.trips, c.travellers, c.whole_trips, c.fwd_n, c.month_counts from best b join counts c on c.route_key = b.route_key
  ),
  stop_nights as (
    select r.route_key, u.i, percentile_disc(.5) within group (order by u.n) as n
    from rows r, unnest(r.nights) with ordinality u(n, i)
    where u.n > 0
    group by 1, 2
  ),
  night_arrays as (
    select a.route_key, array_agg(coalesce(s.n, 0) order by g.i)::int[] as nights
    from agg a
    cross join lateral generate_series(1, cardinality(a.stops)) g(i)
    left join stop_nights s on s.route_key = a.route_key and s.i = g.i
    group by a.route_key
  ),
  leg_counts as (
    select r.route_key, u.i, u.m, count(*)::int as n
    from rows r, unnest(r.modes) with ordinality u(m, i)
    where u.m <> ''
    group by 1, 2, 3
  ),
  leg_arrays as (
    select a.route_key,
      array_agg(coalesce((select lc.m from leg_counts lc where lc.route_key = a.route_key and lc.i = g.i order by lc.n desc, lc.m limit 1), '') order by g.i) as modes,
      jsonb_agg(coalesce((select jsonb_object_agg(lc.m, lc.n) from leg_counts lc where lc.route_key = a.route_key and lc.i = g.i), '{}'::jsonb) order by g.i) as mode_counts
    from agg a
    cross join lateral generate_series(1, cardinality(a.stops) - 1) g(i)
    group by a.route_key
  ),
  -- Shown the way most travellers went.
  shown as (
    select a.route_key, a.trips, a.travellers, a.whole_trips, a.month_counts,
      case when a.fwd_n * 2 >= a.trips then a.stops else public.array_rev(a.stops) end as stops,
      case when a.fwd_n * 2 >= a.trips then a.slugs else public.array_rev(a.slugs) end as slugs,
      case when a.fwd_n * 2 >= a.trips then a.names else public.array_rev(a.names) end as names,
      case when a.fwd_n * 2 >= a.trips then a.countries else public.array_rev(a.countries) end as countries,
      a.continents,
      case when a.fwd_n * 2 >= a.trips then na.nights else public.array_rev(na.nights) end as nights,
      case when a.fwd_n * 2 >= a.trips then la.modes else public.array_rev(la.modes) end as modes,
      case when a.fwd_n * 2 >= a.trips then la.mode_counts
           else coalesce((select jsonb_agg(x order by o desc) from jsonb_array_elements(la.mode_counts) with ordinality e(x, o)), '[]') end as mode_counts
    from agg a
    join night_arrays na on na.route_key = a.route_key
    join leg_arrays la on la.route_key = a.route_key
  )
  insert into public.explore_routes as x (route_key, stops, slugs, names, countries, country_set, continents, n_stops, trips, travellers, whole_trips,
                                         nights, days, modes, mode_counts, month_counts, slug, rev_slug, search, refreshed_at)
  select s.route_key, s.stops, s.slugs, s.names, s.countries,
    coalesce(array(select distinct c from unnest(s.countries) c where c <> '' order by c), '{}'),
    coalesce(array(select distinct c from unnest(s.continents) c where c <> '' order by c), '{}'),
    cardinality(s.stops), s.trips, s.travellers, s.whole_trips,
    s.nights, (select coalesce(sum(n), 0) from unnest(s.nights) n)::int,
    s.modes, s.mode_counts, s.month_counts,
    array_to_string(s.slugs, '--'), array_to_string(public.array_rev(s.slugs), '--'),
    lower(extensions.unaccent(concat_ws(' ', array_to_string(s.names, ' '), array_to_string(s.countries, ' ')))),
    now()
  from shown s
  on conflict (route_key) do update set
    stops = excluded.stops, slugs = excluded.slugs, names = excluded.names, countries = excluded.countries, country_set = excluded.country_set,
    continents = excluded.continents, n_stops = excluded.n_stops, trips = excluded.trips, travellers = excluded.travellers,
    whole_trips = excluded.whole_trips, nights = excluded.nights, days = excluded.days, modes = excluded.modes,
    mode_counts = excluded.mode_counts, month_counts = excluded.month_counts, slug = excluded.slug, rev_slug = excluded.rev_slug,
    search = excluded.search, refreshed_at = now();
end;
$$;
revoke all on function public.explore_routes_build(text[]) from public, anon, authenticated;

create or replace function public.explore_routes_refresh(p_limit integer default 2000) returns integer
language plpgsql security definer set search_path = '' as $$
declare keys text[];
begin
  select array_agg(route_key) into keys from (
    select d.route_key from public.explore_route_dirty d order by d.since limit p_limit for update skip locked
  ) s;
  if keys is null then return 0; end if;
  delete from public.explore_route_dirty where route_key = any (keys);
  perform public.explore_routes_build(keys);
  return cardinality(keys);
end;
$$;
revoke all on function public.explore_routes_refresh(integer) from public, anon, authenticated;

create or replace function public.explore_routes_rebuild() returns integer
language plpgsql security definer set search_path = '' as $$
declare n int := 0; batch text[];
begin
  insert into public.explore_route_dirty (route_key)
  select distinct route_key from public.explore_trip_routes
  union select route_key from public.explore_routes
  on conflict do nothing;
  loop
    select array_agg(route_key) into batch from (select route_key from public.explore_route_dirty order by route_key limit 1000) s;
    exit when batch is null;
    delete from public.explore_route_dirty where route_key = any (batch);
    perform public.explore_routes_build(batch);
    n := n + cardinality(batch);
  end loop;
  return n;
end;
$$;
revoke all on function public.explore_routes_rebuild() from public, anon, authenticated;

-- Countries with routes, for the Country filter (hourly).
create table if not exists public.explore_route_countries (country text primary key, routes integer not null default 0);
alter table public.explore_route_countries enable row level security;
revoke all on public.explore_route_countries from anon, authenticated;

create or replace function public.explore_route_countries_refresh() returns void
language sql security definer set search_path = '' as $$
  with counts as (select c, count(*)::int as n from public.explore_routes r, unnest(r.country_set) c group by 1),
  gone as (delete from public.explore_route_countries x where not exists (select 1 from counts c where c.c = x.country))
  insert into public.explore_route_countries (country, routes) select c, n from counts
  on conflict (country) do update set routes = excluded.routes
$$;
revoke all on function public.explore_route_countries_refresh() from public, anon, authenticated;

-- 3. Reading -----------------------------------------------------------------------------------------------------

-- Explore → Routes, the Top routes rows on city and country pages, and Ask AI. Every filter is optional.
-- p_stops: 2, 3, or 4 (meaning 4 or more). p_lengths: 'short' (up to a week), 'mid' (8–14 nights), 'long' (15+).
-- p_months: 0 = January. Totals stop counting at 10,000.
create or replace function public.list_routes(
  p_words text[] default null,
  p_country text default null,
  p_city text default null,
  p_stops smallint[] default null,
  p_lengths text[] default null,
  p_months smallint[] default null,
  p_sort text default 'popular',
  p_limit integer default 30,
  p_offset integer default 0
) returns table (route_key text, stops text[], slugs text[], names text[], countries text[], n_stops smallint, trips integer, travellers integer,
                 whole_trips integer, nights integer[], days integer, modes text[], mode_counts jsonb, month_counts integer[], slug text, total bigint)
language sql stable security definer set search_path = '' as $$
  with found as (
    select r.* from public.explore_routes r
    where (p_words is null or r.search like all (array(select '%' || lower(extensions.unaccent(w)) || '%' from unnest(p_words) w)))
      and (p_country is null or r.country_set @> array[p_country])
      and (p_city is null or r.stops @> array[lower(p_city)])
      and (p_stops is null or r.n_stops = any (p_stops) or (4 = any (p_stops) and r.n_stops >= 4))
      and (p_lengths is null
           or ('short' = any (p_lengths) and r.days <= 7)
           or ('mid' = any (p_lengths) and r.days between 8 and 14)
           or ('long' = any (p_lengths) and r.days >= 15))
      and (p_months is null or exists (select 1 from unnest(p_months) m where r.month_counts[m + 1] > 0))
    order by
      case when p_sort = 'az' then r.names[1] end,
      case when p_sort = 'longest' then r.days end desc,
      case when p_sort = 'shortest' then r.days end,
      case when p_sort = 'stops' then r.n_stops end desc,
      r.trips desc, r.travellers desc, r.n_stops desc, r.route_key
    limit 10000
  )
  select f.route_key, f.stops, f.slugs, f.names, f.countries, f.n_stops, f.trips, f.travellers, f.whole_trips, f.nights, f.days,
         f.modes, f.mode_counts, f.month_counts, f.slug, count(*) over ()
  from found f
  order by
    case when p_sort = 'az' then f.names[1] end,
    case when p_sort = 'longest' then f.days end desc,
    case when p_sort = 'shortest' then f.days end,
    case when p_sort = 'stops' then f.n_stops end desc,
    f.trips desc, f.travellers desc, f.n_stops desc, f.route_key
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
$$;
revoke all on function public.list_routes(text[], text, text, smallint[], text[], smallint[], text, integer, integer) from public;
grant execute on function public.list_routes(text[], text, text, smallint[], text[], smallint[], text, integer, integer) to anon, authenticated;

-- One route by its link ("rome--florence--venice", either direction).
create or replace function public.route_by_slug(p_slug text)
returns table (route_key text, stops text[], slugs text[], names text[], countries text[], n_stops smallint, trips integer, travellers integer,
               whole_trips integer, nights integer[], days integer, modes text[], mode_counts jsonb, month_counts integer[], slug text, reversed boolean)
language sql stable security definer set search_path = '' as $$
  select r.route_key, r.stops, r.slugs, r.names, r.countries, r.n_stops, r.trips, r.travellers, r.whole_trips, r.nights, r.days,
         r.modes, r.mode_counts, r.month_counts, r.slug, r.slug <> lower(p_slug)
  from public.explore_routes r
  where r.slug = lower(p_slug) or r.rev_slug = lower(p_slug)
  order by r.slug = lower(p_slug) desc
  limit 1
$$;
revoke all on function public.route_by_slug(text) from public;
grant execute on function public.route_by_slug(text) to anon, authenticated;

-- The trips that took a route: whole-route trips first, then the most saved and copied.
create or replace function public.route_trip_ids(p_key text, p_limit integer default 30, p_offset integer default 0)
returns table (trip_id uuid, whole boolean)
language sql stable security definer set search_path = '' as $$
  select r.trip_id, r.whole from public.explore_trip_routes r
  where r.route_key = p_key
  order by r.whole desc, r.score desc, r.trip_id
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
$$;
revoke all on function public.route_trip_ids(text, integer, integer) from public;
grant execute on function public.route_trip_ids(text, integer, integer) to anon, authenticated;

-- Route builder ideas for a list of stops (city keys, in order):
--  'via'  : cities travellers stop at between two of them ("Most people add Florence between Rome and Venice"); at = the stop before it (1-based)
--  'next' : where travellers go next from the last stop (or the only one); at = number of stops
--  'start': where travellers come from before the first stop; at = 0
create or replace function public.route_ideas(p_stops text[], p_limit integer default 5)
returns table (kind text, at integer, city_key text, slug text, name text, country text, trips integer)
language plpgsql stable security definer set search_path = '' as $$
declare
  n int := coalesce(cardinality(p_stops), 0);
  i int;
  lim int := least(greatest(p_limit, 1), 12);
begin
  if n = 0 or n > 12 then return; end if;
  p_stops := array(select lower(s) from unnest(p_stops) s);
  for i in 1 .. n - 1 loop
    return query
      select 'via'::text, i, r.stops[2], r.slugs[2], r.names[2], nullif(r.countries[2], ''), r.trips
      from public.explore_routes r
      where r.n_stops = 3 and r.stops @> array[p_stops[i], p_stops[i + 1]]
        and r.stops[2] <> all (p_stops)
      order by r.trips desc, r.travellers desc, r.route_key
      limit lim;
  end loop;
  return query
    select 'next'::text, n, x.k, x.g, x.nm, nullif(x.c, ''), x.trips
    from (
      select case when r.stops[1] = p_stops[n] then r.stops[2] else r.stops[1] end as k,
             case when r.stops[1] = p_stops[n] then r.slugs[2] else r.slugs[1] end as g,
             case when r.stops[1] = p_stops[n] then r.names[2] else r.names[1] end as nm,
             case when r.stops[1] = p_stops[n] then r.countries[2] else r.countries[1] end as c,
             r.trips, r.travellers, r.route_key
      from public.explore_routes r
      where r.n_stops = 2 and r.stops @> array[p_stops[n]]
    ) x
    where x.k <> all (p_stops)
    order by x.trips desc, x.travellers desc, x.route_key
    limit lim;
  if n > 1 then
    return query
      select 'start'::text, 0, x.k, x.g, x.nm, nullif(x.c, ''), x.trips
      from (
        select case when r.stops[1] = p_stops[1] then r.stops[2] else r.stops[1] end as k,
               case when r.stops[1] = p_stops[1] then r.slugs[2] else r.slugs[1] end as g,
               case when r.stops[1] = p_stops[1] then r.names[2] else r.names[1] end as nm,
               case when r.stops[1] = p_stops[1] then r.countries[2] else r.countries[1] end as c,
               r.trips, r.travellers, r.route_key
        from public.explore_routes r
        where r.n_stops = 2 and r.stops @> array[p_stops[1]]
      ) x
      where x.k <> all (p_stops)
      order by x.trips desc, x.travellers desc, x.route_key
      limit least(lim, 3);
  end if;
end;
$$;
revoke all on function public.route_ideas(text[], integer) from public;
grant execute on function public.route_ideas(text[], integer) to anon, authenticated;

create or replace function public.route_countries()
returns table (country text, routes integer)
language sql stable security definer set search_path = '' as $$
  select c.country, c.routes from public.explore_route_countries c order by c.routes desc, c.country
$$;
revoke all on function public.route_countries() from public;
grant execute on function public.route_countries() to anon, authenticated;

-- 4. Fill from what is indexed already, and schedule -------------------------------------------------------------

update public.explore_trips set built_at = built_at where facts ? 'route';
select public.explore_routes_rebuild();
select public.explore_route_countries_refresh();
analyze public.explore_trip_routes;
analyze public.explore_routes;

create extension if not exists pg_cron;

do $$
begin
  perform cron.unschedule(j) from unnest(array['explore-routes', 'explore-routes-nightly', 'explore-route-countries']) j
    where exists (select 1 from cron.job where jobname = j);
  -- Changed routes, every 2 minutes.
  perform cron.schedule('explore-routes', '*/2 * * * *', $job$select public.explore_routes_refresh(2000)$job$);
  -- Every route from scratch, nightly (04:30 UTC).
  perform cron.schedule('explore-routes-nightly', '30 4 * * *', $job$select public.explore_routes_rebuild()$job$);
  perform cron.schedule('explore-route-countries', '25 * * * *', $job$select public.explore_route_countries_refresh()$job$);
end;
$$;

notify pgrst, 'reload schema';
