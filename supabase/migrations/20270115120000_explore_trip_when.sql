-- Explore → Trips (2026-12-17): the real trip count, and a When filter (past / happening now / upcoming).
-- Paste into the Supabase SQL Editor and click Run. Safe to run more than once. Takes a few seconds.
--
-- * The trip count stopped at 1,000 (search_trips counted no further, to stay fast at millions of trips), so
--   Explore showed "1,001 trips" with ~4,000 on the site. Search itself always covered every trip. Now it counts
--   up to 100,000, which stays well under a second on the index, and only past that reads "100,000+".
-- * explore_trips carries each trip's dates (copied from trips by the fill trigger, kept in step when the dates
--   change), so search_trips can filter by when the trip happens. Trips with no dates match none of the three.
-- * search_trips gets one more parameter, p_when. The old 15-parameter version is dropped first so the app's
--   calls never match two versions. Don't re-run scale-database.sql or trips-most-saved.sql after this.

-- 1. Dates on the index -----------------------------------------------------------------------------------------

alter table public.explore_trips
  add column if not exists start_date date,
  add column if not exists end_date date;

create or replace function public.explore_trips_fill() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  select tr.visibility, tr.hidden_at, tr.owner_id, tr.created_at, tr.like_count, tr.copy_count, tr.featured_at,
         tr.start_date, tr.end_date
    into t from public.trips tr where tr.id = new.trip_id;
  if found then
    new.visible := public.trip_is_discoverable(t.visibility, t.hidden_at, t.owner_id);
    new.featured := t.featured_at is not null;
    new.score := t.like_count + 3 * t.copy_count;
    new.like_count := t.like_count;
    new.copy_count := t.copy_count;
    new.owner_id := t.owner_id;
    new.created_at := t.created_at;
    new.start_date := t.start_date;
    new.end_date := coalesce(t.end_date, t.start_date);
  end if;
  return new;
end;
$$;

-- When a trip's visibility, saves, copies, featured flag or dates change, its index rows follow.
create or replace function public.explore_trip_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.visibility, new.hidden_at, new.featured_at, new.like_count, new.copy_count, new.owner_id, new.start_date, new.end_date)
     is distinct from (old.visibility, old.hidden_at, old.featured_at, old.like_count, old.copy_count, old.owner_id, old.start_date, old.end_date) then
    update public.explore_trips set built_at = built_at where trip_id = new.id;
    if (new.visibility, new.hidden_at, new.featured_at, new.like_count, new.copy_count, new.owner_id)
       is distinct from (old.visibility, old.hidden_at, old.featured_at, old.like_count, old.copy_count, old.owner_id) then
      update public.explore_trip_cities set counted = counted where trip_id = new.id;
    end if;
  end if;
  return null;
end;
$$;

-- Fill the dates once (the triggers keep them right from now on).
update public.explore_trips set built_at = built_at;

create index if not exists explore_trips_start on public.explore_trips (start_date) where visible;
create index if not exists explore_trips_end on public.explore_trips (end_date) where visible;
analyze public.explore_trips;

-- 2. search_trips: When filter + a count that goes to 100,000 -----------------------------------------------------

drop function if exists public.search_trips(text, text[], text, text, text[], text[], text[], text[], smallint[], text[], uuid[], uuid, text, integer, integer);

create or replace function public.search_trips(
  p_to_key text default null, p_to_words text[] default null, p_from_key text default null, p_from_text text default null,
  p_from_names text[] default null, p_lengths text[] default null, p_months text[] default null, p_styles text[] default null,
  p_budgets smallint[] default null, p_stops text[] default null, p_owners uuid[] default null, p_exclude_owner uuid default null,
  p_sort text default 'popular', p_limit integer default 30, p_offset integer default 0, p_when text[] default null)
returns table(trip_id uuid, facts jsonb, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  lim int := least(greatest(p_limit, 1), 200);
  off int := greatest(p_offset, 0);
  cap int := greatest(100000, off + lim);
  pats text[] := case when p_to_words is not null then array(select '%' || w || '%' from unnest(p_to_words) w) end;
  w text := 'e.visible';
  o text;
begin
  if p_to_key is not null then
    w := w || ' and (e.place_keys @> array[$1]' || case when pats is not null then ' or e.words like all ($2)' else '' end || ')';
  elsif pats is not null then
    w := w || ' and e.words like all ($2)';
  end if;
  if p_from_key is not null then w := w || ' and e.from_keys @> array[$3]'; end if;
  if p_from_text is not null then w := w || ' and exists (select 1 from unnest(e.from_names) n where n like $4 || ''%'')'; end if;
  if p_from_names is not null then w := w || ' and e.from_names && $5'; end if;
  if p_lengths is not null then w := w || ' and e.trip_length = any ($6)'; end if;
  if p_months is not null then w := w || ' and e.trip_month = any ($7)'; end if;
  if p_styles is not null then w := w || ' and e.styles && $8'; end if;
  if p_budgets is not null then w := w || ' and e.budget = any ($9)'; end if;
  if p_stops is not null then w := w || ' and e.stops = any ($10)'; end if;
  -- A few people's trips: start from theirs (owner index), not from the whole sorted list.
  if p_owners is not null then w := w || ' and e.trip_id in (select x.trip_id from public.explore_trips x where x.visible and x.owner_id = any ($11) offset 0)'; end if;
  if p_exclude_owner is not null then w := w || ' and e.owner_id <> $12'; end if;
  -- When: ended before today, on today, or starting after today. Trips without dates match none.
  if p_when is not null and cardinality(p_when) > 0 then
    w := w || ' and ((''past'' = any ($16) and e.end_date < current_date)'
            || ' or (''now'' = any ($16) and e.start_date <= current_date and e.end_date >= current_date)'
            || ' or (''upcoming'' = any ($16) and e.start_date > current_date))';
  end if;
  o := case p_sort
    when 'newest' then 'e.created_at desc, e.score desc, e.trip_id'
    when 'copied' then 'e.copy_count desc, e.score desc, e.trip_id'
    when 'saved' then 'e.like_count desc, e.score desc, e.trip_id'
    else 'e.featured desc, e.score desc, e.trip_id'
  end;
  return query execute format($q$
    with page as (
      select e.trip_id, e.facts, row_number() over () as n
      from (select e.trip_id, e.facts from public.explore_trips e where %1$s order by %2$s limit $13 offset $14) e
    ),
    counted as (select count(*) as n from (select 1 from public.explore_trips e where %1$s limit $15) x)
    select p.trip_id, p.facts, c.n from page p, counted c order by p.n
  $q$, w, o)
  using p_to_key, pats, p_from_key, p_from_text, p_from_names, p_lengths, p_months, p_styles, p_budgets, p_stops,
        p_owners, p_exclude_owner, lim, off, cap + 1, p_when;
end;
$$;
revoke all on function public.search_trips(text, text[], text, text, text[], text[], text[], text[], smallint[], text[], uuid[], uuid, text, integer, integer, text[]) from public;
grant execute on function public.search_trips(text, text[], text, text, text[], text[], text[], text[], smallint[], text[], uuid[], uuid, text, integer, integer, text[]) to anon, authenticated, service_role;

notify pgrst, 'reload schema';

-- Check: select count(*) filter (where visible) as on_explore, count(*) filter (where visible and start_date is null) as no_dates
--        from public.explore_trips;
