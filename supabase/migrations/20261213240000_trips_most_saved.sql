-- Discover → Trips: a "Most saved" sort (2026-12-13), by how many travellers saved each trip
-- (trips.like_count). Same function as explore-index.sql otherwise. Safe to run more than once.

-- Explore → Trips. Each filter is optional; lists match any of their values. Returns one page,
-- with the total in every row, and each trip's facts.
create or replace function public.search_trips(
  p_to_key text default null,       -- a place we know: 'c:lisbon', 'n:portugal', 'k:europe'...
  p_to_words text[] default null,   -- otherwise words that must all be in the trip (lower case, no accents)
  p_from_key text default null,
  p_from_text text default null,    -- a starting place we don't know: matches the start of its name
  p_from_names text[] default null, -- home and nearby places (lower case), for Home's "Leaving from near you"
  p_lengths text[] default null,
  p_months text[] default null,
  p_styles text[] default null,
  p_budgets smallint[] default null,
  p_stops text[] default null,
  p_owners uuid[] default null,
  p_exclude_owner uuid default null,
  p_sort text default 'popular',
  p_limit int default 30,
  p_offset int default 0
) returns table (trip_id uuid, facts jsonb, total bigint)
language sql stable security definer set search_path = '' as $$
  with hits as (
    select e.trip_id, e.facts, t.featured_at, t.like_count, t.copy_count, t.created_at
    from public.explore_trips e
    join public.trips t on t.id = e.trip_id
    where t.visibility = 'public' and t.hidden_at is null
      and t.owner_id not in (select s.user_id from public.user_suspensions s)
      -- A known place matches by key or by its name in the words; anything else needs all its words.
      and case
        when p_to_key is not null then e.place_keys @> array[p_to_key]
          or (p_to_words is not null and e.words like all (array(select '%' || w || '%' from unnest(p_to_words) w)))
        when p_to_words is not null then e.words like all (array(select '%' || w || '%' from unnest(p_to_words) w))
        else true
      end
      and (p_from_key is null or e.from_keys @> array[p_from_key])
      and (p_from_text is null or exists (select 1 from unnest(e.from_names) n where n like p_from_text || '%'))
      and (p_from_names is null or e.from_names && p_from_names)
      and (p_lengths is null or e.trip_length = any (p_lengths))
      and (p_months is null or e.trip_month = any (p_months))
      and (p_styles is null or e.styles && p_styles)
      and (p_budgets is null or e.budget = any (p_budgets))
      and (p_stops is null or e.stops = any (p_stops))
      and (p_owners is null or t.owner_id = any (p_owners))
      and (p_exclude_owner is null or t.owner_id <> p_exclude_owner)
  )
  select h.trip_id, h.facts, count(*) over () as total
  from hits h
  order by
    case when p_sort = 'popular' then h.featured_at is null end,
    case when p_sort = 'newest' then h.created_at end desc,
    case when p_sort = 'copied' then h.copy_count end desc,
    case when p_sort = 'saved' then h.like_count end desc,
    h.like_count + 3 * h.copy_count desc, h.trip_id
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
$$;

notify pgrst, 'reload schema';
