-- Discover → Trips · Lists · Sample days (2026-12-15).
--
-- Two new tabs under Discover → Trips show the best lists and sample days from every city, with the same
-- To box as Trips ("Japan", "San Diego", "Europe") and Popular / Newest sorts, a page at a time.
--
-- * explore_trip_cities.place_keys: every place a city sits in, as the To box's keys ("c:US:san diego",
--   "n:US", "k:North America"), worked out by the app (geo.ts) when it indexes a trip. Lists use it to find
--   which country and continent their city is in.
-- * explore_days: one row per sample day (a day with 2+ things to do in one city), also worked out by the
--   app (discover.ts buildCities) when it indexes a trip. Holds only what a day card shows: stop names,
--   times, places and photos. Never notes, prices, bookings or people.
-- * save_explore_facts(): now also stores those two (older apps that don't send them still work).
-- * search_lists() and search_days(): public lists / days of public, unhidden trips only, never from
--   suspended accounts, one page at a time with the total. Popular = most saved (hearts), then the best
--   trips; Newest = newest first.
--
-- Needs explore_index.sql, lists.sql and hearts-everywhere.sql first. Safe to run more than once.
-- After running it, open Admin → Explore index and press Build, so every trip gets its days.

-- 1. Place keys per city ------------------------------------------------------------------------------

alter table public.explore_trip_cities add column if not exists place_keys text[] not null default '{}';
create index if not exists explore_trip_cities_place_keys_idx on public.explore_trip_cities using gin (place_keys);

-- 2. Sample days -------------------------------------------------------------------------------------

create table if not exists public.explore_days (
  trip_id uuid not null references public.trips (id) on delete cascade,
  city_key text not null check (char_length(city_key) between 1 and 80),
  -- "<date>~<trip id>", the day page's id; the heart key is "<city key>|<day id>".
  day_id text not null check (char_length(day_id) between 1 and 120),
  day date not null,
  title text not null check (char_length(title) between 1 and 200),
  stops smallint not null default 0,
  styles text[] not null default '{}',
  place_keys text[] not null default '{}',
  words text not null default '' check (char_length(words) <= 2000),
  -- [{"i": item id, "s": subtype, "t": title, "tm": "09:30", "l": location, "p": photo url, "pn": place name}]
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array' and pg_column_size(items) <= 20000),
  primary key (trip_id, city_key, day_id)
);

create index if not exists explore_days_place_keys_idx on public.explore_days using gin (place_keys);
create index if not exists explore_days_styles_idx on public.explore_days using gin (styles);
create index if not exists explore_days_words_idx on public.explore_days using gin (words extensions.gin_trgm_ops);

alter table public.explore_days enable row level security;
-- No policies and no grants: only the functions below read or write it.
revoke all on public.explore_days from anon, authenticated;

-- 3. Saving a trip's rows (same as explore_index.sql, plus place keys and days) ------------------------

create or replace function public.save_explore_facts(p_trip uuid, p_version smallint, p_facts jsonb, p_cities jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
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
  insert into public.explore_trip_cities (trip_id, city_key, city_slug, name, country, continent, photo_url, counted, has_page, nights, trip_month, styles, things, place_keys)
  select p_trip, left(c ->> 'key', 80), left(c ->> 'slug', 240), left(c ->> 'name', 80), c ->> 'country', c ->> 'continent',
         nullif(left(c ->> 'photoUrl', 800), ''), coalesce((c ->> 'counted')::boolean, true), coalesce((c ->> 'hasPage')::boolean, true), (c ->> 'nights')::smallint, (c ->> 'month')::smallint,
         coalesce(array(select jsonb_array_elements_text(c -> 'styles')), '{}'), coalesce(c -> 'things', '[]'),
         coalesce(array(select left(k, 120) from jsonb_array_elements_text(case when jsonb_typeof(c -> 'placeKeys') = 'array' then c -> 'placeKeys' else '[]' end) k limit 12), '{}')
  from jsonb_array_elements(p_cities) c
  where coalesce(c ->> 'key', '') <> ''
  on conflict (trip_id, city_key) do nothing;

  delete from public.explore_days where trip_id = p_trip;
  insert into public.explore_days (trip_id, city_key, day_id, day, title, stops, styles, place_keys, words, items)
  select p_trip, left(c ->> 'key', 80), left(d ->> 'id', 120), (d ->> 'day')::date, left(d ->> 'title', 200),
         least(jsonb_array_length(d -> 'items'), 100),
         coalesce(array(select left(s, 40) from jsonb_array_elements_text(case when jsonb_typeof(d -> 'styles') = 'array' then d -> 'styles' else '[]' end) s limit 10), '{}'),
         coalesce(array(select left(k, 120) from jsonb_array_elements_text(case when jsonb_typeof(c -> 'placeKeys') = 'array' then c -> 'placeKeys' else '[]' end) k limit 12), '{}'),
         left(coalesce(d ->> 'words', ''), 2000),
         d -> 'items'
  from jsonb_array_elements(p_cities) c
  cross join lateral jsonb_array_elements(case when jsonb_typeof(c -> 'days') = 'array' then c -> 'days' else '[]' end) with ordinality as x(d, n)
  where coalesce(c ->> 'key', '') <> '' and x.n <= 40
    and coalesce(d ->> 'id', '') <> '' and coalesce(d ->> 'title', '') <> ''
    and (d ->> 'day') ~ '^\d{4}-\d{2}-\d{2}$'
    and jsonb_typeof(d -> 'items') = 'array' and jsonb_array_length(d -> 'items') between 2 and 100
    and pg_column_size(d -> 'items') <= 20000
  on conflict (trip_id, city_key, day_id) do nothing;
end;
$$;

-- 4. Discover → Lists ----------------------------------------------------------------------------------

-- Public lists with at least one place. A known place (p_to_key) matches lists for cities in it, or with
-- its name in the title; anything else needs all its words in the title, intro or city.
create or replace function public.search_lists(
  p_to_key text default null,
  p_to_words text[] default null,
  p_sort text default 'popular',
  p_limit int default 24,
  p_offset int default 0
) returns table (list_id uuid, saves integer, places integer, total bigint)
language sql stable security definer set search_path = '' as $$
  with inside as (
    select distinct c.city_key from public.explore_trip_cities c
    where p_to_key is not null and c.place_keys @> array[p_to_key]
  ),
  hits as (
    select l.id, l.created_at, l.updated_at,
           (select count(*) from public.hearts h where h.kind = 'list' and h.key = l.id::text)::integer as saves,
           (select count(*) from public.list_items i where i.list_id = l.id)::integer as places
    from public.lists l
    where l.visibility = 'public'
      and l.owner_id not in (select s.user_id from public.user_suspensions s)
      and exists (select 1 from public.list_items i where i.list_id = l.id)
      and case
        when p_to_key is not null then l.city_key in (select city_key from inside)
          or (p_to_words is not null and lower(l.title || ' ' || l.city_key) like all (array(select '%' || w || '%' from unnest(p_to_words) w)))
        when p_to_words is not null then lower(l.title || ' ' || l.city_key || ' ' || coalesce(l.intro, '')) like all (array(select '%' || w || '%' from unnest(p_to_words) w))
        else true
      end
  )
  select h.id, h.saves, h.places, count(*) over () as total
  from hits h
  order by
    case when p_sort = 'newest' then h.created_at end desc,
    h.saves desc, h.places desc, h.updated_at desc, h.id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

-- 5. Discover → Sample days -----------------------------------------------------------------------------

-- Days from public, unhidden trips. Popular = most saved, then each trip's fullest day before its others
-- (so one big trip doesn't fill the page), then the best-liked trips. p_paces: 'easy' (2-3 stops),
-- 'full' (4-5) or 'packed' (6+).
create or replace function public.search_days(
  p_to_key text default null,
  p_to_words text[] default null,
  p_styles text[] default null,
  p_paces text[] default null,
  p_sort text default 'popular',
  p_limit int default 24,
  p_offset int default 0
) returns table (trip_id uuid, city_key text, day_id text, day date, title text, styles text[], items jsonb, saves integer, total bigint)
language sql stable security definer set search_path = '' as $$
  with hits as (
    select d.trip_id, d.city_key, d.day_id, d.day, d.title, d.styles, d.items, d.stops,
           t.like_count + 3 * t.copy_count as liked, t.created_at as trip_created,
           (select count(*) from public.hearts h where h.kind = 'day' and h.key = d.city_key || '|' || d.day_id)::integer as saves,
           row_number() over (partition by d.trip_id order by d.stops desc, d.day) as nth
    from public.explore_days d
    join public.trips t on t.id = d.trip_id
    where t.visibility = 'public' and t.hidden_at is null
      and t.owner_id not in (select s.user_id from public.user_suspensions s)
      and case
        when p_to_key is not null then d.place_keys @> array[p_to_key]
          or (p_to_words is not null and d.words like all (array(select '%' || w || '%' from unnest(p_to_words) w)))
        when p_to_words is not null then d.words like all (array(select '%' || w || '%' from unnest(p_to_words) w))
        else true
      end
      and (p_styles is null or d.styles && p_styles)
      and (p_paces is null or (case when d.stops <= 3 then 'easy' when d.stops >= 6 then 'packed' else 'full' end) = any (p_paces))
  )
  select h.trip_id, h.city_key, h.day_id, h.day, h.title, h.styles, h.items, h.saves, count(*) over () as total
  from hits h
  order by
    case when p_sort = 'newest' then h.trip_created end desc,
    case when p_sort = 'newest' then h.day end,
    h.saves desc, h.nth, h.liked desc, h.stops desc, h.trip_id, h.day_id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

revoke all on function public.search_lists(text, text[], text, int, int), public.search_days(text, text[], text[], text[], text, int, int) from public;
grant execute on function public.search_lists(text, text[], text, int, int), public.search_days(text, text[], text[], text[], text, int, int) to anon, authenticated;

notify pgrst, 'reload schema';

select 'Discover lists and sample days ready. Now open Admin → Explore index and press Build.' as result;
