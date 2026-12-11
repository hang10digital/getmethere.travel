-- Getmethere.travel: hearts for places, hotels and lounges, and the numbers shown on them.
-- Paste into the Supabase SQL Editor and click Run. Safe to run more than once.
-- Best run after places.sql and lounge-reviews.sql (it works without them, just with no ratings).
--
-- Hearting a hotel, sight, restaurant or lounge keeps it on your Saved page (trips you heart are
-- in trip_likes, as before). Who hearted what is private; only the totals are public, through
-- thing_stats() below, which also counts how many trips include each one and its traveller ratings.
--
-- What a heart points at:
--   kind 'place'  : key '<city key>/<place slug>', e.g. 'coronado/hotel-del-coronado' (same key as places.sql)
--   kind 'lounge' : key is the lounge id, e.g. 'san-t2-delta-sky-club'

create extension if not exists unaccent with schema extensions;

-- Same as in places.sql (repeated here so this file works on its own): the app's placeId() and cityKeyOf().
create or replace function public.place_slug(title text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(
    lower(extensions.unaccent(regexp_replace(title, '^(the|a|an)\s+', '', 'i'))),
    '[^a-z0-9]+', '-', 'g'))
$$;

create or replace function public.place_city_key(location text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when location is null or trim(split_part(location, ',', 1)) = '' then null
    when trim(split_part(location, ',', 1)) ~ '^[A-Z]{3}$' then null
    else lower(trim(split_part(location, ',', 1)))
  end
$$;

create table if not exists public.hearts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('place', 'lounge')),
  key text not null check (char_length(key) between 3 and 220),
  -- Enough to list it on the Saved page without looking it up again.
  name text not null check (char_length(name) between 1 and 160),
  category text check (category in ('stay', 'activity')),
  subtype text check (char_length(subtype) <= 40),
  location text check (char_length(location) <= 120),
  photo_url text check (char_length(photo_url) <= 800 and photo_url ~ '^https://'),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, key)
);

create index if not exists hearts_thing on public.hearts (kind, key);

alter table public.hearts enable row level security;

drop policy if exists "see your own hearts" on public.hearts;
create policy "see your own hearts" on public.hearts for select to authenticated using (user_id = auth.uid());

drop policy if exists "heart as yourself" on public.hearts;
create policy "heart as yourself" on public.hearts for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "unheart your own" on public.hearts;
create policy "unheart your own" on public.hearts for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.hearts to authenticated;

-- Fast lookups for "in how many trips": by place key, and by lounge id.
create index if not exists itinerary_items_place_key on public.itinerary_items (
  (coalesce(public.place_city_key(details ->> 'location'), 'anywhere') || '/' || public.place_slug(title))
) where category in ('stay', 'activity');

create index if not exists itinerary_items_lounge on public.itinerary_items ((details ->> 'loungeId'))
  where details ? 'loungeId';

-- Totals for up to 300 places or lounges at once: hearts, trips that include it (private trips are
-- counted but never named), and the average traveller rating. Anyone can call it; it returns only numbers.
create or replace function public.thing_stats(p_kind text, p_keys text[])
returns table (key text, hearts integer, trips integer, rating numeric, ratings integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  keys text[] := p_keys[1:300];
  trips_q text;
  reviews_q text := 'select null::text as key, null::numeric as avg, 0 as n where false';
begin
  if p_kind not in ('place', 'lounge') or keys is null then
    return;
  end if;

  if p_kind = 'place' then
    trips_q := $q$
      select coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' || public.place_slug(i.title) as key,
             count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.category in ('stay', 'activity')
        and (coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' || public.place_slug(i.title)) = any($1)
      group by 1 $q$;
    if to_regclass('public.place_reviews') is not null then
      reviews_q := $q$
        select r.city_key || '/' || r.slug as key, round(avg(r.rating), 1) as avg, count(*)::integer as n
        from public.place_reviews r where (r.city_key || '/' || r.slug) = any($1) group by 1 $q$;
    end if;
  else
    trips_q := $q$
      select i.details ->> 'loungeId' as key, count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.details ? 'loungeId' and (i.details ->> 'loungeId') = any($1)
      group by 1 $q$;
    if to_regclass('public.lounge_reviews') is not null then
      reviews_q := $q$
        select r.lounge_id as key, round(avg(r.rating), 1) as avg, count(*)::integer as n
        from public.lounge_reviews r where r.lounge_id = any($1) group by 1 $q$;
    end if;
  end if;

  return query execute format($q$
    with k as (select distinct x as key from unnest($1) as x where x is not null),
         h as (select h.key, count(*)::integer as n from public.hearts h where h.kind = $2 and h.key = any($1) group by h.key),
         t as (%s),
         r as (%s)
    select k.key, coalesce(h.n, 0), coalesce(t.n, 0), r.avg, coalesce(r.n, 0)
    from k left join h on h.key = k.key left join t on t.key = k.key left join r on r.key = k.key
  $q$, trips_q, reviews_q) using keys, p_kind;
end;
$$;

revoke all on function public.thing_stats(text, text[]) from public;
grant execute on function public.thing_stats(text, text[]) to anon, authenticated;
