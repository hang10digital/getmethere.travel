-- Hearts everywhere (2026-12-13). People can heart cities, neighbourhoods, lists and sample days as
-- well as places and lounges, and every interaction feeds one popularity signal we can rank content by.
--
-- * hearts.kind also takes 'city' (key: city key, "san diego"), 'area' ("<city key>|<area slug>"),
--   'list' (the list's id) and 'day' ("<city key>|<yyyy-mm-dd>~<trip id>").
-- * thing_stats() answers for the new kinds too (hearts only; they have no trips or votes).
-- * content_signals: one row per thing with its hearts, trips, votes and copies, and a score.
--   Admin only (it bypasses row security), never readable by anon or signed-in users directly.
-- * popular_things(kind, limit): the top things of one kind by score, public totals only. Only
--   public lists and public, unhidden trips (and days from them) are ever returned, and a place is
--   returned only under a name someone saw on a public page (a heart or a public list).
--
-- Needs hearts.sql, lists.sql, votes.sql and vote-totals.sql first. Safe to run more than once.

-- 1. New kinds of heart --------------------------------------------------------------------------

alter table public.hearts drop constraint if exists hearts_kind_check;
alter table public.hearts add constraint hearts_kind_check
  check (kind in ('place', 'lounge', 'city', 'area', 'list', 'day'));
-- City keys can be short ("ny"), so a key needs only one character now.
alter table public.hearts drop constraint if exists hearts_key_check;
alter table public.hearts add constraint hearts_key_check check (char_length(key) between 1 and 220);

-- 2. thing_stats() for every kind ----------------------------------------------------------------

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

-- 3. One popularity signal across the site -------------------------------------------------------
--
-- Score weights (tune here; the app only reads the score):
--   heart (or putting a place on a list) 3 · in a trip 4 · copied 4 · vote up +2 · vote down -2

drop view if exists public.content_signals;

create view public.content_signals as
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

-- Reads every heart and private trip: no direct access for app users (Supabase grants new views by default).
revoke all on public.content_signals from public, anon, authenticated;

-- The top things of one kind, safe for anyone to read: totals and public names only.
create or replace function public.popular_things(p_kind text, p_limit integer default 50)
returns table(key text, name text, hearts integer, trips integer, ups integer, downs integer, copies integer, score integer)
language sql stable security definer
set search_path to ''
as $$
  select s.key,
         coalesce(s.name, l.title, t.title) as name,
         s.hearts, s.trips, s.ups, s.downs, s.copies, s.score
  from public.content_signals s
  left join public.lists l on s.kind = 'list' and l.id::text = s.key
  left join public.trips t on t.id::text = case
      when s.kind = 'trip' then s.key
      when s.kind = 'day' then split_part(s.key, '~', 2)
    end
  where s.kind = p_kind
    and s.score > 0
    -- Lists: public ones only. Trips and their days: public, unhidden ones only.
    and (s.kind <> 'list' or l.visibility = 'public')
    and (s.kind not in ('trip', 'day') or (t.visibility = 'public' and t.hidden_at is null))
    -- Places: only under a name someone saw on a public page.
    and (s.kind <> 'place' or s.name is not null)
  order by s.score desc, s.hearts desc, s.key
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

revoke all on function public.popular_things(text, integer) from public;
grant execute on function public.popular_things(text, integer) to anon, authenticated;

notify pgrst, 'reload schema';
