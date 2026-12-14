-- AI-suggested places: grow the catalog on its own, with no approval queue.
--
-- When the AI planner or trip assistant suggests a stay or activity that isn't in our catalog (places), the
-- server records it here as a candidate: name, type and town only. Nobody's trips, names or ids are stored;
-- to count how many different people it was suggested to, each person is kept as a one-way hash that's
-- different for every candidate, so it can't be joined to anything.
--
-- A nightly job (api/promote-places.ts) then:
--   1. takes candidates that are popular enough: suggested to 3+ different people, or in 2+ real trips
--      (Admin → AI sets both numbers),
--   2. checks them for free on Wikidata (a real place with that name near that town) and adds them,
--   3. only if Wikidata can't confirm one, asks Google ONCE for that place, ever (the answer is stored, even
--      "not found"), and never past the monthly spend cap (Admin → AI, $10 by default),
--   4. leaves unclear matches as "exceptions" for an admin, and hides places it added that nobody uses after
--      6 months, or that travellers vote down.
--
-- Everything here is for the server (service key) and admins. App users can't read or write these tables.
-- Safe to run more than once.

-- Where a catalog place came from ('ai' = added by this job) and its Wikidata item, when known.
alter table public.places add column if not exists source text;
alter table public.places add column if not exists wikidata_id text;

create table if not exists public.place_candidates (
  id bigint generated always as identity primary key,
  city_key text not null check (char_length(city_key) between 1 and 80),
  slug text not null check (char_length(slug) between 1 and 160),
  name text not null check (char_length(name) between 2 and 120),
  category text not null check (category in ('stay', 'activity')),
  subtype text check (char_length(subtype) <= 30),
  location text not null check (char_length(location) <= 120),
  -- Different people it was suggested to, and real trips that have it (updated by the nightly job).
  people integer not null default 0,
  trips integer not null default 0,
  status text not null default 'waiting' check (status in ('waiting', 'added', 'rejected', 'exception', 'retired')),
  -- How it was checked: wikidata / google / admin, and what Google said (found, not_found, closed, unclear).
  checked_by text,
  wikidata_id text,
  google_place_id text,
  google_status text,
  google_checked_at timestamptz,
  -- The name Wikidata or Google gave (an exception shows it to the admin).
  match_name text check (char_length(match_name) <= 160),
  note text check (char_length(note) <= 300),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  checked_at timestamptz,
  decided_at timestamptz,
  unique (city_key, slug)
);
create index if not exists place_candidates_waiting on public.place_candidates (people desc, checked_at nulls first) where status = 'waiting';

-- One row per person a candidate was suggested to: md5(candidate id + user id), nothing else.
create table if not exists public.place_candidate_sources (
  candidate_id bigint not null references public.place_candidates (id) on delete cascade,
  source text not null,
  primary key (candidate_id, source)
);

-- Every Google call this job makes, for the monthly spend cap.
create table if not exists public.place_google_lookups (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  candidate_id bigint references public.place_candidates (id) on delete set null,
  cost_cents numeric(8, 3) not null default 0
);
create index if not exists place_google_lookups_at on public.place_google_lookups (at);

-- What each nightly run did (Admin → AI shows the last ones).
create table if not exists public.place_candidate_runs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  checked integer not null default 0,
  added integer not null default 0,
  rejected integer not null default 0,
  exceptions integer not null default 0,
  google_calls integer not null default 0,
  hidden integer not null default 0,
  note text check (char_length(note) <= 300)
);

alter table public.place_candidates enable row level security;
alter table public.place_candidate_sources enable row level security;
alter table public.place_google_lookups enable row level security;
alter table public.place_candidate_runs enable row level security;
revoke all on public.place_candidates, public.place_candidate_sources, public.place_google_lookups, public.place_candidate_runs from anon, authenticated;

-- Finds trips that have a place in a town quickly (the nightly "in real trips" count).
create index if not exists itinerary_items_city_key on public.itinerary_items (public.place_city_key(details ->> 'location'))
  where category in ('stay', 'activity');

-- Settings from Admin → AI (site_content setting 'ai', under "places").
create or replace function public.place_candidate_settings()
returns table (min_people int, min_trips int, cap_cents int)
language sql stable security definer set search_path = public as $$
  select public.ai_setting_int(array['places', 'minPeople'], 3, 1, 1000),
         public.ai_setting_int(array['places', 'minTrips'], 2, 1, 1000),
         public.ai_setting_int(array['places', 'googleCapUsd'], 10, 0, 10000) * 100
$$;

-- Records the places a traveller was suggested that aren't in the catalog yet. Called by the server with the
-- service key after a draft or assistant answer. p_items: [{name, category, subtype, location}], at most 40.
create or replace function public.record_place_candidates(p_user uuid, p_items jsonb)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  it jsonb;
  v_name text; v_loc text; v_cat text; v_ck text; v_slug text; v_id bigint; n int := 0;
begin
  if p_user is null or jsonb_typeof(p_items) <> 'array' then return 0; end if;
  for it in select * from jsonb_array_elements(p_items) limit 40 loop
    v_name := left(trim(it ->> 'name'), 120);
    v_loc := left(trim(it ->> 'location'), 120);
    v_cat := it ->> 'category';
    if v_name is null or char_length(v_name) < 3 or v_cat not in ('stay', 'activity') then continue; end if;
    v_ck := public.place_city_key(v_loc);
    v_slug := left(public.place_slug(v_name), 160);
    if v_ck is null or v_slug is null or char_length(v_slug) < 3 or v_slug = replace(v_ck, ' ', '-') then continue; end if;
    -- Already in the catalog under that name and town.
    if exists (select 1 from places p where p.city_key = v_ck and p.slug = v_slug) then continue; end if;

    insert into place_candidates (city_key, slug, name, category, subtype, location)
    values (v_ck, v_slug, v_name, v_cat, left(nullif(it ->> 'subtype', ''), 30), v_loc)
    on conflict (city_key, slug) do update set last_seen = now()
    returning id into v_id;

    insert into place_candidate_sources (candidate_id, source)
    values (v_id, md5(v_id::text || ':' || p_user::text))
    on conflict do nothing;
    if found then
      update place_candidates set people = people + 1 where id = v_id;
      n := n + 1;
    end if;
  end loop;
  return n;
end;
$$;

-- The candidates that are popular enough to check tonight. Refreshes the "in real trips" count for the
-- waiting candidates it looks at (most suggested first, least recently checked first).
create or replace function public.place_candidates_ready(p_limit integer default 60)
returns table (id bigint, name text, category text, subtype text, location text, city_key text, people int, trips int)
language plpgsql security definer set search_path = public as $$
declare
  s record;
begin
  select * into s from place_candidate_settings();
  with look as (
    select c.id, c.city_key, c.slug from place_candidates c
    where c.status = 'waiting'
    order by c.people desc, c.checked_at nulls first
    limit 2000
  ),
  counted as (
    select l.id,
           (select count(distinct i.trip_id)::int
              from itinerary_items i
             where i.category in ('stay', 'activity')
               and public.place_city_key(i.details ->> 'location') = l.city_key
               and coalesce(i.details ->> 'idea', 'false') <> 'true'
               and '-' || public.place_slug(i.title) || '-' like '%-' || l.slug || '-%') as n
    from look l
  )
  update place_candidates c set trips = counted.n, checked_at = now()
  from counted where c.id = counted.id;

  return query
    select c.id, c.name, c.category, c.subtype, c.location, c.city_key, c.people, c.trips
    from place_candidates c
    where c.status = 'waiting' and (c.people >= s.min_people or c.trips >= s.min_trips)
    order by c.trips desc, c.people desc, c.first_seen
    limit least(greatest(coalesce(p_limit, 60), 1), 200);
end;
$$;

-- Google spend this calendar month (UTC) and the cap, in cents.
create or replace function public.place_google_budget()
returns table (spent_cents numeric, cap_cents int)
language sql stable security definer set search_path = public as $$
  select coalesce((select sum(cost_cents) from place_google_lookups where at >= date_trunc('month', now())), 0),
         (select cap_cents from place_candidate_settings())
$$;

-- Adds a candidate to the catalog under the given name (Wikidata's or Google's, else its own).
create or replace function public.place_candidate_add(p_id bigint, p_name text, p_google_id text, p_wikidata text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  c place_candidates;
  v_name text;
begin
  select * into c from place_candidates where id = p_id;
  if not found then return false; end if;
  v_name := left(coalesce(nullif(trim(p_name), ''), c.name), 160);
  insert into places (city_key, slug, name, category, subtype, location, google_place_id, source, wikidata_id)
  values (c.city_key, left(public.place_slug(v_name), 160), v_name, c.category, c.subtype, c.location,
          case when p_google_id ~ '^[A-Za-z0-9_-]+$' and char_length(p_google_id) between 10 and 400 then p_google_id end, 'ai',
          case when p_wikidata ~ '^Q[0-9]{1,12}$' then p_wikidata end)
  on conflict (city_key, slug) do update
    set google_place_id = coalesce(places.google_place_id, excluded.google_place_id),
        wikidata_id = coalesce(places.wikidata_id, excluded.wikidata_id);
  return true;
end;
$$;

-- What the nightly job found for one candidate. p_status: added / rejected / exception / waiting (checked,
-- nothing decided). p_cost_cents > 0 logs a Google call; a candidate is never sent to Google twice.
create or replace function public.place_candidate_result(
  p_id bigint, p_status text, p_checked_by text default null, p_match_name text default null,
  p_wikidata text default null, p_google_id text default null, p_google_status text default null,
  p_cost_cents numeric default 0, p_note text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('added', 'rejected', 'exception', 'waiting') then raise exception 'bad status'; end if;
  if coalesce(p_cost_cents, 0) > 0 then
    insert into place_google_lookups (candidate_id, cost_cents) values (p_id, p_cost_cents);
  end if;
  update place_candidates set
    status = p_status,
    checked_by = coalesce(p_checked_by, checked_by),
    match_name = coalesce(left(p_match_name, 160), match_name),
    wikidata_id = coalesce(p_wikidata, wikidata_id),
    google_place_id = coalesce(p_google_id, google_place_id),
    google_status = coalesce(p_google_status, google_status),
    google_checked_at = case when p_google_status is not null then now() else google_checked_at end,
    note = left(coalesce(p_note, note), 300),
    decided_at = case when p_status <> 'waiting' then now() else decided_at end
  where id = p_id;
  if p_status = 'added' then
    perform place_candidate_add(p_id, p_match_name, p_google_id, p_wikidata);
  end if;
end;
$$;

-- Hides places this job added that nobody used in 6 months, or that travellers voted down (3+ 👎 and more
-- 👎 than 👍). Uses the same hidden flag as Admin → Place photos, and never touches a place an admin set.
create or replace function public.place_candidates_demote()
returns integer
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with ai as (
    select p.city_key || '/' || p.slug as key, p.created_at from places p where p.source = 'ai'
  ),
  sig as (
    select s.key, s.score, s.ups, s.downs from content_signals s
    where s.kind = 'place' and s.key in (select key from ai)
  ),
  quiet as (
    select a.key from ai a left join sig s on s.key = a.key
    where (a.created_at < now() - interval '180 days' and coalesce(s.score, 0) <= 0)
       or (coalesce(s.downs, 0) >= 3 and s.downs > s.ups)
  ),
  ins as (
    insert into site_content (kind, key, data, updated_at)
    select 'place', q.key, jsonb_build_object('hidden', 'true', 'hiddenBy', 'auto'), now() from quiet q
    on conflict (kind, key) do nothing
    returning 1
  )
  select count(*) into n from ins;
  return n;
end;
$$;

create or replace function public.place_candidate_log_run(
  p_checked int, p_added int, p_rejected int, p_exceptions int, p_google_calls int, p_hidden int, p_note text default null)
returns void
language sql security definer set search_path = public as $$
  insert into place_candidate_runs (checked, added, rejected, exceptions, google_calls, hidden, note)
  values (p_checked, p_added, p_rejected, p_exceptions, p_google_calls, p_hidden, left(p_note, 300));
  delete from place_candidate_runs where at < now() - interval '90 days';
$$;

-- Admin → AI: counts, this month's Google spend, the last runs and the exceptions.
create or replace function public.admin_place_candidates()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s record; b record;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select * into s from place_candidate_settings();
  select * into b from place_google_budget();
  return jsonb_build_object(
    'waiting', (select count(*) from place_candidates where status = 'waiting'),
    'ready', (select count(*) from place_candidates where status = 'waiting' and (people >= s.min_people or trips >= s.min_trips)),
    'added', (select count(*) from place_candidates where status = 'added'),
    'addedMonth', (select count(*) from place_candidates where status = 'added' and decided_at >= date_trunc('month', now())),
    'rejected', (select count(*) from place_candidates where status = 'rejected'),
    'hidden', (select count(*) from site_content where kind = 'place' and data ->> 'hiddenBy' = 'auto'),
    'spentCents', b.spent_cents,
    'capCents', b.cap_cents,
    'googleMonth', (select count(*) from place_google_lookups where at >= date_trunc('month', now())),
    'runs', coalesce((select jsonb_agg(r order by r.at desc) from (select * from place_candidate_runs order by at desc limit 5) r), '[]'),
    'exceptions', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'location', c.location, 'category', c.category,
        'match', c.match_name, 'googleId', c.google_place_id, 'note', c.note, 'people', c.people, 'trips', c.trips) order by c.decided_at desc)
      from (select * from place_candidates where status = 'exception' order by decided_at desc limit 50) c), '[]')
  );
end;
$$;

-- An admin settles an exception: add it (under Google's or Wikidata's name when there is one) or reject it.
create or replace function public.admin_place_candidate_decide(p_id bigint, p_add boolean)
returns void
language plpgsql security definer set search_path = public as $$
declare c place_candidates;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select * into c from place_candidates where id = p_id and status = 'exception';
  if not found then return; end if;
  if p_add then
    perform place_candidate_add(c.id, c.match_name, c.google_place_id, c.wikidata_id);
  end if;
  update place_candidates set status = case when p_add then 'added' else 'rejected' end, checked_by = 'admin', decided_at = now()
  where id = c.id;
end;
$$;

revoke all on function public.place_candidate_settings() from public, anon, authenticated;
revoke all on function public.record_place_candidates(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.place_candidates_ready(integer) from public, anon, authenticated;
revoke all on function public.place_google_budget() from public, anon, authenticated;
revoke all on function public.place_candidate_add(bigint, text, text, text) from public, anon, authenticated;
revoke all on function public.place_candidate_result(bigint, text, text, text, text, text, text, numeric, text) from public, anon, authenticated;
revoke all on function public.place_candidates_demote() from public, anon, authenticated;
revoke all on function public.place_candidate_log_run(int, int, int, int, int, int, text) from public, anon, authenticated;
grant execute on function public.record_place_candidates(uuid, jsonb) to service_role;
grant execute on function public.place_candidates_ready(integer) to service_role;
grant execute on function public.place_google_budget() to service_role;
grant execute on function public.place_candidate_result(bigint, text, text, text, text, text, text, numeric, text) to service_role;
grant execute on function public.place_candidates_demote() to service_role;
grant execute on function public.place_candidate_log_run(int, int, int, int, int, int, text) to service_role;
revoke all on function public.admin_place_candidates() from public, anon;
revoke all on function public.admin_place_candidate_decide(bigint, boolean) from public, anon;
grant execute on function public.admin_place_candidates() to authenticated;
grant execute on function public.admin_place_candidate_decide(bigint, boolean) to authenticated;

notify pgrst, 'reload schema';
