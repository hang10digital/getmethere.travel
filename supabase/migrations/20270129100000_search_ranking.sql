-- Explore search ranking (Mark 2026-12-19: searching "Lima" on Explore → Cities showed Mexico City first, for
-- its Licorería Limantour, then London, and Lima, Peru only third). Safe to re-run; same results, new order.
--
-- 1. Cities (list_cities): cities found by their own name come before cities found through one of their places.
--    With the usual sort the closest names come first: the whole name, then names starting with the search
--    ("Lima Peru" too), a word in the name starting with it, then anywhere in the name; busiest first in each.
-- 2. Trips (search_trips), Lists (search_lists), Sample days (search_days): when the To box names a place and
--    loose words also matched, the ones that really go to that place come first.
-- 3. Routes (list_routes): with the usual sort, routes whose stop names start with the words come before
--    routes where the words are only inside a name.
-- Countries and Events are searched in the browser and need no SQL.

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
    -- Found by its own name before found through a place; with the usual sort, the closest names first.
    case when p_words is null then 0 when not f.name_hit then 9 when p_sort <> 'popular' then 0
         else (select case
                 when n = q then 0
                 when n like q || '%' or f.search like q || '%' then 1
                 when ' ' || n like '% ' || q || '%' then 2
                 when n like '%' || q || '%' then 3
                 else 4 end
               from (select lower(extensions.unaccent(f.name)) as n, array_to_string(p_words, ' ') as q) x)
    end,
    case when p_sort = 'az' then f.name end,
    case when p_sort = 'things' then f.things end desc,
    f.trips desc, f.things desc, f.city_key
  limit least(greatest(p_limit, 1), 500) offset greatest(p_offset, 0)
$$;

create or replace function public.search_trips(
  p_to_key text default null, p_to_words text[] default null, p_from_key text default null, p_from_text text default null,
  p_from_names text[] default null, p_lengths text[] default null, p_months text[] default null, p_styles text[] default null,
  p_budgets smallint[] default null, p_stops text[] default null, p_owners uuid[] default null, p_exclude_owner uuid default null,
  p_sort text default 'popular', p_limit integer default 30, p_offset integer default 0, p_when text[] default null)
returns table(trip_id uuid, facts jsonb, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  lim int := least(greatest(p_limit, 1), 200);
  off int := greatest(p_offset, 0);
  cap int := greatest(100000, off + lim);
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
  -- When: ended before today, on today, or starting after today. Trips without dates match none.
  if p_when is not null and cardinality(p_when) > 0 then
    w := w || ' and ((''past'' = any ($16) and e.end_date < current_date)'
            || ' or (''now'' = any ($16) and e.start_date <= current_date and e.end_date >= current_date)'
            || ' or (''upcoming'' = any ($16) and e.start_date > current_date))';
  end if;
  o := case p_sort
    when 'newest' then 'e.created_at desc, e.score desc, e.trip_id'
    when 'copied' then 'e.copy_count desc, e.score desc, e.trip_id'
    when 'saved' then 'e.like_count desc, e.score desc, e.trip_id'
    else 'e.featured desc, e.score desc, e.trip_id'
  end;
  -- A place typed in To that also matched loose words: trips that really go there come first.
  if p_to_key is not null and pats is not null then o := '(e.place_keys @> array[$1]) desc, ' || o; end if;
  return query execute format($q$
    with page as (
      select e.trip_id, e.facts, row_number() over () as n
      from (select e.trip_id, e.facts from public.explore_trips e where %1$s order by %2$s limit $13 offset $14) e
    ),
    counted as (select count(*) as n from (select 1 from public.explore_trips e where %1$s limit $15) x)
    select p.trip_id, p.facts, c.n from page p, counted c order by p.n
  $q$, w, o)
  using p_to_key, pats, p_from_key, p_from_text, p_from_names, p_lengths, p_months, p_styles, p_budgets, p_stops,
        p_owners, p_exclude_owner, lim, off, cap + 1, p_when;
end;
$$;

create or replace function public.search_lists(
  p_to_key text default null,
  p_to_words text[] default null,
  p_kinds text[] default null,   -- 'eat', 'see', 'stay'
  p_sizes text[] default null,   -- 'short', 'mid', 'long'
  p_makers text[] default null,  -- 'local', 'visitor'
  p_types text[] default null,   -- 'ranked', 'picks'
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
    select l.id, l.created_at, l.updated_at, l.ranked,
           (select count(*) from public.hearts h where h.kind = 'list' and h.key = l.id::text)::integer as saves,
           n.places, n.kind,
           (p_to_key is not null and l.city_key in (select city_key from inside)) as in_place,
           case
             when p.profile_visibility = 'private' or coalesce(trim(p.home_city), '') = '' then null
             when lower(trim(split_part(p.home_city, ',', 1))) = l.city_key then 'local'
             else 'visitor'
           end as maker
    from public.lists l
    join public.profiles p on p.id = l.owner_id
    cross join lateral (
      select count(*)::integer as places,
             case
               when count(*) filter (where k = 'stay') >= greatest(count(*) filter (where k = 'eat'), count(*) filter (where k = 'see')) then 'stay'
               when count(*) filter (where k = 'eat') >= count(*) filter (where k = 'see') then 'eat'
               else 'see'
             end as kind
      from (
        select case
                 when i.category = 'stay' then 'stay'
                 when i.subtype in ('food', 'restaurant', 'cafe', 'bar', 'nightlife', 'drinks') then 'eat'
                 else 'see'
               end as k
        from public.list_items i where i.list_id = l.id
      ) x
    ) n
    where l.visibility = 'public'
      and l.owner_id not in (select s.user_id from public.user_suspensions s)
      and n.places > 0
      and case
        when p_to_key is not null then l.city_key in (select city_key from inside)
          or (p_to_words is not null and lower(l.title || ' ' || l.city_key) like all (array(select '%' || w || '%' from unnest(p_to_words) w)))
        when p_to_words is not null then lower(l.title || ' ' || l.city_key || ' ' || coalesce(l.intro, '')) like all (array(select '%' || w || '%' from unnest(p_to_words) w))
        else true
      end
  )
  select h.id, h.saves, h.places, count(*) over () as total
  from hits h
  where (p_kinds is null or h.kind = any (p_kinds))
    and (p_sizes is null or (case when h.places <= 5 then 'short' when h.places >= 11 then 'long' else 'mid' end) = any (p_sizes))
    and (p_makers is null or h.maker = any (p_makers))
    and (p_types is null or (case when h.ranked then 'ranked' else 'picks' end) = any (p_types))
  order by
    h.in_place desc,
    case when p_sort = 'newest' then h.created_at end desc,
    h.saves desc, h.places desc, h.updated_at desc, h.id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

create or replace function public.search_days(
  p_to_key text default null,
  p_to_words text[] default null,
  p_styles text[] default null,
  p_paces text[] default null,
  p_months text[] default null,    -- 'January' ... 'December'
  p_who text[] default null,       -- trip styles: 'Family', 'Romantic', 'Friends', 'Solo'
  p_budgets smallint[] default null,
  p_times text[] default null,     -- 'early', 'late', 'evening'
  p_sort text default 'popular',
  p_limit int default 24,
  p_offset int default 0
) returns table (trip_id uuid, city_key text, day_id text, day date, title text, styles text[], items jsonb, saves integer, total bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  -- Saves, trips it was added to and net votes per day, counted once in one pass each (they were counted
  -- again for every day: 3+ minutes at 50,000 days in a local test).
  with hs as materialized (select h.key, count(*) as n from public.hearts h where h.kind = 'day' group by h.key),
  rs as materialized (select r.key, count(distinct r.trip_id) as n from public.trip_resources r where r.kind = 'day' group by r.key),
  vs as materialized (
    select v.key, sum(v.vote) as n from public.content_votes v
    where v.kind = 'day' and v.vote is not null and public.votes_count_for(v.user_id)
    group by v.key
  ),
  hits as (
    select d.trip_id, d.city_key, d.day_id, d.day, d.title, d.styles, d.items, d.stops,
           t.like_count + 3 * t.copy_count as liked, t.created_at as trip_created,
           coalesce(hs.n, 0)::integer as saves,
           coalesce(rs.n, 0)::integer as added,
           coalesce(vs.n, 0)::integer as net,
           row_number() over (partition by d.trip_id order by d.stops desc, d.day) as nth,
           coalesce(p_to_key is not null and d.place_keys @> array[p_to_key], false) as in_place
    from public.explore_days d
    join public.trips t on t.id = d.trip_id
    join auth.users u on u.id = t.owner_id
    left join public.explore_trips e on e.trip_id = d.trip_id
    left join hs on hs.key = d.city_key || '|' || d.day_id
    left join rs on rs.key = d.city_key || '|' || d.day_id
    left join vs on vs.key = d.city_key || '|' || d.day_id
    cross join lateral (
      select min(x ->> 'tm') as first_at, max(x ->> 'tm') as last_at,
             count(*) filter (where (x ->> 'tm') ~ '^\d{2}:\d{2}') as timed,
             count(distinct left(x ->> 'tm', 5)) filter (where (x ->> 'tm') ~ '^\d{2}:\d{2}') as times
      from jsonb_array_elements(d.items) x
    ) tm
    cross join lateral (
      select coalesce(t.end_date < current_date, false) as over,
             u.email ~* '@([a-z-]*samples\.|friends\.)getmethere\.travel$' as sample
    ) w
    where t.visibility = 'public' and t.hidden_at is null
      and t.owner_id not in (select s.user_id from public.user_suspensions s)
      -- Holds together.
      and d.stops >= 3 and tm.timed * 2 >= d.stops and tm.times = tm.timed
      -- Happened (or booked).
      and (w.over or w.sample or exists (
        select 1 from public.itinerary_items i
        where i.trip_id = t.id and i.category in ('travel', 'stay') and i.day is not null
          and coalesce(trim(i.details ->> 'confirmation'), '') <> ''))
      -- Not straight from the AI planner.
      and (w.over or not exists (select 1 from public.ai_drafts a where a.trip_id = t.id))
      -- A trusted owner.
      and (w.sample or public.votes_count_for(t.owner_id))
      and case
        when p_to_key is not null then d.place_keys @> array[p_to_key]
          or (p_to_words is not null and d.words like all (array(select '%' || w2 || '%' from unnest(p_to_words) w2)))
        when p_to_words is not null then d.words like all (array(select '%' || w2 || '%' from unnest(p_to_words) w2))
        else true
      end
      and (p_styles is null or d.styles && p_styles)
      and (p_paces is null or (case when d.stops <= 3 then 'easy' when d.stops >= 6 then 'packed' else 'full' end) = any (p_paces))
      and (p_months is null or trim(to_char(d.day, 'Month')) = any (p_months))
      and (p_who is null or coalesce(e.styles, '{}') && p_who)
      and (p_budgets is null or e.budget = any (p_budgets))
      and (p_times is null
        or ('early' = any (p_times) and tm.first_at < '09:00')
        or ('late' = any (p_times) and tm.first_at >= '12:00')
        or ('evening' = any (p_times) and tm.last_at >= '20:00'))
  )
  select h.trip_id, h.city_key, h.day_id, h.day, h.title, h.styles, h.items, h.saves, count(*) over () as total
  from hits h
  order by
    h.in_place desc,
    case when p_sort = 'newest' then h.trip_created end desc,
    case when p_sort = 'newest' then h.day end,
    h.net + h.saves + 2 * h.added desc, h.nth, h.liked desc, h.stops desc, h.trip_id, h.day_id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end;
$$;

create or replace function public.list_routes(
  p_words text[] default null,
  p_country text default null,
  p_city text default null,
  p_stops smallint[] default null,
  p_lengths text[] default null,
  p_months smallint[] default null,
  p_modes text[] default null,
  p_from text default null,
  p_to text default null,
  p_sort text default 'popular',
  p_limit integer default 30,
  p_offset integer default 0
) returns table (route_key text, stops text[], slugs text[], names text[], countries text[], n_stops smallint, trips integer, travellers integer,
                 whole_trips integer, nights integer[], days integer, modes text[], mode_counts jsonb, month_counts integer[], slug text, total bigint)
language sql stable security definer set search_path = '' as $$
  with found as (
    select r.* from public.explore_routes r
    -- Each stop's state or province, when the map check has placed it (same stop order as the route).
    left join lateral (
      select p.regions from public.route_points p where p.route_key = r.route_key and p.names = r.names
    ) g on true
    -- Every word is in a city or country name, starts a continent's name ("eur" finds Europe), or is in a stop's
    -- state or province ("california").
    where (p_words is null or not exists (
            select 1 from unnest(p_words) w
            where r.search not like '%' || lower(extensions.unaccent(w)) || '%'
              and not exists (select 1 from unnest(r.continents) c where lower(c) like lower(extensions.unaccent(w)) || '%')
              and not exists (select 1 from unnest(coalesce(g.regions, '{}')) s
                              where lower(extensions.unaccent(s)) like '%' || lower(extensions.unaccent(w)) || '%')))
      and (p_country is null or r.country_set @> array[p_country])
      and (p_city is null or r.stops @> array[lower(p_city)])
      and (p_stops is null or r.n_stops = any (p_stops))
      and (p_lengths is null
           or ('short' = any (p_lengths) and r.days <= 7)
           or ('mid' = any (p_lengths) and r.days between 8 and 14)
           or ('long' = any (p_lengths) and r.days >= 15))
      and (p_months is null or exists (select 1 from unnest(p_months) m where r.month_counts[m + 1] > 0))
      and (p_modes is null or r.modes && p_modes)
      -- From / To: the first or last stop's city, state, country or continent ("rom" finds Rome, "calif" California).
      and (p_from is null or exists (
            select 1 from unnest(array[r.names[1], g.regions[1], r.countries[1], r.continents[1]]) w
            where lower(extensions.unaccent(w)) like lower(extensions.unaccent(p_from)) || '%'))
      and (p_to is null or exists (
            select 1 from unnest(array[r.names[cardinality(r.names)], g.regions[cardinality(r.names)],
                                       r.countries[cardinality(r.names)], r.continents[cardinality(r.names)]]) w
            where lower(extensions.unaccent(w)) like lower(extensions.unaccent(p_to)) || '%'))
    order by
      -- Words that start a city or country name ("lima": Lima) before words found inside one.
      case when p_words is not null and p_sort = 'popular' then (select count(*) from unnest(p_words) w where (' ' || r.search) not like '% ' || lower(extensions.unaccent(w)) || '%') end,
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
    case when p_words is not null and p_sort = 'popular' then (select count(*) from unnest(p_words) w where (' ' || f.search) not like '% ' || lower(extensions.unaccent(w)) || '%') end,
    case when p_sort = 'az' then f.names[1] end,
    case when p_sort = 'longest' then f.days end desc,
    case when p_sort = 'shortest' then f.days end,
    case when p_sort = 'stops' then f.n_stops end desc,
    f.trips desc, f.travellers desc, f.n_stops desc, f.route_key
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
$$;

notify pgrst, 'reload schema';
