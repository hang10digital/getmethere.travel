-- Places and ideas (src/lib/plan-kind.ts).
--
-- A plan can now name the real place it happens at, separately from its title: "Dinner in Old Town"
-- with Café Coyote picked for it keeps details.placeName = 'Café Coyote'. A plan the traveller kept as a
-- loose idea has details.idea = true and isn't any place's.
--
-- thing_stats() counts a place's trips by that place name when there is one, and skips ideas, so
-- "In N trips" on Café Coyote's page counts that dinner. Nothing else changes; safe to run more than once.

create or replace function public.thing_stats(p_kind text, p_keys text[])
returns table(key text, hearts integer, trips integer, rating numeric, ratings integer)
language plpgsql stable security definer
set search_path to ''
as $_$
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
$_$;
