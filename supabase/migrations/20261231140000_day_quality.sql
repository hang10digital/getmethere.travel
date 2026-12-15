-- Sample day quality bar (Discover → Sample days). Mark (2026-12-15): a sample day must be a day someone
-- actually had, not a day thrown together while dreaming up a trip. Replaces search_days() from
-- discover-filters.sql (run that first). Same arguments and columns, so the app needs no change.
-- Safe to run more than once. No Explore index rebuild needed (a rebuild after the app deploy also drops
-- days whose stops are mostly loose ideas).
--
-- A day is listed only when:
-- * it happened: the trip's dates are over, or the trip is booked (a dated flight/ride or stay with a
--   confirmation number). Our own sample travellers (@…samples.getmethere.travel, @friends.…) skip this
--   check until real trips fill Discover;
-- * it holds together: 3+ stops, at least half with times, no two stops at the same time;
-- * it isn't straight from the AI trip planner: an AI-made trip counts only once its dates are over;
-- * its owner is a trusted account (votes_count_for: confirmed email, a week old, some activity).
--
-- Ranked by: 👍 minus 👎 from trusted voters (content_votes kind 'day'), saves, and how many trips have
-- added the day (trip_resources kind 'day'), x2. Then the old tie-breaks.

drop function if exists public.search_days(text, text[], text[], text[], text[], text[], smallint[], text[], text, int, int);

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
           (select count(distinct r.trip_id) from public.trip_resources r where r.kind = 'day' and r.key = d.city_key || '|' || d.day_id)::integer as added,
           (select coalesce(sum(v.vote), 0) from public.content_votes v
             where v.kind = 'day' and v.key = d.city_key || '|' || d.day_id and v.vote is not null and public.votes_count_for(v.user_id))::integer as net,
           row_number() over (partition by d.trip_id order by d.stops desc, d.day) as nth
    from public.explore_days d
    join public.trips t on t.id = d.trip_id
    join auth.users u on u.id = t.owner_id
    left join public.explore_trips e on e.trip_id = d.trip_id
    cross join lateral (
      select min(x ->> 'tm') as first_at, max(x ->> 'tm') as last_at,
             count(*) filter (where (x ->> 'tm') ~ '^\d{2}:\d{2}') as timed,
             count(distinct left(x ->> 'tm', 5)) filter (where (x ->> 'tm') ~ '^\d{2}:\d{2}') as times
      from jsonb_array_elements(d.items) x
    ) tm
    cross join lateral (
      select coalesce(t.end_date < current_date, false) as over,
             u.email ~* '@([a-z-]*samples\.|friends\.)getmethere\.travel$' as sample
    ) w
    where t.visibility = 'public' and t.hidden_at is null
      and t.owner_id not in (select s.user_id from public.user_suspensions s)
      -- Holds together.
      and d.stops >= 3 and tm.timed * 2 >= d.stops and tm.times = tm.timed
      -- Happened (or booked).
      and (w.over or w.sample or exists (
        select 1 from public.itinerary_items i
        where i.trip_id = t.id and i.category in ('travel', 'stay') and i.day is not null
          and coalesce(trim(i.details ->> 'confirmation'), '') <> ''))
      -- Not straight from the AI planner.
      and (w.over or not exists (select 1 from public.ai_drafts a where a.trip_id = t.id))
      -- A trusted owner.
      and (w.sample or public.votes_count_for(t.owner_id))
      and case
        when p_to_key is not null then d.place_keys @> array[p_to_key]
          or (p_to_words is not null and d.words like all (array(select '%' || w2 || '%' from unnest(p_to_words) w2)))
        when p_to_words is not null then d.words like all (array(select '%' || w2 || '%' from unnest(p_to_words) w2))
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
    h.net + h.saves + 2 * h.added desc, h.nth, h.liked desc, h.stops desc, h.trip_id, h.day_id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

grant execute on function public.search_days(text, text[], text[], text[], text[], text[], smallint[], text[], text, int, int) to anon, authenticated;

notify pgrst, 'reload schema';

select 'Sample day quality bar ready. No Explore index rebuild needed (one after the app deploy also drops idea-heavy days).' as result;
