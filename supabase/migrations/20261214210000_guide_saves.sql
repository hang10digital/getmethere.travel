-- Saving our written guides (2026-12-14). The city and neighbourhood guides (/places/<city>/guide)
-- get the same Save bookmark as cities and places, so they show in My travel -> Saved -> Guides, and
-- can be kept with a trip (Saved for this trip on its Ideas tab).
--
-- * hearts.kind also takes 'guide' (key: the guide's key, "san diego" or "san diego|little-italy").
-- * trip_resources.kind also takes 'guide' (same key).
-- * thing_stats('guide', ...) returns how many people saved each guide.
--
-- Needs experience-votes.sql and trip-resource-flights.sql first. Safe to run more than once.

alter table public.hearts drop constraint if exists hearts_kind_check;
alter table public.hearts add constraint hearts_kind_check
  check (kind in ('place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide'));

alter table public.trip_resources drop constraint if exists trip_resources_kind_check;
alter table public.trip_resources add constraint trip_resources_kind_check
  check (kind in ('city', 'area', 'list', 'day', 'flight', 'guide'));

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
  if p_kind not in ('place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide') or keys is null then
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
  elsif p_kind in ('area', 'city', 'experience') then
    reviews_q := $q$
      select v.key, null::numeric as avg, 0 as n,
             count(*) filter (where v.vote = 1)::integer as up, count(*) filter (where v.vote = -1)::integer as down
      from public.content_votes v where v.kind = $2 and v.key = any($1) group by 1 $q$;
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

notify pgrst, 'reload schema';
