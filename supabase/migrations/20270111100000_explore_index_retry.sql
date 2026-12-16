-- Explore index job: never drop a trip it couldn't build (2026-12-16).
--
-- Before: when a trip's index rows failed to store, explore_store_many took it off the queue and moved on, so a new
-- trip that failed once was never tried again (2,000 sample trips went missing this way, with no error shown).
-- Now: a failed trip stays queued with the error and a retry time (10 min, doubling, at most a day), the admin page
-- shows how many failed and the last error, and any public trip missing from the index is queued again.
-- Needs explore-index-job.sql (20270108110000). Safe to run more than once.

alter table public.explore_index_queue
  add column if not exists attempts integer not null default 0,
  add column if not exists last_error text,
  add column if not exists next_try_at timestamptz not null default now();
create index if not exists explore_index_queue_due on public.explore_index_queue (next_try_at);

-- Many trips in one call. [{ "trip": uuid, "facts": {...}, "cities": [...] }]. A trip that was deleted meanwhile is
-- skipped. A trip whose rows don't store stays queued with the error, to be tried again later.
create or replace function public.explore_store_many(p_version smallint, p_rows jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
declare r jsonb; n int := 0; t uuid; msg text;
begin
  for r in select * from jsonb_array_elements(p_rows) loop
    t := (r ->> 'trip')::uuid;
    continue when not exists (select 1 from public.trips where id = t);
    begin
      perform public.explore_store_facts(t, p_version, r -> 'facts', r -> 'cities');
      n := n + 1;
    exception when others then
      get stacked diagnostics msg = message_text;
      -- An already indexed trip keeps its old rows; don't pick it up again as changed or outdated meanwhile.
      update public.explore_trips set stale = false, version = p_version where trip_id = t;
      insert into public.explore_index_queue as q (trip_id, attempts, last_error, next_try_at)
      values (t, 1, left(msg, 300), now() + interval '10 minutes')
      on conflict (trip_id) do update set
        attempts = q.attempts + 1,
        last_error = excluded.last_error,
        next_try_at = now() + least(interval '1 day', interval '10 minutes' * power(2, least(q.attempts, 10)));
    end;
  end loop;
  return n;
end;
$$;
revoke all on function public.explore_store_many(smallint, jsonb) from public, anon, authenticated;
grant execute on function public.explore_store_many(smallint, jsonb) to service_role;

-- The job's server code can also report a trip it couldn't work out (bad data in the app's own code).
create or replace function public.explore_index_failed(p_trips uuid[], p_error text)
returns void
language sql security definer set search_path = '' as $$
  insert into public.explore_index_queue as q (trip_id, attempts, last_error, next_try_at)
  select t, 1, left(p_error, 300), now() + interval '10 minutes'
  from unnest(p_trips) t
  where exists (select 1 from public.trips x where x.id = t)
  on conflict (trip_id) do update set
    attempts = q.attempts + 1,
    last_error = excluded.last_error,
    next_try_at = now() + least(interval '1 day', interval '10 minutes' * power(2, least(q.attempts, 10)));
$$;
revoke all on function public.explore_index_failed(uuid[], text) from public, anon, authenticated;
grant execute on function public.explore_index_failed(uuid[], text) to service_role;

-- What the job should index next: queued trips that are due first, then changed, then built by older code.
create or replace function public.explore_index_job_todo(p_version smallint, p_limit integer default 200)
returns setof uuid
language sql stable security definer set search_path = '' as $$
  select x.trip_id from (
    (select q.trip_id, 0 as pri, q.next_try_at as at from public.explore_index_queue q
      where q.next_try_at <= now() order by q.next_try_at limit p_limit)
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

-- How much is left: queued = due now and never failed, failed = waiting to be tried again.
drop function if exists public.explore_index_backlog(smallint);
create function public.explore_index_backlog(p_version smallint)
returns table(queued bigint, stale bigint, outdated bigint, failed bigint, last_error text)
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.explore_index_queue where attempts = 0),
         (select count(*) from public.explore_trips where stale),
         (select count(*) from public.explore_trips where version < p_version),
         (select count(*) from public.explore_index_queue where attempts > 0),
         (select q.last_error from public.explore_index_queue q where q.attempts > 0 and q.last_error is not null
           order by q.next_try_at desc limit 1)
$$;
revoke all on function public.explore_index_backlog(smallint) from public, anon;
grant execute on function public.explore_index_backlog(smallint) to authenticated, service_role;

-- Every public trip missing from the index goes back on the queue (the ones dropped before this fix).
insert into public.explore_index_queue (trip_id)
select t.id from public.trips t
where t.visibility = 'public' and t.hidden_at is null
  and not exists (select 1 from public.explore_trips e where e.trip_id = t.id)
on conflict (trip_id) do update set next_try_at = now();

-- The scheduler: call the site only when something is due.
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
      where exists (select 1 from public.explore_index_queue where next_try_at <= now())
         or exists (select 1 from public.explore_trips where stale)
         or exists (select 1 from public.explore_trips where version < (select max(version) from public.explore_trips));
    $job$
  );
end;
$$;

notify pgrst, 'reload schema';
