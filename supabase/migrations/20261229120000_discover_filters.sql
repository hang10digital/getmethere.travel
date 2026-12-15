-- More filters on Discover → Lists and Sample days (2026-12-15).
--
-- Sample days get Month, Who it suits, Budget and Time of day, on top of Style and Pace:
-- * Month: the month the day was on.
-- * Who it suits: the trip's own styles (Family, Romantic = couples, Friends, Solo), from explore_trips.
-- * Budget: the trip's budget ($ to $$$$), from explore_trips.
-- * Time of day: 'early' (first stop before 9am), 'late' (first stop at noon or later),
--   'evening' (a stop at 8pm or later). Worked out from the stop times explore_days already keeps.
--
-- Lists get Kind, Size, Made by and Type:
-- * Kind: what most of the list is: 'eat' (restaurants, cafes, bars, nightlife), 'stay' (hotels and other
--   stays) or 'see' (everything else: museums, tours, beaches, hikes...).
-- * Size: 'short' (up to 5 places), 'mid' (6 to 10), 'long' (11 or more).
-- * Made by: 'local' (the owner's home town is the list's city) or 'visitor'. Owners with a private
--   profile count as neither, so the filter never gives away where they live.
-- * Type: 'ranked' (a numbered top list) or 'picks' (in no order).
--
-- No new columns: everything comes from data the Explore index and lists already hold, so the Explore
-- index does NOT need another rebuild. Replaces search_lists() and search_days() from
-- discover-lists-days.sql (run that first). Safe to run more than once.

drop function if exists public.search_lists(text, text[], text, int, int);
drop function if exists public.search_days(text, text[], text[], text[], text, int, int);
drop function if exists public.search_lists(text, text[], text[], text[], text[], text[], text, int, int);
drop function if exists public.search_days(text, text[], text[], text[], text[], text[], smallint[], text[], text, int, int);

-- 1. Discover → Lists ----------------------------------------------------------------------------------

create or replace function public.search_lists(
  p_to_key text default null,
  p_to_words text[] default null,
  p_kinds text[] default null,   -- 'eat', 'see', 'stay'
  p_sizes text[] default null,   -- 'short', 'mid', 'long'
  p_makers text[] default null,  -- 'local', 'visitor'
  p_types text[] default null,   -- 'ranked', 'picks'
  p_sort text default 'popular',
  p_limit int default 24,
  p_offset int default 0
) returns table (list_id uuid, saves integer, places integer, total bigint)
language sql stable security definer set search_path = '' as $$
  with inside as (
    select distinct c.city_key from public.explore_trip_cities c
    where p_to_key is not null and c.place_keys @> array[p_to_key]
  ),
  hits as (
    select l.id, l.created_at, l.updated_at, l.ranked,
           (select count(*) from public.hearts h where h.kind = 'list' and h.key = l.id::text)::integer as saves,
           n.places, n.kind,
           case
             when p.profile_visibility = 'private' or coalesce(trim(p.home_city), '') = '' then null
             when lower(trim(split_part(p.home_city, ',', 1))) = l.city_key then 'local'
             else 'visitor'
           end as maker
    from public.lists l
    join public.profiles p on p.id = l.owner_id
    cross join lateral (
      select count(*)::integer as places,
             case
               when count(*) filter (where k = 'stay') >= greatest(count(*) filter (where k = 'eat'), count(*) filter (where k = 'see')) then 'stay'
               when count(*) filter (where k = 'eat') >= count(*) filter (where k = 'see') then 'eat'
               else 'see'
             end as kind
      from (
        select case
                 when i.category = 'stay' then 'stay'
                 when i.subtype in ('food', 'restaurant', 'cafe', 'bar', 'nightlife', 'drinks') then 'eat'
                 else 'see'
               end as k
        from public.list_items i where i.list_id = l.id
      ) x
    ) n
    where l.visibility = 'public'
      and l.owner_id not in (select s.user_id from public.user_suspensions s)
      and n.places > 0
      and case
        when p_to_key is not null then l.city_key in (select city_key from inside)
          or (p_to_words is not null and lower(l.title || ' ' || l.city_key) like all (array(select '%' || w || '%' from unnest(p_to_words) w)))
        when p_to_words is not null then lower(l.title || ' ' || l.city_key || ' ' || coalesce(l.intro, '')) like all (array(select '%' || w || '%' from unnest(p_to_words) w))
        else true
      end
  )
  select h.id, h.saves, h.places, count(*) over () as total
  from hits h
  where (p_kinds is null or h.kind = any (p_kinds))
    and (p_sizes is null or (case when h.places <= 5 then 'short' when h.places >= 11 then 'long' else 'mid' end) = any (p_sizes))
    and (p_makers is null or h.maker = any (p_makers))
    and (p_types is null or (case when h.ranked then 'ranked' else 'picks' end) = any (p_types))
  order by
    case when p_sort = 'newest' then h.created_at end desc,
    h.saves desc, h.places desc, h.updated_at desc, h.id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

-- 2. Discover → Sample days -----------------------------------------------------------------------------

create or replace function public.search_days(
  p_to_key text default null,
  p_to_words text[] default null,
  p_styles text[] default null,
  p_paces text[] default null,
  p_months text[] default null,    -- 'January' ... 'December'
  p_who text[] default null,       -- trip styles: 'Family', 'Romantic', 'Friends', 'Solo'
  p_budgets smallint[] default null,
  p_times text[] default null,     -- 'early', 'late', 'evening'
  p_sort text default 'popular',
  p_limit int default 24,
  p_offset int default 0
) returns table (trip_id uuid, city_key text, day_id text, day date, title text, styles text[], items jsonb, saves integer, total bigint)
language sql stable security definer set search_path = '' as $$
  with hits as (
    select d.trip_id, d.city_key, d.day_id, d.day, d.title, d.styles, d.items, d.stops,
           t.like_count + 3 * t.copy_count as liked, t.created_at as trip_created,
           (select count(*) from public.hearts h where h.kind = 'day' and h.key = d.city_key || '|' || d.day_id)::integer as saves,
           row_number() over (partition by d.trip_id order by d.stops desc, d.day) as nth
    from public.explore_days d
    join public.trips t on t.id = d.trip_id
    left join public.explore_trips e on e.trip_id = d.trip_id
    cross join lateral (
      select min(x ->> 'tm') as first_at, max(x ->> 'tm') as last_at
      from jsonb_array_elements(d.items) x where (x ->> 'tm') ~ '^\d{2}:\d{2}'
    ) tm
    where t.visibility = 'public' and t.hidden_at is null
      and t.owner_id not in (select s.user_id from public.user_suspensions s)
      and case
        when p_to_key is not null then d.place_keys @> array[p_to_key]
          or (p_to_words is not null and d.words like all (array(select '%' || w || '%' from unnest(p_to_words) w)))
        when p_to_words is not null then d.words like all (array(select '%' || w || '%' from unnest(p_to_words) w))
        else true
      end
      and (p_styles is null or d.styles && p_styles)
      and (p_paces is null or (case when d.stops <= 3 then 'easy' when d.stops >= 6 then 'packed' else 'full' end) = any (p_paces))
      and (p_months is null or trim(to_char(d.day, 'Month')) = any (p_months))
      and (p_who is null or coalesce(e.styles, '{}') && p_who)
      and (p_budgets is null or e.budget = any (p_budgets))
      and (p_times is null
        or ('early' = any (p_times) and tm.first_at < '09:00')
        or ('late' = any (p_times) and tm.first_at >= '12:00')
        or ('evening' = any (p_times) and tm.last_at >= '20:00'))
  )
  select h.trip_id, h.city_key, h.day_id, h.day, h.title, h.styles, h.items, h.saves, count(*) over () as total
  from hits h
  order by
    case when p_sort = 'newest' then h.trip_created end desc,
    case when p_sort = 'newest' then h.day end,
    h.saves desc, h.nth, h.liked desc, h.stops desc, h.trip_id, h.day_id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

revoke all on function public.search_lists(text, text[], text[], text[], text[], text[], text, int, int),
  public.search_days(text, text[], text[], text[], text[], text[], smallint[], text[], text, int, int) from public;
grant execute on function public.search_lists(text, text[], text[], text[], text[], text[], text, int, int),
  public.search_days(text, text[], text[], text[], text[], text[], smallint[], text[], text, int, int) to anon, authenticated;

notify pgrst, 'reload schema';

select 'Discover list and day filters ready. No Explore index rebuild needed.' as result;
