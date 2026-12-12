-- Getmethere.travel: a search index for Explore, so it never has to download every public trip.
-- Paste into the Supabase SQL Editor and click Run (choose "Run without RLS" if asked: no new table
-- is readable directly, they're only read through the functions below). Safe to run more than once.
--
-- How it works
-- * explore_trips: one row per trip with what Explore filters on (where it leaves from, where it
--   goes, month, length, style, budget, stops, its words). Worked out by the app's own code
--   (src/lib/explore.ts tripFacts) whenever a planner saves the trip, and stored here.
-- * explore_trip_cities: one row per trip per city it stays or does things in, with that trip's
--   nights, month, styles and things to do there (src/lib/discover.ts buildCities on that one trip).
-- * Only planners of a trip can store its rows (save_explore_facts). Admins can rebuild every trip
--   from Admin → Explore index. Changing a trip or its plans marks its rows stale until then.
-- * Visitors read through search_trips, list_cities and city_trip_ids, which only ever return
--   trips anyone may see (public, not hidden, owner not suspended).

create extension if not exists pg_trgm with schema extensions;

-- 1. Tables --------------------------------------------------------------------------------------

create table if not exists public.explore_trips (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  facts jsonb not null check (jsonb_typeof(facts) = 'object' and pg_column_size(facts) <= 20000),
  from_keys text[] not null default '{}',
  from_names text[] not null default '{}',
  place_keys text[] not null default '{}',
  trip_length text,
  trip_month text,
  styles text[] not null default '{}',
  budget smallint,
  stops text,
  words text not null default '' check (char_length(words) <= 20000),
  version smallint not null default 1,
  stale boolean not null default false,
  built_at timestamptz not null default now()
);

create index if not exists explore_trips_from_idx on public.explore_trips using gin (from_keys);
create index if not exists explore_trips_places_idx on public.explore_trips using gin (place_keys);
create index if not exists explore_trips_styles_idx on public.explore_trips using gin (styles);
create index if not exists explore_trips_words_idx on public.explore_trips using gin (words extensions.gin_trgm_ops);
create index if not exists explore_trips_stale_idx on public.explore_trips (trip_id) where stale;

create table if not exists public.explore_trip_cities (
  trip_id uuid not null references public.trips (id) on delete cascade,
  city_key text not null check (char_length(city_key) between 1 and 80),
  city_slug text not null check (char_length(city_slug) between 1 and 240),
  name text not null check (char_length(name) between 1 and 80),
  country text,
  continent text,
  photo_url text check (char_length(photo_url) <= 800),
  -- Whether this trip counts towards the city's trips (it slept or did something here on a day).
  counted boolean not null default true,
  -- Whether the city gets a page from this trip alone (it slept here, or did something here).
  has_page boolean not null default true,
  nights smallint,
  trip_month smallint check (trip_month between 0 and 11),
  styles text[] not null default '{}',
  -- Things to do and day trips here: [{"k": place id, "t": title, "l": where}]
  things jsonb not null default '[]' check (jsonb_typeof(things) = 'array' and pg_column_size(things) <= 30000),
  primary key (trip_id, city_key)
);

create index if not exists explore_trip_cities_city_idx on public.explore_trip_cities (city_key);
create index if not exists explore_trip_cities_slug_idx on public.explore_trip_cities (city_slug);

alter table public.explore_trips enable row level security;
alter table public.explore_trip_cities enable row level security;
-- No policies and no grants: only the functions below read or write these tables.
revoke all on public.explore_trips, public.explore_trip_cities from anon, authenticated;

-- 2. Mark rows stale when a trip or its plans change -----------------------------------------------

create or replace function public.explore_mark_stale() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.explore_trips set stale = true
  where trip_id = case when tg_op = 'DELETE' then old.trip_id else new.trip_id end and not stale;
  return null;
end;
$$;

create or replace function public.explore_mark_trip_stale() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Only changes that alter what Explore shows; like and copy counts are read live.
  if (new.title, new.start_date, new.end_date) is distinct from (old.title, old.start_date, old.end_date) then
    update public.explore_trips set stale = true where trip_id = new.id and not stale;
  end if;
  return null;
end;
$$;

drop trigger if exists itinerary_items_explore_stale on public.itinerary_items;
create trigger itinerary_items_explore_stale after insert or update or delete on public.itinerary_items
  for each row execute function public.explore_mark_stale();

drop trigger if exists trips_explore_stale on public.trips;
create trigger trips_explore_stale after update on public.trips
  for each row execute function public.explore_mark_trip_stale();

-- 3. Saving a trip's rows ------------------------------------------------------------------------

-- p_facts: TripFacts from the app, plus "fromNames" (lower-case). p_cities: one object per city.
create or replace function public.save_explore_facts(p_trip uuid, p_version smallint, p_facts jsonb, p_cities jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  arr text[];
begin
  if auth.uid() is null or not (public.can_edit_trip(p_trip) or public.is_admin()) then
    raise exception 'Only the trip''s planners can do that.';
  end if;
  if jsonb_typeof(p_facts) <> 'object' or jsonb_typeof(p_cities) <> 'array' or jsonb_array_length(p_cities) > 60 then
    raise exception 'Bad Explore facts.';
  end if;

  insert into public.explore_trips as e (trip_id, facts, from_keys, from_names, place_keys, trip_length, trip_month, styles, budget, stops, words, version, stale, built_at)
  values (
    p_trip,
    p_facts - 'text' - 'fromNames',
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'fromKeys')), '{}'),
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'fromNames')), '{}'),
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'placeKeys')), '{}'),
    p_facts ->> 'length',
    p_facts ->> 'month',
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'styles')), '{}'),
    (p_facts ->> 'budget')::smallint,
    p_facts ->> 'stops',
    left(coalesce(p_facts ->> 'text', ''), 20000),
    p_version, false, now()
  )
  on conflict (trip_id) do update set
    facts = excluded.facts, from_keys = excluded.from_keys, from_names = excluded.from_names,
    place_keys = excluded.place_keys, trip_length = excluded.trip_length, trip_month = excluded.trip_month,
    styles = excluded.styles, budget = excluded.budget, stops = excluded.stops, words = excluded.words,
    version = excluded.version, stale = false, built_at = now();

  delete from public.explore_trip_cities where trip_id = p_trip;
  insert into public.explore_trip_cities (trip_id, city_key, city_slug, name, country, continent, photo_url, counted, has_page, nights, trip_month, styles, things)
  select p_trip, left(c ->> 'key', 80), left(c ->> 'slug', 240), left(c ->> 'name', 80), c ->> 'country', c ->> 'continent',
         nullif(left(c ->> 'photoUrl', 800), ''), coalesce((c ->> 'counted')::boolean, true), coalesce((c ->> 'hasPage')::boolean, true), (c ->> 'nights')::smallint, (c ->> 'month')::smallint,
         coalesce(array(select jsonb_array_elements_text(c -> 'styles')), '{}'), coalesce(c -> 'things', '[]')
  from jsonb_array_elements(p_cities) c
  where coalesce(c ->> 'key', '') <> ''
  on conflict (trip_id, city_key) do nothing;
end;
$$;

-- 4. Reading ---------------------------------------------------------------------------------------

-- Trips anyone may see in Explore.
create or replace function public.explore_visible_trips() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.id from public.trips t
  where t.visibility = 'public' and t.hidden_at is null
    and t.owner_id not in (select s.user_id from public.user_suspensions s)
$$;
revoke all on function public.explore_visible_trips() from public, anon, authenticated;

-- Explore → Trips. Each filter is optional; lists match any of their values. Returns one page,
-- with the total in every row, and each trip's facts.
create or replace function public.search_trips(
  p_to_key text default null,       -- a place we know: 'c:lisbon', 'n:portugal', 'k:europe'...
  p_to_words text[] default null,   -- otherwise words that must all be in the trip (lower case, no accents)
  p_from_key text default null,
  p_from_text text default null,    -- a starting place we don't know: matches the start of its name
  p_from_names text[] default null, -- home and nearby places (lower case), for Home's "Leaving from near you"
  p_lengths text[] default null,
  p_months text[] default null,
  p_styles text[] default null,
  p_budgets smallint[] default null,
  p_stops text[] default null,
  p_owners uuid[] default null,
  p_exclude_owner uuid default null,
  p_sort text default 'popular',
  p_limit int default 30,
  p_offset int default 0
) returns table (trip_id uuid, facts jsonb, total bigint)
language sql stable security definer set search_path = '' as $$
  with hits as (
    select e.trip_id, e.facts, t.featured_at, t.like_count, t.copy_count, t.created_at
    from public.explore_trips e
    join public.trips t on t.id = e.trip_id
    where t.visibility = 'public' and t.hidden_at is null
      and t.owner_id not in (select s.user_id from public.user_suspensions s)
      -- A known place matches by key or by its name in the words; anything else needs all its words.
      and case
        when p_to_key is not null then e.place_keys @> array[p_to_key]
          or (p_to_words is not null and e.words like all (array(select '%' || w || '%' from unnest(p_to_words) w)))
        when p_to_words is not null then e.words like all (array(select '%' || w || '%' from unnest(p_to_words) w))
        else true
      end
      and (p_from_key is null or e.from_keys @> array[p_from_key])
      and (p_from_text is null or exists (select 1 from unnest(e.from_names) n where n like p_from_text || '%'))
      and (p_from_names is null or e.from_names && p_from_names)
      and (p_lengths is null or e.trip_length = any (p_lengths))
      and (p_months is null or e.trip_month = any (p_months))
      and (p_styles is null or e.styles && p_styles)
      and (p_budgets is null or e.budget = any (p_budgets))
      and (p_stops is null or e.stops = any (p_stops))
      and (p_owners is null or t.owner_id = any (p_owners))
      and (p_exclude_owner is null or t.owner_id <> p_exclude_owner)
  )
  select h.trip_id, h.facts, count(*) over () as total
  from hits h
  order by
    case when p_sort = 'popular' then h.featured_at is null end,
    case when p_sort = 'newest' then h.created_at end desc,
    case when p_sort = 'copied' then h.copy_count end desc,
    h.like_count + 3 * h.copy_count desc, h.trip_id
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
$$;

-- Which filter values occur at all, and every place key, for the search boxes.
create or replace function public.explore_options()
returns table (months text[], styles text[], lengths text[], budgets smallint[], stops text[], from_keys text[], place_keys text[])
language sql stable security definer set search_path = '' as $$
  with e as (
    select e.* from public.explore_trips e where e.trip_id in (select public.explore_visible_trips())
  )
  select
    array(select distinct trip_month from e where trip_month is not null),
    array(select distinct s from e, unnest(e.styles) s),
    array(select distinct trip_length from e where trip_length is not null),
    array(select distinct budget from e where budget is not null),
    array(select distinct stops from e where stops is not null),
    array(select distinct k from e, unnest(e.from_keys) k),
    array(select distinct k from e, unnest(e.place_keys) k)
$$;

-- Explore → Cities: one row per city with its totals, filtered and sorted, one page at a time.
create or replace function public.list_cities(
  p_words text[] default null,      -- lower case, no accents
  p_continents text[] default null,
  p_countries text[] default null,
  p_styles text[] default null,
  p_stays text[] default null,      -- 'short' | 'mid' | 'long'
  p_months smallint[] default null, -- 0 = January
  p_keys text[] default null,       -- only these cities (e.g. to check which exist)
  p_min_things int default 0,
  p_sort text default 'popular',
  p_limit int default 30,
  p_offset int default 0
) returns table (
  city_key text, name text, country text, continent text, photo_url text, trips bigint, things bigint,
  styles text[], month_counts int[], nights int[], hits text[], total bigint
)
language sql stable security definer set search_path = '' as $$
  with rows as (
    select c.*, t.like_count + 3 * t.copy_count as score from public.explore_trip_cities c
    join public.trips t on t.id = c.trip_id
    where c.trip_id in (select public.explore_visible_trips())
      and (p_keys is null or c.city_key = any (p_keys))
  ),
  thing as (
    select r.city_key, t ->> 'k' as k, max(t ->> 't') as title, max(t ->> 'l') as loc
    from rows r, jsonb_array_elements(r.things) t
    group by 1, 2
  ),
  thing_counts as (select city_key, count(*) as n from thing group by 1),
  style_sets as (
    select r.city_key, array_agg(distinct s order by s) as styles from rows r, unnest(r.styles) s group by 1
  ),
  agg as (
    select r.city_key,
      mode() within group (order by r.name) as name,
      max(r.country) as country, max(r.continent) as continent,
      (array_agg(r.photo_url order by r.score desc, r.trip_id) filter (where r.photo_url is not null))[1] as photo_url,
      bool_or(r.has_page) as has_page,
      count(distinct r.trip_id) filter (where r.counted) as trips,
      array[
        count(*) filter (where r.trip_month = 0), count(*) filter (where r.trip_month = 1),
        count(*) filter (where r.trip_month = 2), count(*) filter (where r.trip_month = 3),
        count(*) filter (where r.trip_month = 4), count(*) filter (where r.trip_month = 5),
        count(*) filter (where r.trip_month = 6), count(*) filter (where r.trip_month = 7),
        count(*) filter (where r.trip_month = 8), count(*) filter (where r.trip_month = 9),
        count(*) filter (where r.trip_month = 10), count(*) filter (where r.trip_month = 11)
      ]::int[] as month_counts,
      array_agg(r.nights::int order by r.nights) filter (where r.nights is not null) as nights
    from rows r
    group by r.city_key
  ),
  named as (
    select a.*, coalesce(tc.n, 0) as things, coalesce(ss.styles, '{}') as styles,
      p_words is null or (
        select bool_and(lower(extensions.unaccent(concat_ws(' ', a.name, a.country, a.continent))) like '%' || w || '%')
        from unnest(p_words) w) as name_hit,
      case when a.nights is null then null
        when a.nights[(array_length(a.nights, 1) - 1) / 2 + 1] <= 3 then 'short'
        when a.nights[(array_length(a.nights, 1) - 1) / 2 + 1] <= 6 then 'mid'
        else 'long' end as stay
    from agg a
    left join thing_counts tc on tc.city_key = a.city_key
    left join style_sets ss on ss.city_key = a.city_key
    where a.has_page
      and (p_continents is null or a.continent = any (p_continents))
      and (p_countries is null or a.country = any (p_countries))
  ),
  cities as (
    select n.*,
      case when n.name_hit then '{}'::text[] else array(
        select t.title from thing t
        where t.city_key = n.city_key
          and (select bool_and(lower(extensions.unaccent(concat_ws(' ', t.title, t.loc, n.name))) like '%' || w || '%') from unnest(p_words) w)
        order by t.title limit 3)
      end as hits
    from named n
    where (p_styles is null or n.styles && p_styles)
      and (p_stays is null or n.stay = any (p_stays))
      and (p_months is null or exists (select 1 from unnest(p_months) m where n.month_counts[m + 1] > 0))
      and n.things >= greatest(p_min_things, 1)
  )
  select c.city_key, c.name, c.country, c.continent, c.photo_url, c.trips, c.things, c.styles, c.month_counts,
         coalesce(c.nights, '{}'), c.hits, count(*) over ()
  from cities c
  where c.name_hit or cardinality(c.hits) > 0
  order by
    case when p_sort = 'az' then c.name end,
    case when p_sort = 'things' then c.things end desc,
    c.trips desc, c.things desc, c.city_key
  limit least(greatest(p_limit, 1), 500) offset greatest(p_offset, 0)
$$;

-- What Explore → Cities' filters can offer: every continent and country with a city page.
create or replace function public.city_options()
returns table (continent text, country text)
language sql stable security definer set search_path = '' as $$
  select distinct c.continent, c.country
  from public.explore_trip_cities c
  where c.has_page and c.country is not null and c.trip_id in (select public.explore_visible_trips())
  order by 1, 2
$$;

-- The trips that stay or do things in one city (by its key or its link slug), most liked first.
create or replace function public.city_trip_ids(p_city text, p_limit int default 300)
returns table (trip_id uuid, city_key text)
language sql stable security definer set search_path = '' as $$
  select c.trip_id, c.city_key
  from public.explore_trip_cities c
  join public.trips t on t.id = c.trip_id
  where (c.city_key = lower(p_city) or c.city_slug = lower(p_city))
    and c.trip_id in (select public.explore_visible_trips())
  order by t.like_count + 3 * t.copy_count desc, t.id
  limit least(greatest(p_limit, 1), 1000)
$$;

-- For admins: how many public trips are missing from the index or out of date. (Private trips are
-- indexed by their own planners as they edit, and only matter once they're made public.)
create or replace function public.explore_index_status(p_version smallint)
returns table (trips bigint, indexed bigint, stale bigint, outdated bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    with v as (select public.explore_visible_trips() as id)
    select (select count(*) from v),
           (select count(*) from public.explore_trips e where e.trip_id in (select id from v)),
           (select count(*) from public.explore_trips e where e.stale and e.trip_id in (select id from v)),
           (select count(*) from public.explore_trips e where e.version < p_version and e.trip_id in (select id from v));
end;
$$;

-- For admins: the next trips to (re)build: missing, stale or built by older code.
create or replace function public.explore_index_todo(p_version smallint, p_limit int default 100)
returns setof uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select t.id from public.trips t
    left join public.explore_trips e on e.trip_id = t.id
    where t.id in (select public.explore_visible_trips())
      and (e.trip_id is null or e.stale or e.version < p_version)
    order by t.like_count desc, t.id
    limit least(greatest(p_limit, 1), 500);
end;
$$;

revoke all on function public.save_explore_facts(uuid, smallint, jsonb, jsonb), public.explore_index_status(smallint),
  public.explore_index_todo(smallint, int) from public, anon;
grant execute on function public.save_explore_facts(uuid, smallint, jsonb, jsonb), public.explore_index_status(smallint),
  public.explore_index_todo(smallint, int) to authenticated;
grant execute on function
  public.search_trips(text, text[], text, text, text[], text[], text[], text[], smallint[], text[], uuid[], uuid, text, int, int),
  public.explore_options(), public.list_cities(text[], text[], text[], text[], text[], smallint[], text[], int, text, int, int),
  public.city_trip_ids(text, int), public.city_options()
  to anon, authenticated;
revoke all on function public.explore_mark_stale(), public.explore_mark_trip_stale() from public, anon, authenticated;

notify pgrst, 'reload schema';

select 'Explore index ready. Now open Admin → Explore index and press Build.' as result;
