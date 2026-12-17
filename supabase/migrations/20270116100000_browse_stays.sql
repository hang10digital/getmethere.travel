-- Hotels → Browse lists every stay in the places catalog (it used to show only 30 hand-picked hotels).
--
-- browse_stays returns the catalog's stays a page at a time, best known first, with only what a card
-- needs: no info blob, just the hotel class OpenStreetMap gave it. Hidden places (an admin's Hide, or
-- auto-hidden as closed) are left out, the same rule as city_catalog_places.
--
-- Safe to run more than once. Nothing else changes.

create index if not exists places_stays_browse_idx
  on public.places (fame desc nulls last, name)
  where category = 'stay';

create or replace function public.browse_stays(p_offset integer default 0, p_limit integer default 1000)
  returns table(city_key text, slug text, name text, subtype text, location text, photo_url text,
                stars integer, fame integer)
  language sql stable security definer set search_path to ''
  as $$
  select p.city_key, p.slug, p.name, p.subtype, p.location, p.photo_url,
         case when (p.info -> 'osm' ->> 'stars') ~ '^[1-5]$' then (p.info -> 'osm' ->> 'stars')::integer end,
         p.fame
  from public.places p
  where p.category = 'stay'
    and not exists (
      select 1 from public.site_content c
      where c.kind = 'place' and c.key = p.city_key || '/' || p.slug and (c.data ->> 'hidden') = 'true'
    )
  order by p.fame desc nulls last, p.name, p.city_key
  offset greatest(coalesce(p_offset, 0), 0)
  limit least(greatest(coalesce(p_limit, 1000), 1), 1000)
$$;

revoke all on function public.browse_stays(integer, integer) from public;
grant execute on function public.browse_stays(integer, integer) to anon, authenticated;

notify pgrst, 'reload schema';
