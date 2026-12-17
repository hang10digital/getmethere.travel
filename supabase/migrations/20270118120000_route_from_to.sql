-- Routes tab: From and To filters, and saving routes (Mark, 2026-12-17). list_routes gains p_from / p_to (the first or last stop's
-- city, country or continent, as most travellers went).
drop function if exists public.list_routes(text[], text, text, smallint[], text[], smallint[], text[], text, integer, integer);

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
    where (p_words is null or r.search like all (array(select '%' || lower(extensions.unaccent(w)) || '%' from unnest(p_words) w)))
      and (p_country is null or r.country_set @> array[p_country])
      and (p_city is null or r.stops @> array[lower(p_city)])
      and (p_stops is null or r.n_stops = any (p_stops) or (4 = any (p_stops) and r.n_stops >= 4))
      and (p_lengths is null
           or ('short' = any (p_lengths) and r.days <= 7)
           or ('mid' = any (p_lengths) and r.days between 8 and 14)
           or ('long' = any (p_lengths) and r.days >= 15))
      and (p_months is null or exists (select 1 from unnest(p_months) m where r.month_counts[m + 1] > 0))
      -- How travellers went: routes where any hop is mostly by one of these.
      and (p_modes is null or r.modes && p_modes)
      -- From / To: the first or last stop's city, country or continent, as most travellers went ("rom" finds Rome).
      and (p_from is null or exists (
            select 1 from unnest(array[r.names[1], r.countries[1], r.continents[1]]) w
            where lower(extensions.unaccent(w)) like lower(extensions.unaccent(p_from)) || '%'))
      and (p_to is null or exists (
            select 1 from unnest(array[r.names[cardinality(r.names)], r.countries[cardinality(r.names)], r.continents[cardinality(r.names)]]) w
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

-- Routes can be saved (Save on route cards and pages; Saved → Routes). Keys are the route's link slug.
alter table public.hearts drop constraint if exists hearts_kind_check;
alter table public.hearts add constraint hearts_kind_check
  check (kind in ('place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide', 'event', 'country', 'route'));
