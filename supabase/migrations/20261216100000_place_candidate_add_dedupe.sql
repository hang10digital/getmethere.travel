-- AI-suggested places meet the Wikidata catalog: one place per Wikidata item.
--
-- catalog-import.sql allows only one place per Wikidata id. Before this, place_candidate_add (the nightly AI
-- places job) inserted by town + name only, so a candidate that Wikidata confirmed as an item already in the
-- catalog (imported under another name or town) failed with a duplicate-key error. Now it reuses that place,
-- or a place the shared dedupe rule (catalog_same_place) says is the same, and only adds a new one otherwise.
-- Either way the place is marked as checked now.
--
-- Needs place-candidates.sql and catalog-import.sql first. Safe to run more than once.

create or replace function public.place_candidate_add(p_id bigint, p_name text, p_google_id text, p_wikidata text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  c place_candidates;
  v_name text;
  v_google text;
  v_wikidata text;
  hit record;
begin
  select * into c from place_candidates where id = p_id;
  if not found then return false; end if;
  v_name := left(coalesce(nullif(trim(p_name), ''), c.name), 160);
  v_google := case when p_google_id ~ '^[A-Za-z0-9_-]+$' and char_length(p_google_id) between 10 and 400 then p_google_id end;
  v_wikidata := case when p_wikidata ~ '^Q[0-9]{1,12}$' then p_wikidata end;

  -- Already in the catalog: same Wikidata item anywhere, else same town and the same name (either spelling).
  select * into hit from catalog_same_place(c.city_key, v_name, v_wikidata);
  if hit.slug is null and v_name <> c.name then
    select * into hit from catalog_same_place(c.city_key, c.name, null);
  end if;
  if hit.slug is not null then
    update places p set
      google_place_id = coalesce(p.google_place_id, v_google),
      wikidata_id = coalesce(p.wikidata_id,
        case when v_wikidata is not null and not exists (select 1 from places o where o.wikidata_id = v_wikidata) then v_wikidata end),
      last_checked_at = now(),
      updated_at = now()
    where p.city_key = hit.city_key and p.slug = hit.slug;
    return true;
  end if;

  -- The job asks Wikidata first, so a place it adds without a Wikidata id is one Wikidata didn't know.
  insert into places (city_key, slug, name, category, subtype, location, google_place_id, source, wikidata_id, last_checked_at, checks)
  values (c.city_key, left(public.place_slug(v_name), 120), v_name, c.category, c.subtype, c.location, v_google, 'ai',
          v_wikidata, now(),
          case when v_wikidata is null then jsonb_build_object('wikidata', jsonb_build_object('at', now(), 'result', 'not_found')) else '{}'::jsonb end)
  on conflict (city_key, slug) do update
    set google_place_id = coalesce(places.google_place_id, excluded.google_place_id),
        last_checked_at = now();
  return true;
end;
$$;

revoke all on function public.place_candidate_add(bigint, text, text, text) from public, anon, authenticated;

notify pgrst, 'reload schema';

-- =========================================================================================================
-- Checks on every place: what has been checked, what it found, and what's still to check. No manual steps.
--
-- places.checks (jsonb):
--   "wikidata": {"at": time, "result": "matched" | "not_found", "id": "Q…"}
--   "google":   {"at": time, "result": "found" | "picked" | "not_found" | "closed" | "unclear", "id": "…"}
--     ("picked" = a traveller chose it from Google's own suggestions: Google-verified at no cost.)
-- places.next_check: 'wikidata' until Wikidata has been asked; then 'google' when Wikidata didn't know it
--   and Google hasn't been asked; null when nothing is left. The nightly job (api/promote-places.ts) works
--   through it: Wikidata (free) for any place, Google only for places in enough real trips, once per place
--   ever, under the same monthly cap as AI places. Google "closed" hides the place from Explore.
-- places.source for older rows: 'trip' (a real traveller's trip has it), 'sample' (only sample trips have
--   it), 'seed' (no trip has it). Imports keep 'wikidata:<pack>', the AI job keeps 'ai'.
-- A trigger notes a Wikidata or Google id as soon as one is set, so every way in (imports, the AI job,
-- travellers picking from Google) records its check without extra code.
-- =========================================================================================================

alter table public.places add column if not exists checks jsonb not null default '{}'::jsonb;
do $$ begin
  alter table public.places add constraint places_checks_shape check (jsonb_typeof(checks) = 'object' and pg_column_size(checks) < 2000);
exception when duplicate_object then null; end $$;

alter table public.places add column if not exists next_check text generated always as (
  case
    when not (checks ? 'wikidata') and wikidata_id is null then 'wikidata'
    when wikidata_id is null and google_place_id is null and not (checks ? 'google') then 'google'
  end) stored;
create index if not exists places_next_check on public.places (next_check, last_checked_at nulls first) where next_check is not null;

-- Notes ids as checks the moment they're set.
create or replace function public.places_note_checks() returns trigger
  language plpgsql set search_path to 'public'
  as $$
begin
  if new.wikidata_id is not null and coalesce(new.checks -> 'wikidata' ->> 'result', '') <> 'matched' then
    new.checks := new.checks || jsonb_build_object('wikidata', jsonb_build_object('at', now(), 'result', 'matched', 'id', new.wikidata_id));
  end if;
  if new.google_place_id is not null and coalesce(new.checks -> 'google' ->> 'result', '') not in ('found', 'picked') then
    new.checks := new.checks || jsonb_build_object('google', jsonb_build_object('at', now(),
      'result', case when coalesce(new.source, '') = 'ai' then 'found' else 'picked' end, 'id', new.google_place_id));
  end if;
  return new;
end;
$$;

drop trigger if exists places_note_checks on public.places;
create trigger places_note_checks before insert or update of wikidata_id, google_place_id, checks on public.places
  for each row execute function public.places_note_checks();

-- Backfill: checks from the ids we already have (dated when the place was added) …
update public.places set checks = checks || jsonb_build_object('wikidata', jsonb_build_object('at', created_at, 'result', 'matched', 'id', wikidata_id))
  where wikidata_id is not null and not (checks ? 'wikidata');
update public.places set checks = checks || jsonb_build_object('google', jsonb_build_object('at', created_at,
    'result', case when source = 'ai' then 'found' else 'picked' end, 'id', google_place_id))
  where google_place_id is not null and not (checks ? 'google');
-- … AI places Google confirmed went there because Wikidata didn't know them.
update public.places p set checks = p.checks || jsonb_build_object('wikidata', jsonb_build_object('at', coalesce(c.checked_at, p.created_at), 'result', 'not_found'))
  from public.place_candidates c
  where p.source = 'ai' and p.wikidata_id is null and not (p.checks ? 'wikidata') and c.checked_by = 'google'
    and c.city_key = p.city_key and public.place_slug(coalesce(c.match_name, c.name)) = p.slug;

-- … and where older places came from.
with used as (
  select public.place_city_key(i.details ->> 'location') as city_key, public.place_slug(i.title) as slug,
         bool_or(coalesce(u.email, '') not like '%samples.getmethere.travel') as real
  from public.itinerary_items i
  join public.trips t on t.id = i.trip_id
  left join auth.users u on u.id = t.owner_id
  where i.category in ('stay', 'activity')
  group by 1, 2
)
update public.places p set source = case when u.real then 'trip' when u.slug is not null then 'sample' else 'seed' end
  from public.places q left join used u on u.city_key = q.city_key and u.slug = q.slug
  where p.source is null and q.city_key = p.city_key and q.slug = p.slug;

-- The next places to check. Wikidata: any place, oldest check first. Google: only places in at least as many
-- real trips as AI places need (Admin → AI), most-used first.
create or replace function public.place_checks_due(p_kind text, p_limit integer default 40)
  returns table(city_key text, slug text, name text, category text, location text, trips integer)
  language sql stable security definer set search_path to 'public'
  as $$
  with due as (
    select p.city_key, p.slug, p.name, p.category, coalesce(p.location, p.city_key) as location, p.last_checked_at
    from places p
    where p.next_check = p_kind
      and not exists (select 1 from site_content c where c.kind = 'place' and c.key = p.city_key || '/' || p.slug
                      and (c.data ->> 'hidden') = 'true')
  ),
  counted as (
    select d.*, (select count(distinct i.trip_id)::integer from itinerary_items i
                 where i.category in ('stay', 'activity')
                   and (coalesce(place_city_key(i.details ->> 'location'), 'anywhere') || '/' || place_slug(i.title)) = d.city_key || '/' || d.slug) as trips
    from (select * from due order by last_checked_at nulls first limit case when p_kind = 'google' then 2000 else least(greatest(p_limit, 1), 200) end) d
  )
  select c.city_key, c.slug, c.name, c.category, c.location, c.trips from counted c
  where p_kind = 'wikidata' or c.trips >= (select min_trips from place_candidate_settings())
  order by case when p_kind = 'google' then c.trips end desc nulls last, c.last_checked_at nulls first
  limit least(greatest(coalesce(p_limit, 40), 1), 200)
$$;

-- What a check found. p_kind 'wikidata' or 'google'; p_cost_cents > 0 counts toward the monthly Google cap.
create or replace function public.place_check_result(p_city_key text, p_slug text, p_kind text, p_result text,
                                                     p_id text default null, p_cost_cents numeric default 0)
  returns void
  language plpgsql security definer set search_path to 'public'
  as $$
declare
  v_id text;
begin
  if p_kind not in ('wikidata', 'google') then raise exception 'bad kind'; end if;
  if p_result not in ('matched', 'not_found', 'found', 'closed', 'unclear') then raise exception 'bad result'; end if;
  if coalesce(p_cost_cents, 0) > 0 then
    insert into place_google_lookups (candidate_id, cost_cents) values (null, p_cost_cents);
  end if;
  v_id := case
    when p_kind = 'wikidata' and p_id ~ '^Q[0-9]{1,12}$'
         and not exists (select 1 from places o where o.wikidata_id = p_id) then p_id
    when p_kind = 'google' and p_result = 'found' and p_id ~ '^[A-Za-z0-9_-]+$' and char_length(p_id) between 10 and 400 then p_id
  end;
  update places p set
    -- Wikidata's item already belongs to another place: noted as same_as (a likely duplicate), id not moved.
    checks = p.checks || jsonb_build_object(p_kind, jsonb_strip_nulls(jsonb_build_object('at', now(), 'result', p_result, 'id', p_id,
      'same_as', case when p_kind = 'wikidata' and p_id is not null and v_id is null
                      then (select o.city_key || '/' || o.slug from places o where o.wikidata_id = p_id limit 1) end))),
    wikidata_id = case when p_kind = 'wikidata' then coalesce(p.wikidata_id, v_id) else p.wikidata_id end,
    google_place_id = case when p_kind = 'google' then coalesce(p.google_place_id, v_id) else p.google_place_id end,
    last_checked_at = now(),
    updated_at = now()
  where p.city_key = p_city_key and p.slug = p_slug;
  -- Closed for good: off Explore, the same flag the AI job and Admin use. Never overrides an admin's choice.
  if p_kind = 'google' and p_result = 'closed' then
    insert into site_content (kind, key, data, updated_at)
    values ('place', p_city_key || '/' || p_slug, jsonb_build_object('hidden', 'true', 'hiddenBy', 'auto', 'why', 'closed'), now())
    on conflict (kind, key) do nothing;
  end if;
end;
$$;

revoke all on function public.place_checks_due(text, integer) from public, anon, authenticated;
revoke all on function public.place_check_result(text, text, text, text, text, numeric) from public, anon, authenticated;
grant execute on function public.place_checks_due(text, integer) to service_role;
grant execute on function public.place_check_result(text, text, text, text, text, numeric) to service_role;

notify pgrst, 'reload schema';
