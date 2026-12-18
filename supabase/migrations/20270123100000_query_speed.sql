-- Speed audit (2026-12-18): missing indexes and two functions that did far more work than they needed.
-- Safe to re-run. Same results as before: only how they are found changes.
--
-- 1. Sample days search (search_days): it counted saves / trips added to / votes again for every day before
--    picking 24, and "added" and "not from the AI planner" had no index. Local test with 50,000 days:
--    110-220 s before, about 1 s after, identical results. Now plpgsql so each call is planned with its own
--    filters (as plain SQL its generic plan took 22 s on a word search).
-- 2. data_status_public() runs on every page load for every visitor. It read every data record; now it
--    reads only removed records and confirmed fixes (300,000 records locally: 447 ms -> 21 ms).
-- 3. ai_drafts.trip_id had no index (search_days checks it per day; deleting a trip scanned all drafts).

create index if not exists trip_resources_thing on public.trip_resources (kind, key);
create index if not exists ai_drafts_trip on public.ai_drafts (trip_id) where trip_id is not null;

create index if not exists data_records_removed on public.data_records (kind, key) where status = 'removed';
create index if not exists data_reports_confirmed on public.data_reports (kind, key) where status = 'confirmed' and value is not null;

create or replace function public.data_status_public()
returns table (kind text, key text, removed boolean, fixes jsonb)
language sql stable security definer set search_path = 'public' as $$
  -- Only the records it returns are read (removed ones, and ones with a confirmed fix), through the two
  -- partial indexes above, instead of every record on every page load.
  with picked as (
    select r.kind, r.key from data_records r where r.status = 'removed'
    union
    select d.kind, d.key from data_reports d where d.status = 'confirmed' and d.value is not null
  )
  select r.kind, r.key, r.status = 'removed' as removed,
    coalesce((
      select jsonb_agg(jsonb_build_object('field', d.field, 'value', d.value, 'source', d.confirmed_url, 'at', d.checked_at::date) order by d.checked_at desc)
      from data_reports d
      where d.kind = r.kind and d.key = r.key and d.status = 'confirmed' and d.value is not null
    ), '[]'::jsonb) as fixes
  from picked p
  join data_records r on r.kind = p.kind and r.key = p.key;
$$;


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
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  -- Saves, trips it was added to and net votes per day, counted once in one pass each (they were counted
  -- again for every day: 3+ minutes at 50,000 days in a local test).
  with hs as materialized (select h.key, count(*) as n from public.hearts h where h.kind = 'day' group by h.key),
  rs as materialized (select r.key, count(distinct r.trip_id) as n from public.trip_resources r where r.kind = 'day' group by r.key),
  vs as materialized (
    select v.key, sum(v.vote) as n from public.content_votes v
    where v.kind = 'day' and v.vote is not null and public.votes_count_for(v.user_id)
    group by v.key
  ),
  hits as (
    select d.trip_id, d.city_key, d.day_id, d.day, d.title, d.styles, d.items, d.stops,
           t.like_count + 3 * t.copy_count as liked, t.created_at as trip_created,
           coalesce(hs.n, 0)::integer as saves,
           coalesce(rs.n, 0)::integer as added,
           coalesce(vs.n, 0)::integer as net,
           row_number() over (partition by d.trip_id order by d.stops desc, d.day) as nth
    from public.explore_days d
    join public.trips t on t.id = d.trip_id
    join auth.users u on u.id = t.owner_id
    left join public.explore_trips e on e.trip_id = d.trip_id
    left join hs on hs.key = d.city_key || '|' || d.day_id
    left join rs on rs.key = d.city_key || '|' || d.day_id
    left join vs on vs.key = d.city_key || '|' || d.day_id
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
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end;
$$;


grant execute on function public.search_days(text, text[], text[], text[], text[], text[], smallint[], text[], text, int, int) to anon, authenticated;
grant execute on function public.data_status_public() to anon, authenticated;

analyze public.trip_resources;
analyze public.ai_drafts;
analyze public.data_records;
analyze public.data_reports;

notify pgrst, 'reload schema';

select 'Query speed fixes ready. No app deploy or index rebuild needed.' as result;
