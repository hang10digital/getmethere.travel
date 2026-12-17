-- Faster place search as you type (Add a stay / Add a plan).
--
-- search_places() counted "trips that include this place" with one scan of every plan PER result row,
-- so a search with results ran past the 3 s statement timeout and the app fell back to a slower
-- second query before it could even ask Google. Now:
--   1. the plan place-key index from place-search.sql is (re)made if it's missing, and
--   2. the trip counts are worked out in one pass for all shown rows.
-- Same results and columns as before. Safe to run more than once.

create index if not exists itinerary_items_place_key on public.itinerary_items (
  (coalesce(public.place_city_key(details ->> 'location'), 'anywhere') || '/' ||
   public.place_slug(coalesce(nullif(trim(details ->> 'placeName'), ''), title)))
) where category in ('stay', 'activity');

analyze public.itinerary_items;

drop function if exists public.search_places(text, text, text, int);

create function public.search_places(
  p_q text,
  p_category text default null,
  p_city text default null,
  p_limit int default 6
)
returns table(
  city_key text, slug text, name text, category text, subtype text, location text, google_place_id text,
  saves integer, ups integer, downs integer, trips integer
)
language plpgsql stable security definer
set search_path to ''
as $fn$
declare
  typed text := left(trim(coalesce(p_q, '')), 80);
  s text := public.place_slug(left(trim(coalesce(p_q, '')), 80));
  city text := nullif(lower(trim(split_part(coalesce(p_city, ''), ',', 1))), '');
  n int := least(greatest(coalesce(p_limit, 6), 1), 10);
begin
  if length(s) < 2 or (city is null and length(s) < 3) then
    return;
  end if;
  -- Run as dynamic SQL so each search gets a plan for its own letters (the trigram indexes need that).
  return query execute $q$
    with hit as (
      -- Matches in the town the plan is in (Where), then anywhere.
      (select p.city_key, p.slug, p.name, p.category, p.subtype, p.location, p.google_place_id
        from public.places p
        where $3 is not null and p.city_key = $3
          and (p.slug like '%' || $2 || '%' or $1 operator(extensions.<%) p.name)
          and ($4 is null or p.category = $4)
        limit 60)
      union
      (select p.city_key, p.slug, p.name, p.category, p.subtype, p.location, p.google_place_id
        from public.places p
        where length($2) >= 3
          and (p.slug like '%' || $2 || '%' or $1 operator(extensions.<%) p.name)
          and ($4 is null or p.category = $4)
        limit 200)
    ),
    shown as (
      select h.*
      from hit h
      where not exists (
        -- Kept out of Explore by an admin (everyday stops).
        select 1 from public.site_content c
        where c.kind = 'place' and c.key = h.city_key || '/' || h.slug and (c.data ->> 'hidden') = 'true'
      )
        -- "Lunch at Liberty Public Market": the real place is its own row.
        and not (h.category = 'activity' and public.place_plan_title(h.name))
      order by
        (h.city_key = $3) desc nulls last,
        (h.slug like $2 || '%') desc,
        extensions.word_similarity($1, h.name) desc,
        h.google_place_id is null,
        h.name
      limit $5
    ),
    -- Trips per shown place in ONE pass over the plans (it was one pass per row, which timed out).
    plan_trips as (
      select k.key, count(distinct k.trip_id)::integer as n
      from (
        select it.trip_id,
          coalesce(public.place_city_key(it.details ->> 'location'), 'anywhere') || '/' ||
            public.place_slug(coalesce(nullif(trim(it.details ->> 'placeName'), ''), it.title)) as key
        from public.itinerary_items it
        where it.category in ('stay', 'activity')
          and coalesce(it.details ->> 'idea', 'false') <> 'true'
          and (coalesce(public.place_city_key(it.details ->> 'location'), 'anywhere') || '/' ||
               public.place_slug(coalesce(nullif(trim(it.details ->> 'placeName'), ''), it.title)))
              in (select s2.city_key || '/' || s2.slug from shown s2)
      ) k
      group by k.key
    )
    select s.city_key, s.slug, s.name, s.category, s.subtype, s.location, s.google_place_id,
      (select count(distinct u.user_id)::integer from (
         select hh.user_id from public.hearts hh where hh.kind = 'place' and hh.key = s.city_key || '/' || s.slug
         union
         select l.owner_id from public.list_items i join public.lists l on l.id = i.list_id
         where i.place_key = s.city_key || '/' || s.slug
       ) u),
      (select count(*)::integer from public.place_reviews r
        where r.city_key = s.city_key and r.slug = s.slug and r.vote = 1),
      (select count(*)::integer from public.place_reviews r
        where r.city_key = s.city_key and r.slug = s.slug and r.vote = -1),
      coalesce(pt.n, 0)
    from shown s left join plan_trips pt on pt.key = s.city_key || '/' || s.slug
    order by (s.city_key = $3) desc nulls last, (s.slug like $2 || '%') desc,
      extensions.word_similarity($1, s.name) desc, s.google_place_id is null, s.name
  $q$ using typed, s, city, p_category, n;
end;
$fn$;

revoke all on function public.search_places(text, text, text, int) from public;
grant execute on function public.search_places(text, text, text, int) to anon, authenticated;

notify pgrst, 'reload schema';
