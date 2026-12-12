-- Stored place details from free sources (OpenStreetMap: address, phone, website, hours, hotel stars;
-- Wikipedia: summary and link), so place pages read them from the database instead of asking those
-- services, or paying Google, on every visit. Google's own details are never stored (its terms).
-- The first signed-in visitor saves them; they're refreshed when older than 180 days. Safe to re-run.

alter table public.places add column if not exists info jsonb;
alter table public.places add column if not exists info_at timestamptz;

do $$ begin
  alter table public.places add constraint places_info_shape check (info is null or (jsonb_typeof(info) = 'object' and pg_column_size(info) < 8000));
exception when duplicate_object then null; end $$;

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
    set info = excluded.info, info_at = now(), updated_at = now()
    where places.info is null or places.info_at < now() - interval '180 days';
end;
$$;

grant execute on function public.set_place_info(text, text, text, text, text, text, jsonb) to authenticated;
