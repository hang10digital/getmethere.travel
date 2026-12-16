-- Scale step 2 (2026-12-16): the Discover index is kept up to date by a server job, not an admin's browser.
--
-- Before: Admin → Content → Explore index → Build fetched every trip into the admin's browser and saved it back one
-- at a time. With millions of trips (or after FACTS_VERSION changes) that never finishes.
-- Now: https://getmethere.travel/api/explore-index works through what needs doing, 50 seconds at a time, using the same
-- code as the app. Supabase's scheduler calls it every 2 minutes, but only when there is work (so it costs nothing
-- on a quiet day). Planners' browsers still index their own trip a moment after each change, as before.
-- The Build button now just starts the server job and shows its progress.
--
-- Needs scale-rollups.sql (20270108100000) and flight-alerts.sql (flight_watch_key, the key the scheduler sends).
-- Safe to run more than once.

-- Trips that should be in the index but aren't (new public trips nobody has edited since).
create table if not exists public.explore_index_queue (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  queued_at timestamptz not null default now()
);
create index if not exists explore_index_queue_at on public.explore_index_queue (queued_at);
alter table public.explore_index_queue enable row level security;
revoke all on public.explore_index_queue from anon, authenticated;

create or replace function public.explore_queue_trip() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.visibility = 'public' and new.hidden_at is null
     and not exists (select 1 from public.explore_trips e where e.trip_id = new.id) then
    insert into public.explore_index_queue (trip_id) values (new.id) on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists trips_explore_queue on public.trips;
create trigger trips_explore_queue after insert or update of visibility, hidden_at on public.trips
  for each row execute function public.explore_queue_trip();

insert into public.explore_index_queue (trip_id)
select t.id from public.trips t
where t.visibility = 'public' and t.hidden_at is null
  and not exists (select 1 from public.explore_trips e where e.trip_id = t.id)
on conflict do nothing;

create index if not exists explore_trips_version on public.explore_trips (version);

-- What the job should index next: queued first, then changed, then built by older code.
create or replace function public.explore_index_job_todo(p_version smallint, p_limit integer default 200)
returns setof uuid
language sql stable security definer set search_path = '' as $$
  select x.trip_id from (
    (select q.trip_id, 0 as pri, q.queued_at as at from public.explore_index_queue q order by q.queued_at limit p_limit)
    union all
    (select e.trip_id, 1, e.built_at from public.explore_trips e where e.stale limit p_limit)
    union all
    (select e.trip_id, 2, e.built_at from public.explore_trips e where e.version < p_version limit p_limit)
  ) x
  group by x.trip_id
  order by min(x.pri), min(x.at)
  limit least(greatest(p_limit, 1), 500)
$$;
revoke all on function public.explore_index_job_todo(smallint, integer) from public, anon, authenticated;
grant execute on function public.explore_index_job_todo(smallint, integer) to service_role;

-- How much is left, for the admin page (cheap: three index counts).
create or replace function public.explore_index_backlog(p_version smallint)
returns table(queued bigint, stale bigint, outdated bigint)
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.explore_index_queue),
         (select count(*) from public.explore_trips where stale),
         (select count(*) from public.explore_trips where version < p_version)
$$;
revoke all on function public.explore_index_backlog(smallint) from public, anon;
grant execute on function public.explore_index_backlog(smallint) to authenticated, service_role;

-- Stores one trip's index rows. The body of save_explore_facts, without the "who's asking" check.
create or replace function public.explore_store_facts(p_trip uuid, p_version smallint, p_facts jsonb, p_cities jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_facts) <> 'object' or jsonb_typeof(p_cities) <> 'array' or jsonb_array_length(p_cities) > 60 then
    raise exception 'Bad Explore facts.';
  end if;

  insert into public.explore_trips as e (trip_id, facts, from_keys, from_names, place_keys, trip_length, trip_month, styles, budget, stops, words, version, stale, built_at)
  values (
    p_trip,
    p_facts - 'text' - 'fromNames',
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'fromKeys')), '{}'),
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'fromNames')), '{}'),
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'placeKeys')), '{}'),
    p_facts ->> 'length',
    p_facts ->> 'month',
    coalesce(array(select jsonb_array_elements_text(p_facts -> 'styles')), '{}'),
    (p_facts ->> 'budget')::smallint,
    p_facts ->> 'stops',
    left(coalesce(p_facts ->> 'text', ''), 20000),
    p_version, false, now()
  )
  on conflict (trip_id) do update set
    facts = excluded.facts, from_keys = excluded.from_keys, from_names = excluded.from_names,
    place_keys = excluded.place_keys, trip_length = excluded.trip_length, trip_month = excluded.trip_month,
    styles = excluded.styles, budget = excluded.budget, stops = excluded.stops, words = excluded.words,
    version = excluded.version, stale = false, built_at = now();

  delete from public.explore_trip_cities where trip_id = p_trip;
  insert into public.explore_trip_cities (trip_id, city_key, city_slug, name, country, continent, photo_url, counted, has_page, nights, trip_month, styles, things, place_keys)
  select p_trip, left(c ->> 'key', 80), left(c ->> 'slug', 240), left(c ->> 'name', 80), c ->> 'country', c ->> 'continent',
         nullif(left(c ->> 'photoUrl', 800), ''), coalesce((c ->> 'counted')::boolean, true), coalesce((c ->> 'hasPage')::boolean, true), (c ->> 'nights')::smallint, (c ->> 'month')::smallint,
         coalesce(array(select jsonb_array_elements_text(c -> 'styles')), '{}'), coalesce(c -> 'things', '[]'),
         coalesce(array(select left(k, 120) from jsonb_array_elements_text(case when jsonb_typeof(c -> 'placeKeys') = 'array' then c -> 'placeKeys' else '[]' end) k limit 12), '{}')
  from jsonb_array_elements(p_cities) c
  where coalesce(c ->> 'key', '') <> ''
  on conflict (trip_id, city_key) do nothing;

  delete from public.explore_days where trip_id = p_trip;
  insert into public.explore_days (trip_id, city_key, day_id, day, title, stops, styles, place_keys, words, items)
  select p_trip, left(c ->> 'key', 80), left(d ->> 'id', 120), (d ->> 'day')::date, left(d ->> 'title', 200),
         least(jsonb_array_length(d -> 'items'), 100),
         coalesce(array(select left(s, 40) from jsonb_array_elements_text(case when jsonb_typeof(d -> 'styles') = 'array' then d -> 'styles' else '[]' end) s limit 10), '{}'),
         coalesce(array(select left(k, 120) from jsonb_array_elements_text(case when jsonb_typeof(c -> 'placeKeys') = 'array' then c -> 'placeKeys' else '[]' end) k limit 12), '{}'),
         left(coalesce(d ->> 'words', ''), 2000),
         d -> 'items'
  from jsonb_array_elements(p_cities) c
  cross join lateral jsonb_array_elements(case when jsonb_typeof(c -> 'days') = 'array' then c -> 'days' else '[]' end) with ordinality as x(d, n)
  where coalesce(c ->> 'key', '') <> '' and x.n <= 40
    and coalesce(d ->> 'id', '') <> '' and coalesce(d ->> 'title', '') <> ''
    and (d ->> 'day') ~ '^\d{4}-\d{2}-\d{2}$'
    and jsonb_typeof(d -> 'items') = 'array' and jsonb_array_length(d -> 'items') between 2 and 100
    and pg_column_size(d -> 'items') <= 20000
  on conflict (trip_id, city_key, day_id) do nothing;

  delete from public.explore_index_queue where trip_id = p_trip;
end;
$$;
revoke all on function public.explore_store_facts(uuid, smallint, jsonb, jsonb) from public, anon, authenticated;

-- The planners' browsers (unchanged for them).
create or replace function public.save_explore_facts(p_trip uuid, p_version smallint, p_facts jsonb, p_cities jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not (public.can_edit_trip(p_trip) or public.is_admin()) then
    raise exception 'Only the trip''s planners can do that.';
  end if;
  perform public.explore_store_facts(p_trip, p_version, p_facts, p_cities);
end;
$$;
revoke all on function public.save_explore_facts(uuid, smallint, jsonb, jsonb) from public, anon;
grant execute on function public.save_explore_facts(uuid, smallint, jsonb, jsonb) to authenticated;

-- The job: many trips in one call. [{ "trip": uuid, "facts": {...}, "cities": [...] }]. A trip that was deleted
-- meanwhile is skipped. A trip whose rows don't fit is marked built, so it isn't retried forever.
create or replace function public.explore_store_many(p_version smallint, p_rows jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare r jsonb; n int := 0; t uuid;
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    t := (r ->> 'trip')::uuid;
    continue when not exists (select 1 from public.trips where id = t);
    begin
      perform public.explore_store_facts(t, p_version, r -> 'facts', r -> 'cities');
      n := n + 1;
    exception when others then
      update public.explore_trips set stale = false, version = p_version where trip_id = t;
      delete from public.explore_index_queue where trip_id = t;
    end;
  end loop;
  return n;
end;
$$;
revoke all on function public.explore_store_many(smallint, jsonb) from public, anon, authenticated;
grant execute on function public.explore_store_many(smallint, jsonb) to service_role;

-- Every 2 minutes, but only when something needs doing.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
begin
  perform cron.unschedule('explore-index') where exists (select 1 from cron.job where jobname = 'explore-index');
  perform cron.schedule(
    'explore-index',
    '*/2 * * * *',
    $job$
      select net.http_get(
        url := 'https://getmethere.travel/api/explore-index',
        headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
        timeout_milliseconds := 60000
      )
      where exists (select 1 from public.explore_index_queue)
         or exists (select 1 from public.explore_trips where stale)
         or exists (select 1 from public.explore_trips where version < (select max(version) from public.explore_trips));
    $job$
  );
end;
$$;

notify pgrst, 'reload schema';
