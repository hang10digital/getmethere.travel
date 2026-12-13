-- Saves and neighbourhood votes (2026-12-13).
--
-- * Hearts are shown as a save (bookmark) now that votes say whether something is good. Nothing in the
--   data changes: the hearts table, its rows and the Saved page all stay as they are.
-- * content_votes: one up or down vote and an optional comment per person on a neighbourhood (kind
--   'area', key "<city key>|<area slug>", as in hearts). Anyone can read them; you change only your own.
-- * thing_stats('area', ...) returns those ups and downs, so neighbourhood cards show the same numbers
--   as things to do. content_signals counts them in the popularity score.
--
-- Needs hearts-everywhere.sql first. Safe to run more than once.

create table if not exists public.content_votes (
  kind text not null check (kind in ('area')),
  key text not null check (char_length(key) between 1 and 220),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  vote smallint check (vote in (-1, 1)),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (kind, key, user_id)
);

alter table public.content_votes enable row level security;

drop policy if exists "anyone can read votes" on public.content_votes;
create policy "anyone can read votes" on public.content_votes for select to anon, authenticated using (true);
drop policy if exists "vote as yourself" on public.content_votes;
create policy "vote as yourself" on public.content_votes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "change your own vote" on public.content_votes;
create policy "change your own vote" on public.content_votes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "remove your own vote" on public.content_votes;
create policy "remove your own vote" on public.content_votes for delete to authenticated using (user_id = auth.uid());

grant select on public.content_votes to anon, authenticated;
grant insert, update, delete on public.content_votes to authenticated;

-- thing_stats(): neighbourhoods get their votes ----------------------------------------------------

drop function if exists public.thing_stats(text, text[]);

create function public.thing_stats(p_kind text, p_keys text[])
returns table(key text, hearts integer, trips integer, rating numeric, ratings integer, ups integer, downs integer)
language plpgsql stable security definer
set search_path to ''
as $_$
declare
  keys text[] := p_keys[1:300];
  trips_q text := 'select null::text as key, 0 as n where false';
  reviews_q text := 'select null::text as key, null::numeric as avg, 0 as n, 0 as up, 0 as down where false';
  -- Hearts: one per person. For places, putting it on one of your lists counts as a heart too.
  hearts_q text := $q$select h.key, count(*)::integer as n from public.hearts h where h.kind = $2 and h.key = any($1) group by h.key$q$;
begin
  if p_kind not in ('place', 'lounge', 'city', 'area', 'list', 'day') or keys is null then
    return;
  end if;

  if p_kind = 'place' then
    hearts_q := $q$
      select u.key, count(distinct u.user_id)::integer as n
      from (
        select h.key, h.user_id from public.hearts h where h.kind = 'place' and h.key = any($1)
        union
        select i.place_key, l.owner_id from public.list_items i join public.lists l on l.id = i.list_id where i.place_key = any($1)
      ) u
      group by u.key $q$;
    trips_q := $q$
      select p.key, count(distinct p.trip_id)::integer as n
      from (
        select i.trip_id,
               coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
                 public.place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) as key
        from public.itinerary_items i
        where i.category in ('stay', 'activity')
          and coalesce(i.details ->> 'idea', 'false') <> 'true'
      ) p
      where p.key = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.city_key || '/' || r.slug as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.place_reviews r where (r.city_key || '/' || r.slug) = any($1) group by 1 $q$;
  elsif p_kind = 'area' then
    reviews_q := $q$
      select v.key, null::numeric as avg, 0 as n,
             count(*) filter (where v.vote = 1)::integer as up, count(*) filter (where v.vote = -1)::integer as down
      from public.content_votes v where v.kind = 'area' and v.key = any($1) group by 1 $q$;
  elsif p_kind = 'lounge' then
    trips_q := $q$
      select i.details ->> 'loungeId' as key, count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.details ? 'loungeId' and (i.details ->> 'loungeId') = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.lounge_id as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.lounge_reviews r where r.lounge_id = any($1) group by 1 $q$;
  end if;

  return query execute format($q$
    with k as (select distinct x as key from unnest($1) as x where x is not null),
         h as (%s),
         t as (%s),
         r as (%s)
    select k.key, coalesce(h.n, 0), coalesce(t.n, 0), r.avg, coalesce(r.n, 0), coalesce(r.up, 0), coalesce(r.down, 0)
    from k left join h on h.key = k.key left join t on t.key = k.key left join r on r.key = k.key
  $q$, hearts_q, trips_q, reviews_q) using keys, p_kind;
end;
$_$;

revoke all on function public.thing_stats(text, text[]) from public;
grant execute on function public.thing_stats(text, text[]) to anon, authenticated;

-- The popularity signal counts neighbourhood votes too ---------------------------------------------

create or replace view public.content_signals as
with
  -- Who hearted what. A place on someone's list counts as their heart on it.
  heart_rows as (
    select h.kind, h.key, h.user_id, h.name as public_name from public.hearts h
    union all
    select 'place', i.place_key, l.owner_id, case when l.visibility = 'public' then i.name end
    from public.list_items i join public.lists l on l.id = i.list_id
  ),
  hearts as (
    select kind, key, count(distinct user_id)::integer as hearts, max(public_name) as name
    from heart_rows group by kind, key
  ),
  -- Trips that include each place, lounge and city (private trips counted, never named).
  place_trips as (
    select 'place'::text as kind,
           coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
             public.place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) as key,
           i.trip_id
    from public.itinerary_items i
    where i.category in ('stay', 'activity') and coalesce(i.details ->> 'idea', 'false') <> 'true'
    union
    select 'lounge', i.details ->> 'loungeId', i.trip_id
    from public.itinerary_items i where i.details ? 'loungeId'
    union
    select 'city', public.place_city_key(i.details ->> 'location'), i.trip_id
    from public.itinerary_items i where public.place_city_key(i.details ->> 'location') is not null
  ),
  trips_in as (select kind, key, count(distinct trip_id)::integer as trips from place_trips group by kind, key),
  votes as (
    select 'place'::text as kind, r.city_key || '/' || r.slug as key,
           count(*) filter (where r.vote = 1)::integer as ups, count(*) filter (where r.vote = -1)::integer as downs
    from public.place_reviews r group by 2
    union all
    select 'lounge', r.lounge_id,
           count(*) filter (where r.vote = 1)::integer, count(*) filter (where r.vote = -1)::integer
    from public.lounge_reviews r group by 2
    union all
    select v.kind, v.key,
           count(*) filter (where v.vote = 1)::integer, count(*) filter (where v.vote = -1)::integer
    from public.content_votes v group by 1, 2
  ),
  -- Trips themselves: hearts live in trip_likes, copies in copied_from_id.
  trip_rows as (
    select 'trip'::text as kind, t.id::text as key, t.title as name,
           (select count(*) from public.trip_likes l where l.trip_id = t.id)::integer as hearts,
           (select count(*) from public.trips c where c.copied_from_id = t.id)::integer as copies
    from public.trips t
  ),
  things as (
    select kind, key from hearts
    union select kind, key from trips_in
    union select kind, key from votes
  )
select x.kind, x.key, h.name,
       coalesce(h.hearts, 0) as hearts, coalesce(t.trips, 0) as trips,
       coalesce(v.ups, 0) as ups, coalesce(v.downs, 0) as downs, 0 as copies,
       3 * coalesce(h.hearts, 0) + 4 * coalesce(t.trips, 0) + 2 * coalesce(v.ups, 0) - 2 * coalesce(v.downs, 0) as score
from things x
left join hearts h on h.kind = x.kind and h.key = x.key
left join trips_in t on t.kind = x.kind and t.key = x.key
left join votes v on v.kind = x.kind and v.key = x.key
union all
select kind, key, name, hearts, 0, 0, 0, copies, 3 * hearts + 4 * copies
from trip_rows where hearts + copies > 0;

revoke all on public.content_signals from public, anon, authenticated;

notify pgrst, 'reload schema';
