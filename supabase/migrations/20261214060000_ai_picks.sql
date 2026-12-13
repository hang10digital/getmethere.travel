-- AI picks: what our travellers love in a city, for the AI trip planner and trip assistant.
--
-- ai_city_picks(cities, limit): the best-loved places in our catalog for up to 8 cities (or regions /
-- countries, matched on the place's location), ranked by the same score as Explore (hearts, trips, votes).
-- Only public totals and catalog names, never who saved or visited what. The one personal bit is `mine`:
-- whether the signed-in traveller saved the place themselves (their own hearts and lists).
--
-- Needs hearts-everywhere.sql (content_signals) first. Safe to run more than once.

drop function if exists public.ai_city_picks(text[], integer);

create function public.ai_city_picks(p_cities text[], p_limit integer default 30)
returns table(name text, category text, subtype text, location text, google_place_id text,
              hearts integer, trips integer, ups integer, downs integer, mine boolean)
language sql stable security definer
set search_path to ''
as $$
  with wanted as (
    select distinct lower(trim(split_part(c, ',', 1))) as q
    from unnest(p_cities[1:8]) c
    where length(trim(split_part(c, ',', 1))) >= 2
  ),
  hit as (
    select p.city_key, p.slug, p.name, p.category, p.subtype, p.location, p.google_place_id
    from public.places p
    where exists (
      select 1 from wanted w
      where p.city_key = w.q
        -- Regions and countries ("Japan", "Tuscany"): places whose location names them.
        or (length(w.q) >= 4 and lower(coalesce(p.location, '')) like '%' || w.q || '%')
    )
    and not exists (
      select 1 from public.site_content c
      where c.kind = 'place' and c.key = p.city_key || '/' || p.slug and (c.data ->> 'hidden') = 'true'
    )
  ),
  mine as (
    select h.key from public.hearts h where h.kind = 'place' and h.user_id = auth.uid()
    union
    select i.place_key from public.list_items i join public.lists l on l.id = i.list_id where l.owner_id = auth.uid()
  )
  select h.name, h.category, h.subtype, h.location, h.google_place_id,
         coalesce(s.hearts, 0), coalesce(s.trips, 0), coalesce(s.ups, 0), coalesce(s.downs, 0),
         exists (select 1 from mine m where m.key = h.city_key || '/' || h.slug)
  from hit h
  left join public.content_signals s on s.kind = 'place' and s.key = h.city_key || '/' || h.slug
  where coalesce(s.score, 0) > 0 or exists (select 1 from mine m where m.key = h.city_key || '/' || h.slug)
  order by exists (select 1 from mine m where m.key = h.city_key || '/' || h.slug) desc,
           coalesce(s.score, 0) desc, h.name
  limit least(greatest(coalesce(p_limit, 30), 1), 60);
$$;

revoke all on function public.ai_city_picks(text[], integer) from public;
grant execute on function public.ai_city_picks(text[], integer) to authenticated;

notify pgrst, 'reload schema';
