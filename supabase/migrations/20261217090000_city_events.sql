-- City events (2026-12-14): the signature annual events of each city, worth planning a trip around
-- (parades, festivals, Christmas markets, Comic-Con, whale season). Curated and fact-checked, not a
-- listings feed: roughly 15 to 50 per city. Shown as "Upcoming events" on city pages, an events page per
-- city (/places/<city>/events) with a month filter, a note on trips whose dates overlap one, and the
-- "When to go" part of city guides.
--
-- * city_events: one row per event. `runs` says when it happens in a year (the app works out the next
--   dates), `dates` holds announced dates for coming editions. Every row has a source and
--   last_checked_at, so the oldest can be re-checked first. Anyone can read; only admins change them.
-- * hearts.kind and thing_stats() also take 'event' (key "<city key>|<event id>") so events can be saved.
--
-- Each city's events come in their own file (events-<city>.sql), made by scripts/events/build_events.py.
-- Needs guide-saves.sql first. Safe to run more than once.

create table if not exists public.city_events (
  id text primary key check (char_length(id) between 3 and 120),        -- "<city key>|<slug>"
  city_key text not null check (char_length(city_key) between 1 and 80),
  name text not null check (char_length(name) between 2 and 120),
  kind text not null check (kind in ('festival', 'parade', 'holiday', 'sport', 'music', 'arts', 'food', 'nature', 'show')),
  summary text not null check (char_length(summary) <= 400),
  -- When it happens each year: [{"start": spec, "end": spec} | {"start": spec, "days": n}], see city-events.ts.
  runs jsonb not null default '[]'::jsonb,
  -- Announced dates of coming editions: [["2027-07-22", "2027-07-25"], ...]. These win over `runs`.
  dates jsonb not null default '[]'::jsonb,
  when_text text not null check (char_length(when_text) <= 120),         -- "Two Sunday evenings in mid-December"
  area text check (char_length(area) <= 80),                              -- a neighbourhood name, linked when the city has it
  venue text check (char_length(venue) <= 160),
  place_title text check (char_length(place_title) <= 120),               -- a place page to link to, when we have it
  location text check (char_length(location) <= 80),                     -- town for Add to trip, when not the city itself
  cost text check (cost in ('free', 'paid', 'mixed')),
  cost_note text check (char_length(cost_note) <= 120),
  official_url text check (char_length(official_url) <= 400),
  sources text[] not null default '{}',
  photo_url text check (char_length(photo_url) <= 600),
  photo_credit text check (char_length(photo_credit) <= 200),
  photo_link text check (char_length(photo_link) <= 400),
  -- 3 = worth planning a trip around, 2 = a highlight if you're in town, 1 = nice to catch.
  fame smallint not null default 1 check (fame between 1 and 3),
  hidden boolean not null default false,
  last_checked_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists city_events_city on public.city_events (city_key) where not hidden;

alter table public.city_events enable row level security;

drop policy if exists "city events are public" on public.city_events;
create policy "city events are public" on public.city_events for select using (not hidden or public.is_admin());

drop policy if exists "admins change city events" on public.city_events;
create policy "admins change city events" on public.city_events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.city_events to anon, authenticated;
grant insert, update, delete on public.city_events to authenticated;

-- Saving an event.
alter table public.hearts drop constraint if exists hearts_kind_check;
alter table public.hearts add constraint hearts_kind_check
  check (kind in ('place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide', 'event'));

drop function if exists public.thing_stats(text, text[]);

create function public.thing_stats(p_kind text, p_keys text[])
returns table(key text, hearts integer, trips integer, rating numeric, ratings integer, ups integer, downs integer)
language plpgsql stable security definer
set search_path to ''
as $_$
declare
  keys text[] := p_keys[1:300];
  trips_q text := 'select null::text as key, 0 as n where false';
  reviews_q text := 'select null::text as key, null::numeric as avg, 0 as n, 0 as up, 0 as down where false';
  -- Hearts: one per person. For places, putting it on one of your lists counts as a heart too.
  hearts_q text := $q$select h.key, count(*)::integer as n from public.hearts h where h.kind = $2 and h.key = any($1) group by h.key$q$;
begin
  if p_kind not in ('place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide', 'event') or keys is null then
    return;
  end if;

  if p_kind = 'place' then
    hearts_q := $q$
      select u.key, count(distinct u.user_id)::integer as n
      from (
        select h.key, h.user_id from public.hearts h where h.kind = 'place' and h.key = any($1)
        union
        select i.place_key, l.owner_id from public.list_items i join public.lists l on l.id = i.list_id where i.place_key = any($1)
      ) u
      group by u.key $q$;
    trips_q := $q$
      select p.key, count(distinct p.trip_id)::integer as n
      from (
        select i.trip_id,
               coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
                 public.place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) as key
        from public.itinerary_items i
        where i.category in ('stay', 'activity')
          and coalesce(i.details ->> 'idea', 'false') <> 'true'
      ) p
      where p.key = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.city_key || '/' || r.slug as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.place_reviews r where (r.city_key || '/' || r.slug) = any($1) group by 1 $q$;
  elsif p_kind in ('area', 'city', 'experience') then
    reviews_q := $q$
      select v.key, null::numeric as avg, 0 as n,
             count(*) filter (where v.vote = 1)::integer as up, count(*) filter (where v.vote = -1)::integer as down
      from public.content_votes v where v.kind = $2 and v.key = any($1) group by 1 $q$;
  elsif p_kind = 'lounge' then
    trips_q := $q$
      select i.details ->> 'loungeId' as key, count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.details ? 'loungeId' and (i.details ->> 'loungeId') = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.lounge_id as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.lounge_reviews r where r.lounge_id = any($1) group by 1 $q$;
  end if;

  return query execute format($q$
    with k as (select distinct x as key from unnest($1) as x where x is not null),
         h as (%s),
         t as (%s),
         r as (%s)
    select k.key, coalesce(h.n, 0), coalesce(t.n, 0), r.avg, coalesce(r.n, 0), coalesce(r.up, 0), coalesce(r.down, 0)
    from k left join h on h.key = k.key left join t on t.key = k.key left join r on r.key = k.key
  $q$, hearts_q, trips_q, reviews_q) using keys, p_kind;
end;
$_$;

revoke all on function public.thing_stats(text, text[]) from public;
grant execute on function public.thing_stats(text, text[]) to anon, authenticated;

notify pgrst, 'reload schema';
