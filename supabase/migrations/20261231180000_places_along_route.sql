-- Stops along a long drive: well-known catalog places near the road.
--
-- places_along_route(points, km, limit): the app sends points about every 10 km along the drive (from
-- OpenStreetMap routing, api/route.ts) and gets back catalog sights (places.fame set, i.e. Wikidata
-- imports and promoted places, with a map pin) within `km` of the road, best known first. Each comes
-- with how far along the drive it is (0 to 1) and how far off the road (km), so the app can spread picks
-- along the way. Hidden places (admin Hide, everyday stops) are left out. Anyone can call it: it only
-- returns public catalog rows.
--
-- Needs catalog-import.sql (places.lat/lng/fame) and site-content.sql. Safe to run more than once.

create index if not exists places_lat_lng on public.places (lat, lng) where lat is not null and fame is not null;

drop function if exists public.places_along_route(jsonb, double precision, integer);
create function public.places_along_route(p_points jsonb, p_km double precision default 12, p_limit integer default 60)
  returns table(city_key text, slug text, name text, subtype text, location text, photo_url text, description text,
                fame integer, lat double precision, lng double precision, along double precision, off_km double precision)
  language sql stable security definer set search_path to ''
  as $$
  with pts as (
    select (e.value ->> 0)::double precision as lat, (e.value ->> 1)::double precision as lng, e.ordinality as n
    from jsonb_array_elements(case when jsonb_typeof(p_points) = 'array' then p_points else '[]'::jsonb end) with ordinality e
    where jsonb_typeof(e.value) = 'array'
    limit 250
  ),
  total as (select greatest(count(*), 2) as n from pts),
  k as (select least(greatest(coalesce(p_km, 12), 1), 40) as km),
  box as (
    select min(pts.lat) - k.km / 111.0 as lat0, max(pts.lat) + k.km / 111.0 as lat1,
           min(pts.lng) - k.km / (111.0 * greatest(cos(radians(max(abs(pts.lat)))), 0.1)) as lng0,
           max(pts.lng) + k.km / (111.0 * greatest(cos(radians(max(abs(pts.lat)))), 0.1)) as lng1
    from pts, k
    group by k.km
  ),
  near as (
    select p.city_key, p.slug, p.name, p.subtype, p.location, p.photo_url, p.description, p.fame, p.lat, p.lng,
           best.n, best.d
    from public.places p
    cross join box
    cross join lateral (
      select pts.n,
             sqrt(power((p.lat - pts.lat) * 111.0, 2) + power((p.lng - pts.lng) * 111.0 * cos(radians(pts.lat)), 2)) as d
      from pts
      order by 2
      limit 1
    ) best
    where p.fame is not null
      and p.lat is not null
      and p.category = 'activity'
      and p.lat between box.lat0 and box.lat1
      and p.lng between box.lng0 and box.lng1
      and not exists (
        select 1 from public.site_content c
        where c.kind = 'place' and c.key = p.city_key || '/' || p.slug and (c.data ->> 'hidden') = 'true'
      )
  )
  select near.city_key, near.slug, near.name, near.subtype, near.location, near.photo_url, near.description, near.fame,
         near.lat, near.lng, (near.n - 1)::double precision / (total.n - 1), round(near.d::numeric, 1)::double precision
  from near, total, k
  where near.d <= k.km
  order by near.fame desc, near.d
  limit least(greatest(coalesce(p_limit, 60), 1), 200)
$$;

grant execute on function public.places_along_route(jsonb, double precision, integer) to anon, authenticated;
