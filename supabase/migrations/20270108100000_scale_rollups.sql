-- Scale step 1 (2026-12-16): keep running totals instead of recounting every row on every visit.
--
-- Timed on a local copy with 1M users, 3M trips, 24M plans, 5M follows / trip saves / hearts and 1M places:
--
--   popular_things            6 min 25 s  ->  content_signals is now a table, refreshed hourly (that refresh takes
--                                             about 30 s on 24M plans; make it incremental before ~100M)
--   thing_stats (place cards) 1 min 58 s  ->  plans carry their place key (itinerary_items.place_key), indexed
--   list_cities               35 s        ->  explore_cities, one row per city, refreshed for changed cities only
--   city_community_stats      14 s        ->  city_people_stats, refreshed every hour
--   explore_options           12 s        ->  explore_option_values (the 3,000 most used places per kind)
--   city_options              8 s         ->  reads explore_cities
--   search_trips              5-6 s       ->  sort columns copied onto explore_trips + one index per sort;
--                                             "total" stops counting at 1,000 (the app shows "1,000+")
--   city_trip_ids             2 s         ->  score + visible copied onto explore_trip_cities, indexed
--   hotels on airport/brand pages  4.5 min -> public_stays_named / public_flights_on (indexed, no per-row checks)
--
-- What each function returns is unchanged, so the app works before and after this file runs.
-- Background refreshes run in Supabase's own scheduler (pg_cron); nothing calls Vercel.
--
-- Safe to run more than once. On the live site (thousands of rows) it takes seconds.

-- 1. Discover → Trips: sort columns on the index ------------------------------------------------------------

alter table public.explore_trips
  add column if not exists visible boolean not null default false,
  add column if not exists featured boolean not null default false,
  add column if not exists score integer not null default 0,
  add column if not exists like_count integer not null default 0,
  add column if not exists copy_count integer not null default 0,
  add column if not exists owner_id uuid,
  add column if not exists created_at timestamptz;

alter table public.explore_trip_cities
  add column if not exists visible boolean not null default false,
  add column if not exists score integer not null default 0;

-- Whether a trip shows on Discover: public, not hidden by an admin, owner not suspended.
create or replace function public.trip_is_discoverable(p_visibility public.trip_visibility, p_hidden timestamptz, p_owner uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_visibility = 'public' and p_hidden is null
     and not exists (select 1 from public.user_suspensions s where s.user_id = p_owner)
$$;
revoke all on function public.trip_is_discoverable(public.trip_visibility, timestamptz, uuid) from public, anon, authenticated;

-- Every write to an index row copies the trip's current state onto it.
create or replace function public.explore_trips_fill() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  select tr.visibility, tr.hidden_at, tr.owner_id, tr.created_at, tr.like_count, tr.copy_count, tr.featured_at
    into t from public.trips tr where tr.id = new.trip_id;
  if found then
    new.visible := public.trip_is_discoverable(t.visibility, t.hidden_at, t.owner_id);
    new.featured := t.featured_at is not null;
    new.score := t.like_count + 3 * t.copy_count;
    new.like_count := t.like_count;
    new.copy_count := t.copy_count;
    new.owner_id := t.owner_id;
    new.created_at := t.created_at;
  end if;
  return new;
end;
$$;
drop trigger if exists explore_trips_fill on public.explore_trips;
create trigger explore_trips_fill before insert or update on public.explore_trips
  for each row execute function public.explore_trips_fill();

create or replace function public.explore_trip_cities_fill() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  select tr.visibility, tr.hidden_at, tr.owner_id, tr.like_count, tr.copy_count
    into t from public.trips tr where tr.id = new.trip_id;
  if found then
    new.visible := public.trip_is_discoverable(t.visibility, t.hidden_at, t.owner_id);
    new.score := t.like_count + 3 * t.copy_count;
  end if;
  return new;
end;
$$;
drop trigger if exists explore_trip_cities_fill on public.explore_trip_cities;
create trigger explore_trip_cities_fill before insert or update on public.explore_trip_cities
  for each row execute function public.explore_trip_cities_fill();

-- When a trip's visibility, saves, copies or featured flag change, its index rows follow.
create or replace function public.explore_trip_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.visibility, new.hidden_at, new.featured_at, new.like_count, new.copy_count, new.owner_id)
     is distinct from (old.visibility, old.hidden_at, old.featured_at, old.like_count, old.copy_count, old.owner_id) then
    update public.explore_trips set built_at = built_at where trip_id = new.id;
    update public.explore_trip_cities set counted = counted where trip_id = new.id;
  end if;
  return null;
end;
$$;
drop trigger if exists trips_explore_sync on public.trips;
create trigger trips_explore_sync after update on public.trips
  for each row execute function public.explore_trip_changed();

-- Suspending or restoring someone hides or shows all their trips.
create or replace function public.explore_owner_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare u uuid := coalesce(new.user_id, old.user_id);
begin
  update public.explore_trips set built_at = built_at where owner_id = u;
  update public.explore_trip_cities set counted = counted
    where trip_id in (select id from public.trips where owner_id = u);
  return null;
end;
$$;
drop trigger if exists user_suspensions_explore on public.user_suspensions;
create trigger user_suspensions_explore after insert or delete on public.user_suspensions
  for each row execute function public.explore_owner_changed();

-- Fill the new columns once (the triggers keep them right from now on).
update public.explore_trips set built_at = built_at where owner_id is null;
update public.explore_trip_cities c set counted = counted
  where c.score = 0 and not c.visible;

create index if not exists explore_trips_popular on public.explore_trips (featured desc, score desc, trip_id) where visible;
create index if not exists explore_trips_newest on public.explore_trips (created_at desc, score desc, trip_id) where visible;
create index if not exists explore_trips_copied on public.explore_trips (copy_count desc, score desc, trip_id) where visible;
create index if not exists explore_trips_saved on public.explore_trips (like_count desc, score desc, trip_id) where visible;
create index if not exists explore_trips_owner on public.explore_trips (owner_id, created_at desc) where visible;
create index if not exists explore_trips_month on public.explore_trips (trip_month) where visible;
create index if not exists explore_trips_length on public.explore_trips (trip_length) where visible;
create index if not exists explore_trips_budget on public.explore_trips (budget) where visible;
create index if not exists explore_trip_cities_city_score on public.explore_trip_cities (city_key, score desc, trip_id) where visible;
create index if not exists explore_trip_cities_slug_score on public.explore_trip_cities (city_slug, score desc, trip_id) where visible;

-- Same answers as before, but it only builds the filters that are in use, walks an index in the chosen order,
-- and stops counting matches at 1,000 (or just past the page asked for), returning one more than that so the
-- app can say "1,000+".
create or replace function public.search_trips(
  p_to_key text default null, p_to_words text[] default null, p_from_key text default null, p_from_text text default null,
  p_from_names text[] default null, p_lengths text[] default null, p_months text[] default null, p_styles text[] default null,
  p_budgets smallint[] default null, p_stops text[] default null, p_owners uuid[] default null, p_exclude_owner uuid default null,
  p_sort text default 'popular', p_limit integer default 30, p_offset integer default 0)
returns table(trip_id uuid, facts jsonb, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  lim int := least(greatest(p_limit, 1), 200);
  off int := greatest(p_offset, 0);
  cap int := greatest(1000, off + lim);
  pats text[] := case when p_to_words is not null then array(select '%' || w || '%' from unnest(p_to_words) w) end;
  w text := 'e.visible';
  o text;
begin
  if p_to_key is not null then
    w := w || ' and (e.place_keys @> array[$1]' || case when pats is not null then ' or e.words like all ($2)' else '' end || ')';
  elsif pats is not null then
    w := w || ' and e.words like all ($2)';
  end if;
  if p_from_key is not null then w := w || ' and e.from_keys @> array[$3]'; end if;
  if p_from_text is not null then w := w || ' and exists (select 1 from unnest(e.from_names) n where n like $4 || ''%'')'; end if;
  if p_from_names is not null then w := w || ' and e.from_names && $5'; end if;
  if p_lengths is not null then w := w || ' and e.trip_length = any ($6)'; end if;
  if p_months is not null then w := w || ' and e.trip_month = any ($7)'; end if;
  if p_styles is not null then w := w || ' and e.styles && $8'; end if;
  if p_budgets is not null then w := w || ' and e.budget = any ($9)'; end if;
  if p_stops is not null then w := w || ' and e.stops = any ($10)'; end if;
  -- A few people's trips: start from theirs (owner index), not from the whole sorted list.
  if p_owners is not null then w := w || ' and e.trip_id in (select x.trip_id from public.explore_trips x where x.visible and x.owner_id = any ($11) offset 0)'; end if;
  if p_exclude_owner is not null then w := w || ' and e.owner_id <> $12'; end if;
  o := case p_sort
    when 'newest' then 'e.created_at desc, e.score desc, e.trip_id'
    when 'copied' then 'e.copy_count desc, e.score desc, e.trip_id'
    when 'saved' then 'e.like_count desc, e.score desc, e.trip_id'
    else 'e.featured desc, e.score desc, e.trip_id'
  end;
  return query execute format($q$
    with page as (
      select e.trip_id, e.facts, row_number() over () as n
      from (select e.trip_id, e.facts from public.explore_trips e where %1$s order by %2$s limit $13 offset $14) e
    ),
    counted as (select count(*) as n from (select 1 from public.explore_trips e where %1$s limit $15) x)
    select p.trip_id, p.facts, c.n from page p, counted c order by p.n
  $q$, w, o)
  using p_to_key, pats, p_from_key, p_from_text, p_from_names, p_lengths, p_months, p_styles, p_budgets, p_stops,
        p_owners, p_exclude_owner, lim, off, cap + 1;
end;
$$;
revoke all on function public.search_trips(text, text[], text, text, text[], text[], text[], text[], smallint[], text[], uuid[], uuid, text, integer, integer) from public;
grant execute on function public.search_trips(text, text[], text, text, text[], text[], text[], text[], smallint[], text[], uuid[], uuid, text, integer, integer) to anon, authenticated;

create or replace function public.city_trip_ids(p_city text, p_limit integer default 300)
returns table(trip_id uuid, city_key text)
language sql stable security definer set search_path = '' as $$
  select x.trip_id, x.city_key from (
    (select c.trip_id, c.city_key, c.score from public.explore_trip_cities c
      where c.visible and c.city_key = lower(p_city)
      order by c.score desc, c.trip_id limit least(greatest(p_limit, 1), 1000))
    union all
    (select c.trip_id, c.city_key, c.score from public.explore_trip_cities c
      where c.visible and c.city_slug = lower(p_city) and c.city_key <> lower(p_city)
      order by c.score desc, c.trip_id limit least(greatest(p_limit, 1), 1000))
  ) x
  order by x.score desc, x.trip_id
  limit least(greatest(p_limit, 1), 1000)
$$;
revoke all on function public.city_trip_ids(text, integer) from public;
grant execute on function public.city_trip_ids(text, integer) to anon, authenticated;

-- 2. Discover → Cities: one row per city ---------------------------------------------------------------------

create table if not exists public.explore_cities (
  city_key text primary key,
  name text not null,
  country text,
  continent text,
  photo_url text,
  has_page boolean not null default true,
  trips integer not null default 0,
  things integer not null default 0,
  styles text[] not null default '{}',
  month_counts integer[] not null default '{}',
  -- Nights per trip as 21 points (every 5th percentile), so the app can still take a median or a range.
  nights integer[] not null default '{}',
  stay text,
  -- Lower case, no accents: name, country and continent, for the search box.
  search text not null default '',
  refreshed_at timestamptz not null default now()
);
create index if not exists explore_cities_rank on public.explore_cities (trips desc, things desc, city_key) where has_page;
create index if not exists explore_cities_search on public.explore_cities using gin (search extensions.gin_trgm_ops);
alter table public.explore_cities enable row level security;
revoke all on public.explore_cities from anon, authenticated;

-- Each city's things to do, once each (for "matches in this city" under a search).
create table if not exists public.explore_city_things (
  city_key text not null,
  k text not null,
  title text not null,
  loc text,
  search text not null default '',
  primary key (city_key, k)
);
create index if not exists explore_city_things_search on public.explore_city_things using gin (search extensions.gin_trgm_ops);
alter table public.explore_city_things enable row level security;
revoke all on public.explore_city_things from anon, authenticated;

-- Cities whose numbers need working out again.
create table if not exists public.explore_city_dirty (city_key text primary key, since timestamptz not null default now());
alter table public.explore_city_dirty enable row level security;
revoke all on public.explore_city_dirty from anon, authenticated;

create or replace function public.explore_city_mark() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    insert into public.explore_city_dirty (city_key) values (old.city_key) on conflict do nothing;
  end if;
  if tg_op in ('UPDATE', 'INSERT') then
    insert into public.explore_city_dirty (city_key) values (new.city_key) on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists explore_trip_cities_dirty on public.explore_trip_cities;
create trigger explore_trip_cities_dirty after insert or update or delete on public.explore_trip_cities
  for each row execute function public.explore_city_mark();

-- Works out the given cities again from explore_trip_cities (visible trips only).
create or replace function public.explore_cities_build(p_keys text[]) returns void
language sql security definer set search_path = '' as $$
  with rows as (
    select c.* from public.explore_trip_cities c where c.visible and c.city_key = any (p_keys)
  ),
  thing_rows as (
    select r.city_key, t ->> 'k' as k, max(t ->> 't') as title, max(t ->> 'l') as loc
    from rows r, jsonb_array_elements(r.things) t
    where coalesce(t ->> 'k', '') <> '' and coalesce(t ->> 't', '') <> ''
    group by 1, 2
  ),
  gone_things as (
    delete from public.explore_city_things x
    where x.city_key = any (p_keys)
      and not exists (select 1 from thing_rows t where t.city_key = x.city_key and t.k = x.k)
  ),
  put_things as (
    insert into public.explore_city_things as x (city_key, k, title, loc, search)
    select t.city_key, t.k, left(t.title, 200), left(t.loc, 200),
           lower(extensions.unaccent(concat_ws(' ', t.title, t.loc)))
    from thing_rows t
    on conflict (city_key, k) do update set title = excluded.title, loc = excluded.loc, search = excluded.search
      where (x.title, x.loc) is distinct from (excluded.title, excluded.loc)
  ),
  agg as (
    select r.city_key,
      mode() within group (order by r.name) as name,
      max(r.country) as country, max(r.continent) as continent,
      (array_agg(r.photo_url order by r.score desc, r.trip_id) filter (where r.photo_url is not null))[1] as photo_url,
      bool_or(r.has_page) as has_page,
      count(distinct r.trip_id) filter (where r.counted)::int as trips,
      array[
        count(*) filter (where r.trip_month = 0), count(*) filter (where r.trip_month = 1),
        count(*) filter (where r.trip_month = 2), count(*) filter (where r.trip_month = 3),
        count(*) filter (where r.trip_month = 4), count(*) filter (where r.trip_month = 5),
        count(*) filter (where r.trip_month = 6), count(*) filter (where r.trip_month = 7),
        count(*) filter (where r.trip_month = 8), count(*) filter (where r.trip_month = 9),
        count(*) filter (where r.trip_month = 10), count(*) filter (where r.trip_month = 11)
      ]::int[] as month_counts,
      (percentile_disc(array[0, .05, .1, .15, .2, .25, .3, .35, .4, .45, .5, .55, .6, .65, .7, .75, .8, .85, .9, .95, 1])
        within group (order by r.nights) filter (where r.nights is not null and r.nights > 0))::int[] as nights,
      percentile_disc(.5) within group (order by r.nights) filter (where r.nights is not null and r.nights > 0) as median
    from rows r
    group by r.city_key
  ),
  style_sets as (
    select r.city_key, array_agg(distinct s order by s) as styles from rows r, unnest(r.styles) s group by 1
  ),
  thing_counts as (select city_key, count(*)::int as n from thing_rows group by 1),
  gone as (
    delete from public.explore_cities x where x.city_key = any (p_keys) and not exists (select 1 from agg a where a.city_key = x.city_key)
  )
  insert into public.explore_cities as x (city_key, name, country, continent, photo_url, has_page, trips, things, styles, month_counts, nights, stay, search, refreshed_at)
  select a.city_key, a.name, a.country, a.continent, a.photo_url, a.has_page, a.trips, coalesce(tc.n, 0),
         coalesce(ss.styles, '{}'), a.month_counts, coalesce(a.nights, '{}'),
         case when a.median is null then null when a.median <= 3 then 'short' when a.median <= 6 then 'mid' else 'long' end,
         lower(extensions.unaccent(concat_ws(' ', a.name, a.country, a.continent))), now()
  from agg a
  left join thing_counts tc on tc.city_key = a.city_key
  left join style_sets ss on ss.city_key = a.city_key
  on conflict (city_key) do update set
    name = excluded.name, country = excluded.country, continent = excluded.continent, photo_url = excluded.photo_url,
    has_page = excluded.has_page, trips = excluded.trips, things = excluded.things, styles = excluded.styles,
    month_counts = excluded.month_counts, nights = excluded.nights, stay = excluded.stay, search = excluded.search,
    refreshed_at = now()
$$;
revoke all on function public.explore_cities_build(text[]) from public, anon, authenticated;

-- The scheduled job: up to p_limit changed cities at a time, oldest first.
create or replace function public.explore_cities_refresh(p_limit integer default 2000) returns integer
language plpgsql security definer set search_path = '' as $$
declare keys text[];
begin
  select array_agg(city_key) into keys from (
    select d.city_key from public.explore_city_dirty d order by d.since limit p_limit for update skip locked
  ) s;
  if keys is null then return 0; end if;
  delete from public.explore_city_dirty where city_key = any (keys);
  perform public.explore_cities_build(keys);
  return cardinality(keys);
end;
$$;
revoke all on function public.explore_cities_refresh(integer) from public, anon, authenticated;

-- Everything, from scratch (first run, and nightly to catch anything missed).
create or replace function public.explore_cities_rebuild() returns integer
language plpgsql security definer set search_path = '' as $$
declare n int := 0; batch text[];
begin
  insert into public.explore_city_dirty (city_key)
  select distinct city_key from public.explore_trip_cities
  union select city_key from public.explore_cities
  on conflict do nothing;
  loop
    select array_agg(city_key) into batch from (select city_key from public.explore_city_dirty order by city_key limit 1000) s;
    exit when batch is null;
    delete from public.explore_city_dirty where city_key = any (batch);
    perform public.explore_cities_build(batch);
    n := n + cardinality(batch);
  end loop;
  return n;
end;
$$;
revoke all on function public.explore_cities_rebuild() from public, anon, authenticated;

select public.explore_cities_rebuild();
analyze public.explore_cities;
analyze public.explore_city_things;
analyze public.explore_trips;
analyze public.explore_trip_cities;

create or replace function public.list_cities(
  p_words text[] default null, p_continents text[] default null, p_countries text[] default null, p_styles text[] default null,
  p_stays text[] default null, p_months smallint[] default null, p_keys text[] default null, p_min_things integer default 0,
  p_sort text default 'popular', p_limit integer default 30, p_offset integer default 0)
returns table(city_key text, name text, country text, continent text, photo_url text, trips bigint, things bigint, styles text[],
              month_counts integer[], nights integer[], hits text[], total bigint)
language sql stable security definer set search_path = '' as $$
  with pats as (select array(select '%' || w || '%' from unnest(p_words) w) as p),
  base as (
    select c.*, (p_words is null or c.search like all ((select p from pats)::text[])) as name_hit
    from public.explore_cities c
    where c.has_page
      and (p_keys is null or c.city_key = any (p_keys))
      and (p_continents is null or c.continent = any (p_continents))
      and (p_countries is null or c.country = any (p_countries))
      and (p_styles is null or c.styles && p_styles)
      and (p_stays is null or c.stay = any (p_stays))
      and (p_months is null or exists (select 1 from unnest(p_months) m where c.month_counts[m + 1] > 0))
      and c.things >= greatest(p_min_things, 1)
  ),
  -- Cities whose name has some of the words ("paris museum"): the rest of the words may be in a thing to do.
  part_named as (
    select b.city_key, b.search from base b
    where p_words is not null and not b.name_hit and b.search like any ((select p from pats)::text[])
  ),
  -- Cities with a thing to do matching every word (a trigram index finds those), or the rest of them.
  thing_hits as (
    select t.city_key from public.explore_city_things t
    where p_words is not null and t.search like all ((select p from pats)::text[])
    union
    select t.city_key from part_named pn
    join public.explore_city_things t on t.city_key = pn.city_key
    where (t.search || ' ' || pn.search) like all ((select p from pats)::text[])
  ),
  found as (
    select b.* from base b
    where b.name_hit or (p_words is not null and b.city_key in (select city_key from thing_hits))
  )
  select f.city_key, f.name, f.country, f.continent, f.photo_url, f.trips::bigint, f.things::bigint, f.styles, f.month_counts, f.nights,
    case when f.name_hit then '{}'::text[] else array(
      select t.title from public.explore_city_things t
      where t.city_key = f.city_key
        and (t.search || ' ' || f.search) like all ((select p from pats)::text[])
      order by t.title limit 3)
    end,
    count(*) over ()
  from found f
  order by
    case when p_sort = 'az' then f.name end,
    case when p_sort = 'things' then f.things end desc,
    f.trips desc, f.things desc, f.city_key
  limit least(greatest(p_limit, 1), 500) offset greatest(p_offset, 0)
$$;
revoke all on function public.list_cities(text[], text[], text[], text[], text[], smallint[], text[], integer, text, integer, integer) from public;
grant execute on function public.list_cities(text[], text[], text[], text[], text[], smallint[], text[], integer, text, integer, integer) to anon, authenticated;

create or replace function public.city_options()
returns table(continent text, country text)
language sql stable security definer set search_path = '' as $$
  select distinct c.continent, c.country from public.explore_cities c
  where c.has_page and c.country is not null and c.things > 0
  order by 1, 2
$$;
revoke all on function public.city_options() from public;
grant execute on function public.city_options() to anon, authenticated;

-- 3. Discover filter choices ---------------------------------------------------------------------------------

create table if not exists public.explore_option_values (
  kind text not null check (kind in ('month', 'style', 'length', 'budget', 'stops', 'from', 'place')),
  value text not null,
  trips integer not null default 0,
  primary key (kind, value)
);
alter table public.explore_option_values enable row level security;
revoke all on public.explore_option_values from anon, authenticated;

create or replace function public.explore_options_refresh() returns void
language plpgsql security definer set search_path = '' as $$
begin
  create temp table if not exists fresh_options (kind text, value text, trips int) on commit drop;
  truncate fresh_options;
  insert into fresh_options
  select 'month', trip_month, count(*) from public.explore_trips where visible and trip_month is not null group by 2
  union all select 'length', trip_length, count(*) from public.explore_trips where visible and trip_length is not null group by 2
  union all select 'budget', budget::text, count(*) from public.explore_trips where visible and budget is not null group by 2
  union all select 'stops', stops, count(*) from public.explore_trips where visible and stops is not null group by 2
  union all select 'style', s, count(*) from public.explore_trips e, unnest(e.styles) s where e.visible group by 2
  -- Places only rank search suggestions, so the most used 3,000 of each are plenty.
  union all (select 'from', k, count(*) from public.explore_trips e, unnest(e.from_keys) k where e.visible group by 2 order by 3 desc limit 3000)
  union all (select 'place', k, count(*) from public.explore_trips e, unnest(e.place_keys) k where e.visible group by 2 order by 3 desc limit 3000);
  delete from public.explore_option_values o where not exists (select 1 from fresh_options f where f.kind = o.kind and f.value = o.value);
  insert into public.explore_option_values as o (kind, value, trips) select kind, value, trips from fresh_options
  on conflict (kind, value) do update set trips = excluded.trips where o.trips <> excluded.trips;
end;
$$;
revoke all on function public.explore_options_refresh() from public, anon, authenticated;
select public.explore_options_refresh();
analyze public.explore_option_values;

create or replace function public.explore_options()
returns table(months text[], styles text[], lengths text[], budgets smallint[], stops text[], from_keys text[], place_keys text[])
language sql stable security definer set search_path = '' as $$
  select
    array(select value from public.explore_option_values where kind = 'month'),
    array(select value from public.explore_option_values where kind = 'style'),
    array(select value from public.explore_option_values where kind = 'length'),
    array(select value::smallint from public.explore_option_values where kind = 'budget'),
    array(select value from public.explore_option_values where kind = 'stops'),
    array(select value from public.explore_option_values where kind = 'from' order by trips desc),
    array(select value from public.explore_option_values where kind = 'place' order by trips desc)
$$;
revoke all on function public.explore_options() from public;
grant execute on function public.explore_options() to anon, authenticated;

-- 4. City pages: "N travellers have been" ---------------------------------------------------------------------

create table if not exists public.city_people_stats (
  city_key text primary key,
  visited integer not null default 0,
  planning integer not null default 0,
  visit_rank integer,
  refreshed_at timestamptz not null default now()
);
alter table public.city_people_stats enable row level security;
revoke all on public.city_people_stats from anon, authenticated;

create or replace function public.city_people_stats_refresh() returns void
language plpgsql security definer set search_path = '' as $$
begin
  create temp table if not exists fresh_city_people (city_key text, visited int, planning int, visit_rank int) on commit drop;
  truncate fresh_city_people;
  insert into fresh_city_people
  with live as (
    select t.id, t.owner_id, t.start_date, coalesce(t.end_date, t.start_date) as end_date
    from public.trips t
    where t.hidden_at is null and t.start_date is not null
      and not exists (select 1 from public.user_suspensions s where s.user_id = t.owner_id)
  ),
  people as (
    select l.id as trip_id, l.owner_id as user_id, l.start_date, l.end_date from live l
    union
    select l.id, m.user_id, l.start_date, l.end_date
    from live l join public.trip_members m on m.trip_id = l.id and m.rsvp = 'going'
  ),
  per_city as (
    select c.city_key,
      count(distinct p.user_id) filter (where p.end_date < current_date)::int as visited,
      count(distinct p.user_id) filter (where p.start_date > current_date)::int as planning
    from public.explore_trip_cities c
    join people p on p.trip_id = c.trip_id
    where c.counted
    group by c.city_key
  )
  select city_key, visited, planning, rank() over (order by visited desc)::int from per_city;
  delete from public.city_people_stats s where not exists (select 1 from fresh_city_people f where f.city_key = s.city_key);
  insert into public.city_people_stats as s (city_key, visited, planning, visit_rank, refreshed_at)
  select city_key, visited, planning, visit_rank, now() from fresh_city_people
  on conflict (city_key) do update set visited = excluded.visited, planning = excluded.planning,
    visit_rank = excluded.visit_rank, refreshed_at = now()
    where (s.visited, s.planning, s.visit_rank) is distinct from (excluded.visited, excluded.planning, excluded.visit_rank);
end;
$$;
revoke all on function public.city_people_stats_refresh() from public, anon, authenticated;
select public.city_people_stats_refresh();
analyze public.city_people_stats;

-- Locals: people whose home town is this city (an index instead of reading every profile).
create index if not exists profiles_home_town on public.profiles (lower(btrim(split_part(home_city, ',', 1))))
  where home_city is not null;

create or replace function public.city_community_stats(p_city text)
returns table(visited integer, planning integer, locals integer, visit_rank integer)
language sql stable security definer set search_path = '' as $$
  with here as (
    select s.visited, s.planning, s.visit_rank from public.city_people_stats s where s.city_key = lower(btrim(p_city))
  ),
  home as (
    select count(*)::int as n
    from public.profiles pr
    where lower(btrim(split_part(pr.home_city, ',', 1))) = lower(btrim(p_city))
      and pr.home_city is not null
      and not exists (select 1 from public.user_suspensions s where s.user_id = pr.id)
  )
  select
    case when coalesce((select visited from here), 0) >= 10 then (select visited from here) end,
    case when coalesce((select planning from here), 0) >= 10 then (select planning from here) end,
    case when (select n from home) >= 10 then (select n from home) end,
    case when coalesce((select visited from here), 0) >= 10 then (select visit_rank from here) end
$$;
revoke all on function public.city_community_stats(text) from public;
grant execute on function public.city_community_stats(text) to anon, authenticated;

-- 5. Saves, trips and votes per place, lounge, city, list... (content_signals) --------------------------------

-- Each plan carries the key of the place it's at, worked out once when it's saved.
alter table public.itinerary_items add column if not exists place_key text generated always as (
  case when category in ('stay', 'activity') and coalesce(details ->> 'idea', 'false') <> 'true' then
    coalesce(public.place_city_key(details ->> 'location'), 'anywhere') || '/' ||
      public.place_slug(coalesce(nullif(trim(details ->> 'placeName'), ''), title))
  end) stored;
create index if not exists itinerary_items_place_trip on public.itinerary_items (place_key, trip_id) where place_key is not null;

-- The live count (slow on a big database: only the scheduled refresh reads it).
drop view if exists public.content_signals_live;
create view public.content_signals_live as
with
  heart_rows as (
    select h.kind, h.key, h.user_id, h.name as public_name from public.hearts h
    union all
    select 'place', i.place_key, l.owner_id, case when l.visibility = 'public' then i.name end
    from public.list_items i join public.lists l on l.id = i.list_id
  ),
  hearts as (
    select kind, key, count(distinct user_id)::integer as hearts, max(public_name) as name
    from heart_rows group by kind, key
  ),
  -- Trips that include each place, lounge and city (private trips counted, never named). Each kind is counted
  -- on its own, straight off an index: one big list of (kind, key, trip) to sort took minutes on 24M plans.
  -- A city counts the trips whose index rows go there (explore_trip_cities: one row per trip and city, private
  -- trips included), which is already one row per trip.
  trips_in as (
    select 'place'::text as kind, i.place_key as key, count(distinct i.trip_id)::integer as trips
    from public.itinerary_items i where i.place_key is not null group by i.place_key
    union all
    select 'lounge', i.details ->> 'loungeId', count(distinct i.trip_id)::integer
    from public.itinerary_items i where i.details ? 'loungeId' group by 2
    union all
    select 'city', c.city_key, count(*)::integer
    from public.explore_trip_cities c where c.counted group by c.city_key
  ),
  votes as (
    select 'place'::text as kind, r.city_key || '/' || r.slug as key,
           count(*) filter (where r.vote = 1)::integer as ups, count(*) filter (where r.vote = -1)::integer as downs
    from public.place_reviews r where r.vote is not null and public.votes_count_for(r.user_id) group by 2
    union all
    select 'lounge', r.lounge_id,
           count(*) filter (where r.vote = 1)::integer, count(*) filter (where r.vote = -1)::integer
    from public.lounge_reviews r where r.vote is not null and public.votes_count_for(r.user_id) group by 2
    union all
    select v.kind, v.key,
           count(*) filter (where v.vote = 1)::integer, count(*) filter (where v.vote = -1)::integer
    from public.content_votes v where v.vote is not null and public.votes_count_for(v.user_id) group by 1, 2
  ),
  things as (
    select kind, key from hearts
    union select kind, key from trips_in
    union select kind, key from votes
  )
select x.kind, x.key, h.name,
       coalesce(h.hearts, 0) as hearts, coalesce(t.trips, 0) as trips,
       coalesce(v.ups, 0) as ups, coalesce(v.downs, 0) as downs, 0 as copies,
       3 * coalesce(h.hearts, 0) + 4 * coalesce(t.trips, 0) + 2 * coalesce(v.ups, 0) - 2 * coalesce(v.downs, 0) as score
from things x
left join hearts h on h.kind = x.kind and h.key = x.key
left join trips_in t on t.kind = x.kind and t.key = x.key
left join votes v on v.kind = x.kind and v.key = x.key
union all
-- Trips: saves and copies are already counted on the trip.
select 'trip', t.id::text, t.title, t.like_count, 0, 0, 0, t.copy_count, 3 * t.like_count + 4 * t.copy_count
from public.trips t where t.like_count + t.copy_count > 0;
revoke all on public.content_signals_live from public, anon, authenticated;

create table if not exists public.content_signal_totals (
  kind text not null,
  key text not null,
  name text,
  hearts integer not null default 0,
  trips integer not null default 0,
  ups integer not null default 0,
  downs integer not null default 0,
  copies integer not null default 0,
  score integer not null default 0,
  primary key (kind, key)
);
create index if not exists content_signal_totals_rank on public.content_signal_totals (kind, score desc, hearts desc, key) where score > 0;
alter table public.content_signal_totals enable row level security;
revoke all on public.content_signal_totals from anon, authenticated;

create or replace function public.content_signals_refresh() returns void
language plpgsql security definer set search_path = '' as $$
begin
  create temp table if not exists fresh_signals (like public.content_signal_totals) on commit drop;
  truncate fresh_signals;
  insert into fresh_signals select kind, key, name, hearts, trips, ups, downs, copies, score
    from public.content_signals_live where key is not null;
  create index if not exists fresh_signals_key on fresh_signals (kind, key);
  delete from public.content_signal_totals s
    where not exists (select 1 from fresh_signals f where f.kind = s.kind and f.key = s.key);
  insert into public.content_signal_totals as s select * from fresh_signals
  on conflict (kind, key) do update set name = excluded.name, hearts = excluded.hearts, trips = excluded.trips,
    ups = excluded.ups, downs = excluded.downs, copies = excluded.copies, score = excluded.score
    where (s.name, s.hearts, s.trips, s.ups, s.downs, s.copies, s.score)
      is distinct from (excluded.name, excluded.hearts, excluded.trips, excluded.ups, excluded.downs, excluded.copies, excluded.score);
end;
$$;
revoke all on function public.content_signals_refresh() from public, anon, authenticated;

-- Everything that read the view (popular_things, AI picks, place candidates) now reads the stored totals.
create or replace view public.content_signals as
  select kind, key, name, hearts, trips, ups, downs, copies, score from public.content_signal_totals;
revoke all on public.content_signals from public, anon, authenticated;

select public.content_signals_refresh();
analyze public.content_signal_totals;
analyze public.itinerary_items;

-- Most popular of a kind, best first: walks the stored totals in score order and stops at the limit. Lists and
-- trips are looked up one by one (by id) instead of joined against every list and trip.
create or replace function public.popular_things(p_kind text, p_limit integer default 50)
returns table(key text, name text, hearts integer, trips integer, ups integer, downs integer, copies integer, score integer)
language sql stable security definer set search_path = '' as $$
  select s.key, coalesce(s.name, l.title, t.title) as name, s.hearts, s.trips, s.ups, s.downs, s.copies, s.score
  from public.content_signal_totals s
  left join lateral (
    select x.title, x.visibility from public.lists x
    where s.kind = 'list' and x.id = (case when s.key ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then s.key::uuid end)
  ) l on true
  left join lateral (
    select x.title, x.visibility, x.hidden_at from public.trips x
    where s.kind in ('trip', 'day')
      and x.id = (case when (case when s.kind = 'trip' then s.key else split_part(s.key, '~', 2) end) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                       then (case when s.kind = 'trip' then s.key else split_part(s.key, '~', 2) end)::uuid end)
  ) t on true
  where s.kind = p_kind
    and s.score > 0
    -- Lists: public ones only. Trips and their days: public, unhidden ones only.
    and (s.kind <> 'list' or l.visibility = 'public')
    and (s.kind not in ('trip', 'day') or (t.visibility = 'public' and t.hidden_at is null))
    -- Places: only under a name someone saw on a public page.
    and (s.kind <> 'place' or s.name is not null)
  order by s.score desc, s.hearts desc, s.key
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
$$;
revoke all on function public.popular_things(text, integer) from public;
grant execute on function public.popular_things(text, integer) to anon, authenticated;

-- Place cards: trips per place by index (the count shown on cards stays live).
create or replace function public.thing_stats(p_kind text, p_keys text[])
returns table(key text, hearts integer, trips integer, rating numeric, ratings integer, ups integer, downs integer)
language plpgsql stable security definer set search_path = '' as $_$
declare
  keys text[] := p_keys[1:300];
  trips_q text := 'select null::text as key, 0 as n where false';
  reviews_q text := 'select null::text as key, null::numeric as avg, 0 as n, 0 as up, 0 as down where false';
  hearts_q text := $q$select h.key, count(*)::integer as n from public.hearts h where h.kind = $2 and h.key = any($1) group by h.key$q$;
begin
  if p_kind not in ('place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide', 'event', 'country') or keys is null then
    return;
  end if;

  if p_kind = 'place' then
    hearts_q := $q$
      select u.key, count(distinct u.user_id)::integer as n
      from (
        select h.key, h.user_id from public.hearts h where h.kind = 'place' and h.key = any($1)
        union
        select i.place_key, l.owner_id from public.list_items i join public.lists l on l.id = i.list_id where i.place_key = any($1)
      ) u
      group by u.key $q$;
    trips_q := $q$
      select i.place_key as key, count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.place_key = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.city_key || '/' || r.slug as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.place_reviews r
      where (r.city_key || '/' || r.slug) = any($1) and (r.vote is null or public.votes_count_for(r.user_id))
      group by 1 $q$;
  elsif p_kind in ('area', 'city', 'experience', 'country') then
    reviews_q := $q$
      select v.key, null::numeric as avg, 0 as n,
             count(*) filter (where v.vote = 1)::integer as up, count(*) filter (where v.vote = -1)::integer as down
      from public.content_votes v
      where v.kind = $2 and v.key = any($1) and v.vote is not null and public.votes_count_for(v.user_id)
      group by 1 $q$;
  elsif p_kind = 'lounge' then
    trips_q := $q$
      select i.details ->> 'loungeId' as key, count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.details ? 'loungeId' and (i.details ->> 'loungeId') = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.lounge_id as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.lounge_reviews r
      where r.lounge_id = any($1) and (r.vote is null or public.votes_count_for(r.user_id))
      group by 1 $q$;
  end if;

  return query execute format($q$
    with k as (select distinct x as key from unnest($1) as x where x is not null),
         h as (%s),
         t as (%s),
         r as (%s)
    select k.key, coalesce(h.n, 0), coalesce(t.n, 0), r.avg, coalesce(r.n, 0), coalesce(r.up, 0), coalesce(r.down, 0)
    from k left join h on h.key = k.key left join t on t.key = k.key left join r on r.key = k.key
  $q$, hearts_q, trips_q, reviews_q) using keys, p_kind;
end;
$_$;
revoke all on function public.thing_stats(text, text[]) from public;
grant execute on function public.thing_stats(text, text[]) to anon, authenticated;

-- 6. Hotels on airport / hotel brand pages, flights on airline pages ----------------------------------------
-- Before: a text search over every plan, with the trip-visibility check run on each one first.

create index if not exists itinerary_items_stay_title on public.itinerary_items using gin (lower(title) extensions.gin_trgm_ops)
  where category = 'stay';
create index if not exists itinerary_items_flight_number on public.itinerary_items (upper(details ->> 'flightNumber') text_pattern_ops)
  where category = 'travel' and subtype = 'flight';
create index if not exists itinerary_items_flight_airline on public.itinerary_items (lower(details ->> 'airline') text_pattern_ops)
  where category = 'travel' and subtype = 'flight';

-- Stays in public trips whose name has any of these words (most liked trips first). Callers check each one.
create or replace function public.public_stays_named(p_words text[], p_limit integer default 1000)
returns setof public.itinerary_items
language sql stable security definer set search_path = '' as $$
  select i.* from public.itinerary_items i
  join public.trips t on t.id = i.trip_id
  where i.category = 'stay'
    and lower(i.title) like any (array(select '%' || lower(w) || '%' from unnest(p_words[1:20]) w where length(trim(w)) >= 2))
    and t.visibility = 'public' and t.hidden_at is null
    and not exists (select 1 from public.user_suspensions s where s.user_id = t.owner_id)
  limit least(greatest(p_limit, 1), 1000)
$$;
revoke all on function public.public_stays_named(text[], integer) from public;
grant execute on function public.public_stays_named(text[], integer) to anon, authenticated;

-- Flights in public trips whose number starts with the airline's code or whose airline starts with its first word.
create or replace function public.public_flights_on(p_code text, p_first_word text, p_limit integer default 1000)
returns setof public.itinerary_items
language plpgsql stable security definer set search_path = '' as $$
begin
  -- The patterns go in as text, so the indexes can be used for "starts with".
  return query execute format($q$
    select i.* from public.itinerary_items i
    join public.trips t on t.id = i.trip_id
    where i.category = 'travel' and i.subtype = 'flight'
      and (upper(i.details ->> 'flightNumber') like %L or lower(i.details ->> 'airline') like %L)
      and t.visibility = 'public' and t.hidden_at is null
      and not exists (select 1 from public.user_suspensions s where s.user_id = t.owner_id)
    limit %s
  $q$,
    replace(replace(upper(left(coalesce(p_code, ''), 3)), '%', ''), '_', '\_') || '%',
    replace(replace(lower(left(coalesce(p_first_word, ''), 40)), '%', ''), '_', '\_') || '%',
    least(greatest(coalesce(p_limit, 1000), 1), 1000));
end;
$$;
revoke all on function public.public_flights_on(text, text, integer) from public;
grant execute on function public.public_flights_on(text, text, integer) to anon, authenticated;

-- 7. Schedules -----------------------------------------------------------------------------------------------

create extension if not exists pg_cron;

do $$
begin
  perform cron.unschedule(j) from unnest(array['explore-cities', 'explore-cities-nightly', 'explore-options', 'content-signals', 'city-people-stats']) j
    where exists (select 1 from cron.job where jobname = j);
  -- Changed cities, every 2 minutes.
  perform cron.schedule('explore-cities', '*/2 * * * *', $job$select public.explore_cities_refresh(2000)$job$);
  -- Every city from scratch, nightly (04:10 UTC).
  perform cron.schedule('explore-cities-nightly', '10 4 * * *', $job$select public.explore_cities_rebuild()$job$);
  perform cron.schedule('explore-options', '*/15 * * * *', $job$select public.explore_options_refresh()$job$);
  -- Hourly: about a minute of work on 24M plans (see the note at the top of the file).
  perform cron.schedule('content-signals', '40 * * * *', $job$select public.content_signals_refresh()$job$);
  perform cron.schedule('city-people-stats', '20 * * * *', $job$select public.city_people_stats_refresh()$job$);
end;
$$;

notify pgrst, 'reload schema';
