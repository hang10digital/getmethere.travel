-- Flight search: our own result cache and per-account limits (Mark, 2026-12-15).
-- Searching now needs a signed-in account, so results can't sit on the public CDN. api/flight-search.ts keeps them here
-- instead (service role only): 6 hours for dates within two weeks, 24 hours further out. Paid plans skip the cache.
-- Only live (paid-lookup) searches are counted against the per-hour / per-day limits; cache hits are free.
-- Limits live in src/lib/limits.ts (FLIGHT_SEARCH_LIMITS): free 20/hour 60/day, paid 60/hour 300/day. Admins are exempt.
-- Safe to run twice.

create table if not exists public.flight_search_cache (
  key text primary key,
  body jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table public.flight_search_cache enable row level security;
revoke all on public.flight_search_cache from anon, authenticated;

create table if not exists public.flight_search_hits (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists flight_search_hits_user_at on public.flight_search_hits (user_id, at desc);
alter table public.flight_search_hits enable row level security;
revoke all on public.flight_search_hits from anon, authenticated;

-- Counts one live search for this account. Returns true when it is allowed, false when over the limit.
create or replace function public.flight_search_allow(uid uuid, per_hour integer, per_day integer) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from admins where user_id = uid) then return true; end if;
  if (select count(*) from flight_search_hits where user_id = uid and at > now() - interval '1 hour') >= per_hour then return false; end if;
  if (select count(*) from flight_search_hits where user_id = uid and at > now() - interval '1 day') >= per_day then return false; end if;
  insert into flight_search_hits (user_id) values (uid);
  -- Tidy up now and then so the tables stay small.
  if random() < 0.02 then
    delete from flight_search_hits where at < now() - interval '2 days';
    delete from flight_search_cache where fetched_at < now() - interval '2 days';
  end if;
  return true;
end;
$$;
revoke all on function public.flight_search_allow(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.flight_search_allow(uuid, integer, integer) to service_role;
