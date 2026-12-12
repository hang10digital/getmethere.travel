-- Wikipedia lead photos first: a place's own Wikipedia article photo may replace a stored photo the site
-- found itself on Wikimedia Commons or Flickr (or another article's photo), so Balboa Park shows its
-- Wikipedia photo rather than a random Flickr one. Photos an admin picked or approved are never replaced:
-- only rows whose credit is one the site writes itself ("Wikipedia: …", "Wikimedia Commons", "… on Flickr (…)")
-- and whose photo is on a free host can change, and only to a Wikimedia photo credited "Wikipedia: …".
-- Safe to run more than once. Changes only set_place_photo (same signature). Run after free-photo-hosts.sql.

CREATE OR REPLACE FUNCTION public.set_place_photo(p_city_key text, p_slug text, p_name text, p_category text, p_subtype text, p_location text, p_photo_url text, p_photo_credit text, p_photo_link text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;
  if p_photo_url !~ '^https://(upload\.wikimedia\.org|live\.staticflickr\.com)/' then
    raise exception 'Only free-licence photos (Wikimedia or Flickr) can be stored.';
  end if;
  insert into public.places (city_key, slug, name, category, subtype, location, photo_url, photo_credit, photo_link)
  values (p_city_key, p_slug, trim(p_name), p_category, nullif(p_subtype, ''), nullif(trim(p_location), ''),
          p_photo_url, left(p_photo_credit, 200), nullif(p_photo_link, ''))
  on conflict (city_key, slug) do update
    set photo_url = excluded.photo_url,
        photo_credit = excluded.photo_credit,
        photo_link = excluded.photo_link,
        updated_at = now()
    where public.places.photo_url is null
       or (excluded.photo_url ~ '^https://upload\.wikimedia\.org/'
           and excluded.photo_credit like 'Wikipedia: %'
           and excluded.photo_url is distinct from public.places.photo_url
           and public.places.photo_url ~ '^https://(upload\.wikimedia\.org|live\.staticflickr\.com)/'
           and public.places.photo_credit ~ '^(Wikipedia: |Wikimedia Commons)| on (Flickr|Wikimedia Commons) \(');
end;
$$;
