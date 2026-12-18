-- Explore → Routes: From / To / Search also find a route by the state or province its stops are in ("california"
-- found nothing, Mark 2026-12-18, as routes only knew city and country names).
--
-- The nightly map check (api/map-check.ts) already looks every stop up in GeoNames, which says its state
-- ("Carmel" → Carmel-by-the-Sea, California). It now keeps that per stop in route_points.regions, and list_routes
-- matches against it. Routes checked before this file have no regions yet: the queue picks them up first
-- (or an admin runs Admin → Data health → Check maps now, 300 routes a press).

alter table public.route_points add column if not exists regions text[];

drop function if exists public.map_check_queue(integer);
create or replace function public.map_check_queue(p_limit integer default 200)
  returns table (route_key text, slug text, names text[], countries text[], modes text[], points jsonb, labels text[], regions text[], locked smallint[])
  language sql stable security definer set search_path to 'public'
as $$
  select e.route_key, e.slug, e.names, e.countries, e.modes, p.points, p.labels, p.regions, coalesce(p.locked, '{}')
  from explore_routes e
  left join route_points p on p.route_key = e.route_key
  where p.route_key is null or p.names <> e.names or p.regions is null or p.checked_at < now() - interval '30 days'
  order by (p.route_key is null) desc, (p.regions is null) desc, p.checked_at nulls first, e.trips desc
  limit least(greatest(coalesce(p_limit, 200), 1), 1000);
$$;
revoke all on function public.map_check_queue(integer) from public, anon, authenticated;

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
revoke all on function public.list_routes(text[], text, text, smallint[], text[], smallint[], text[], text, text, text, integer, integer) from public;
grant execute on function public.list_routes(text[], text, text, smallint[], text[], smallint[], text[], text, text, text, integer, integer) to anon, authenticated;

notify pgrst, 'reload schema';
