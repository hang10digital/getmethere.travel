-- Catalog import: free places from Wikidata (CC0) in the shared places table.
--
-- - places gets last_checked_at (every row; filled from when it was added) and a Wikidata id (one row per id), a map pin (lat/lng), how well known it is (fame = number of
--   Wikipedia languages), a one-line description and where it came from (source, e.g. 'wikidata:us-historic').
-- - import_catalog_places(pack, rows) adds a pack built by scripts/wikidata/import_places.py. A place that is
--   already in the catalog is enriched (id, pin, photo when it has none), never doubled. Run from the SQL
--   editor only: nobody signed in can call it.
-- - catalog_same_place(a, b): the dedupe rule, shared with the AI-suggested places pipeline. Same place =
--   same Wikidata id, or the same town and the same name once "the", punctuation and accents are ignored,
--   or one name holds every real word of the other (2+ words).
-- - city_catalog_places(city, limit): catalog places in a town that travellers haven't put in trips yet,
--   best known first, so city pages show the sights even before anyone has been.
-- - set_place_info also fills a stored Wikipedia link that has no summary yet (imported places store the
--   exact article; the first visitor's browser adds its summary).
--
-- Needs places.sql, place-info.sql and site-content.sql. Safe to run more than once.

alter table public.places add column if not exists wikidata_id text;
alter table public.places add column if not exists lat double precision;
alter table public.places add column if not exists lng double precision;
alter table public.places add column if not exists fame integer;
alter table public.places add column if not exists description text;
alter table public.places add column if not exists source text;
-- When a place's details were last checked against a source, so the oldest can be revisited first.
alter table public.places add column if not exists last_checked_at timestamptz;
update public.places set last_checked_at = coalesce(info_at, created_at) where last_checked_at is null;
alter table public.places alter column last_checked_at set default now();

do $$ begin
  alter table public.places add constraint places_wikidata_id_check check (wikidata_id ~ '^Q[0-9]{1,12}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.places add constraint places_lat_lng_check check ((lat is null) = (lng is null) and lat between -90 and 90 and lng between -180 and 180);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.places add constraint places_description_check check (char_length(description) <= 200);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.places add constraint places_source_check check (char_length(source) <= 60);
exception when duplicate_object then null; end $$;

create unique index if not exists places_wikidata_id on public.places (wikidata_id) where wikidata_id is not null;
create index if not exists places_last_checked on public.places (last_checked_at nulls first);
create index if not exists places_city_fame on public.places (city_key, fame desc nulls last) where fame is not null;

-- The real words of a name: no accents, no "the", nothing under 3 letters, no generic words.
create or replace function public.catalog_name_words(p_name text) returns text[]
  language sql immutable set search_path to ''
  as $$
  select coalesce(array_agg(distinct w), '{}')
  from unnest(string_to_array(public.place_slug(p_name), '-')) w
  where char_length(w) >= 3
    and w <> all (array['the','and','for','with','from','hotel','museum','park','beach','national','historic',
                        'historical','site','landmark','state','house'])
$$;

create or replace function public.catalog_same_name(a text, b text) returns boolean
  language sql immutable set search_path to ''
  as $$
  select public.place_slug(a) = public.place_slug(b)
      or (cardinality(public.catalog_name_words(a)) >= 2 and public.catalog_name_words(a) <@ public.catalog_name_words(b))
      or (cardinality(public.catalog_name_words(b)) >= 2 and public.catalog_name_words(b) <@ public.catalog_name_words(a))
$$;

-- The place already in the catalog that this one is, if any (same Wikidata id, else same town + name).
create or replace function public.catalog_same_place(p_city_key text, p_name text, p_wikidata_id text default null)
  returns table(city_key text, slug text)
  language sql stable set search_path to ''
  as $$
  (select p.city_key, p.slug from public.places p where p_wikidata_id is not null and p.wikidata_id = p_wikidata_id limit 1)
  union all
  (select p.city_key, p.slug from public.places p
    where p.city_key = lower(trim(p_city_key))
      and (p_wikidata_id is null or p.wikidata_id is null)
      and (p.slug = public.place_slug(p_name) or public.catalog_same_name(p.name, p_name))
    order by (p.slug = public.place_slug(p_name)) desc, p.created_at
    limit 1)
  limit 1
$$;

create or replace function public.import_catalog_places(p_pack text, p_rows jsonb)
  returns table(added integer, enriched integer)
  language plpgsql security definer set search_path to 'public'
  as $$
declare
  r jsonb;
  hit record;
  v_key text;
  v_name text;
  v_slug text;
  n_add integer := 0;
  n_enrich integer := 0;
begin
  if jsonb_typeof(p_rows) <> 'array' then raise exception 'Rows must be a list.'; end if;
  for r in select * from jsonb_array_elements(p_rows) loop
    v_key := lower(trim(r ->> 'city_key'));
    v_name := left(trim(r ->> 'name'), 160);
    if v_key is null or v_key = '' or v_name is null or v_name = '' then continue; end if;
    select * into hit from catalog_same_place(v_key, v_name, r ->> 'wikidata_id');
    if hit.slug is not null then
      update places p set
        wikidata_id = coalesce(p.wikidata_id, r ->> 'wikidata_id'),
        lat = coalesce(p.lat, (r ->> 'lat')::double precision),
        lng = coalesce(p.lng, (r ->> 'lng')::double precision),
        fame = greatest(coalesce(p.fame, 0), coalesce((r ->> 'fame')::integer, 0)),
        description = coalesce(p.description, left(r ->> 'description', 200)),
        category = coalesce(p.category, 'activity'),
        source = coalesce(p.source, 'wikidata:' || p_pack),
        photo_url = coalesce(p.photo_url, r ->> 'photo_url'),
        photo_credit = case when p.photo_url is null and r ? 'photo_url' then 'Wikimedia Commons' else p.photo_credit end,
        photo_link = case when p.photo_url is null and r ? 'photo_url' then r ->> 'photo_link' else p.photo_link end,
        info = case when p.info is null and r ? 'wiki'
                    then jsonb_build_object('wiki', (r -> 'wiki') || jsonb_build_object('at', jsonb_build_object('lat', (r ->> 'lat')::double precision, 'lng', (r ->> 'lng')::double precision)))
                    else p.info end,
        last_checked_at = now(),
        updated_at = now()
      where p.city_key = hit.city_key and p.slug = hit.slug;
      n_enrich := n_enrich + 1;
    else
      v_slug := left(place_slug(v_name), 120);
      if v_slug is null or v_slug = '' then continue; end if;
      -- Two different places, same name, same town (rare): the second gets its Wikidata id on the end.
      if exists (select 1 from places p where p.city_key = v_key and p.slug = v_slug) then
        v_slug := left(v_slug, 100) || '-' || lower(r ->> 'wikidata_id');
      end if;
      insert into places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source,
                          photo_url, photo_credit, photo_link, info, last_checked_at)
      values (v_key, v_slug, v_name, 'activity', nullif(left(r ->> 'subtype', 40), ''), left(r ->> 'location', 120),
              r ->> 'wikidata_id', (r ->> 'lat')::double precision, (r ->> 'lng')::double precision, (r ->> 'fame')::integer,
              left(r ->> 'description', 200), 'wikidata:' || p_pack,
              r ->> 'photo_url', case when r ? 'photo_url' then 'Wikimedia Commons' end, r ->> 'photo_link',
              case when r ? 'wiki' then jsonb_build_object('wiki', (r -> 'wiki') || jsonb_build_object('at',
                jsonb_build_object('lat', (r ->> 'lat')::double precision, 'lng', (r ->> 'lng')::double precision))) end, now())
      on conflict do nothing;
      if found then n_add := n_add + 1; end if;
    end if;
  end loop;
  return query select n_add, n_enrich;
end;
$$;

revoke all on function public.import_catalog_places(text, jsonb) from public, anon, authenticated;

-- Catalog places in one town, best known first. The town is its key ("san diego") or its link ("san-diego").
drop function if exists public.city_catalog_places(text, integer);
create function public.city_catalog_places(p_city text, p_limit integer default 60)
  returns table(city_key text, slug text, name text, subtype text, location text, photo_url text, photo_credit text,
                photo_link text, description text, fame integer, lat double precision, lng double precision)
  language sql stable security definer set search_path to ''
  as $$
  select p.city_key, p.slug, p.name, p.subtype, p.location, p.photo_url, p.photo_credit, p.photo_link, p.description,
         p.fame, p.lat, p.lng
  from public.places p
  where p.fame is not null
    and p.category = 'activity'
    and p.city_key in (lower(trim(p_city)), lower(replace(trim(p_city), '-', ' ')))
    and not exists (
      select 1 from public.site_content c
      where c.kind = 'place' and c.key = p.city_key || '/' || p.slug and (c.data ->> 'hidden') = 'true'
    )
  order by p.fame desc, p.name
  limit least(greatest(coalesce(p_limit, 60), 1), 200)
$$;

revoke all on function public.city_catalog_places(text, integer) from public;
grant execute on function public.city_catalog_places(text, integer) to anon, authenticated;

-- set_place_info: also fill a place whose stored Wikipedia link has no summary yet.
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
       or (places.info ? 'wiki' and not (places.info -> 'wiki' ? 'summary'));
end;
$$;

grant execute on function public.set_place_info(text, text, text, text, text, text, jsonb) to authenticated;

notify pgrst, 'reload schema';
