-- Place addresses: let a better OpenStreetMap address replace a partial or missing one.
--
-- Before PR (plan address fix), addresses in Japan and other places without street names were saved as a
-- bare block number and ward ("1, Chiyoda 100-0004"). The app now skips those and looks the place up again;
-- this lets that better answer be saved over the partial one (or over no address at all) without waiting
-- for the usual 180-day refresh. Same rules as before otherwise: signed-in only, free sources only.
--
-- Needs catalog-import.sql (or place-info.sql). Safe to run more than once.

create or replace function public.set_place_info(p_city_key text, p_slug text, p_name text, p_category text, p_subtype text, p_location text, p_info jsonb)
  returns void language plpgsql security definer set search_path to 'public'
  as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if p_info is null or jsonb_typeof(p_info) <> 'object' or pg_column_size(p_info) >= 8000 then
    raise exception 'Place details must be a small object.';
  end if;
  -- Only free, storable sources: no Google fields.
  if p_info ?| array['google', 'rating', 'reviews', 'googleRating'] then raise exception 'Google details cannot be stored.'; end if;
  insert into places (city_key, slug, name, category, subtype, location, info, info_at)
  values (p_city_key, p_slug, trim(p_name), p_category, nullif(p_subtype, ''), nullif(trim(p_location), ''), p_info, now())
  on conflict (city_key, slug) do update
    set info = excluded.info, info_at = now(), last_checked_at = now(), updated_at = now()
    where places.info is null or places.info_at is null or places.info_at < now() - interval '180 days'
       or (places.info ? 'wiki' and not (places.info -> 'wiki' ? 'summary'))
       -- A usable street address arriving where there was none, or only a partial one (no letters before
       -- the first comma, e.g. "1, Chiyoda 100-0004").
       or (
         coalesce(excluded.info -> 'osm' ->> 'address', '') ~ '^[^,]*[[:alpha:]]'
         and (coalesce(places.info -> 'osm' ->> 'address', '') = '' or (places.info -> 'osm' ->> 'address') !~ '^[^,]*[[:alpha:]]')
       );
end;
$$;

grant execute on function public.set_place_info(text, text, text, text, text, text, jsonb) to authenticated;
