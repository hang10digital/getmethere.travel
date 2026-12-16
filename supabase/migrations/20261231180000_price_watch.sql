-- Price watch on booked trips, and quiet price collecting for a later "fair price check".
--
-- price_watches       one row per watched plan (a booked flight, or a booked stay that can still be cancelled
--                     for free), written by the daily checker (api/price-watch.ts, service role). Planners on the
--                     trip can read it and switch it off or back on (`off`), nothing else. A plan with no row is
--                     watched with the defaults; the row appears on its first check.
-- price_watch_due()   the plans the checker should look at today, with what was paid and who to tell. Server only.
-- fair_price_samples  hotel prices per night from booking emails and files read with AI (api/email-in.ts,
--                     api/file-read.ts). No person or trip is stored, only the hotel, the city, the dates and the
--                     price. Nothing shows these yet: a fair price check appears once 10+ bookings match.
--
-- Prices stay private to planners (item_costs). Needs notifications.sql and budget.sql first. Safe to run more than once.

-- 1. What the checker found -----------------------------------------------------------------------------

create table if not exists public.price_watches (
  item_id uuid primary key references public.itinerary_items (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  -- A planner switched it off for this plan.
  off boolean not null default false,
  -- The last check: the lowest comparable price now (per person for flights, the whole stay for hotels),
  -- where to see it, and a line saying what happened ("Checked today: no cheaper fare on Alaska").
  last_checked_at timestamptz,
  now_price numeric(12, 2),
  now_currency text check (now_currency is null or now_currency ~ '^[A-Z]{3}$'),
  now_link text check (char_length(now_link) <= 1000),
  note text check (char_length(note) <= 300),
  -- The lowest price seen so far, and the price we last told them about (a new 🔔 only when it drops 5% more).
  lowest_price numeric(12, 2),
  notified_price numeric(12, 2),
  notified_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists price_watches_trip_idx on public.price_watches (trip_id);

alter table public.price_watches enable row level security;

drop policy if exists "price watches planners read" on public.price_watches;
create policy "price watches planners read" on public.price_watches for select to authenticated using (public.can_edit_trip(trip_id));
drop policy if exists "price watches planners add" on public.price_watches;
create policy "price watches planners add" on public.price_watches for insert to authenticated
  with check (public.can_edit_trip(trip_id) and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = price_watches.trip_id));
drop policy if exists "price watches planners switch" on public.price_watches;
create policy "price watches planners switch" on public.price_watches for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));

-- People only switch a watch off or on: the checker owns everything else.
revoke all on public.price_watches from anon, authenticated;
grant select on public.price_watches to authenticated;
grant insert (item_id, trip_id, off) on public.price_watches to authenticated;
grant update (off) on public.price_watches to authenticated;
grant select, insert, update, delete on public.price_watches to service_role;

-- 2. What to check today ---------------------------------------------------------------------------------
--
-- Booked (confirmation number or ✓ Booked) flights and stays on the itinerary, still ahead, with a price.
-- Stays only while they can be cancelled for free (details.freeCancelUntil today or later, or details.refundable).
-- notify_user: whoever saved the price if they can still plan the trip, else the trip's owner.
-- travellers: people on the plan (details.who), else the owner and everyone going.
-- return_day: for a flight whose price covers the way back too, the day of the flight back (a later flight on the
-- trip with the airports swapped and no price of its own).

drop function if exists public.price_watch_due(integer);
create or replace function public.price_watch_due(lim integer default 2000, only_item uuid default null)
returns table (
  item_id uuid, trip_id uuid, title text, subtype text, day date, details jsonb,
  amount numeric, currency text, per_person boolean,
  notify_user uuid, plan text, is_admin boolean, travellers integer, return_day date,
  off boolean, last_checked_at timestamptz, notified_price numeric, lowest_price numeric
)
language sql stable security definer set search_path = public as $$
  with booked as (
    select i.*, c.amount, c.currency, c.per_person, c.updated_by, t.owner_id
      from itinerary_items i
      join item_costs c on c.item_id = i.id
      join trips t on t.id = i.trip_id
     where i.day > current_date
       and (only_item is null or i.id = only_item)
       and i.day <= current_date + 330
       and t.archived_at is null
       and (coalesce(i.details->>'confirmation', '') <> '' or coalesce((i.details->>'booked')::boolean, false))
       and coalesce((i.details->>'idea')::boolean, false) = false
       and (
         (i.category = 'travel' and i.subtype = 'flight')
         or (i.category = 'stay' and (
               (i.details->>'freeCancelUntil' ~ '^\d{4}-\d{2}-\d{2}$' and (i.details->>'freeCancelUntil')::date >= current_date)
               or coalesce((i.details->>'refundable')::boolean, false)))
       )
  )
  select b.id, b.trip_id, b.title, b.subtype, b.day, b.details,
         b.amount, b.currency, b.per_person,
         who.uid, p.plan, exists (select 1 from admins a where a.user_id = who.uid),
         greatest(1, coalesce(
           nullif(jsonb_array_length(case when jsonb_typeof(b.details->'who') = 'array' then b.details->'who' else '[]'::jsonb end), 0),
           1 + (select count(*) from trip_members m where m.trip_id = b.trip_id and m.rsvp = 'going')::int
         )),
         (select min(r.day) from itinerary_items r
           where r.trip_id = b.trip_id and r.id <> b.id and r.category = 'travel' and r.subtype = 'flight'
             and r.day > b.day
             and not exists (select 1 from item_costs rc where rc.item_id = r.id)
             and upper(coalesce(r.details->>'fromCode', '')) <> ''
             and upper(r.details->>'fromCode') = upper(coalesce(b.details->>'toCode', ''))
             and upper(coalesce(r.details->>'toCode', '')) = upper(coalesce(b.details->>'fromCode', ''))),
         coalesce(w.off, false), w.last_checked_at, w.notified_price, w.lowest_price
    from booked b
    cross join lateral (
      select case when b.updated_by is not null and (
                    b.updated_by = b.owner_id
                    or exists (select 1 from trip_members m where m.trip_id = b.trip_id and m.user_id = b.updated_by and m.role = 'planner'))
                  then b.updated_by else b.owner_id end as uid
    ) who
    left join profiles p on p.id = who.uid
    left join price_watches w on w.item_id = b.id
   where coalesce(w.off, false) = false
   order by b.day, b.id
   limit lim;
$$;
revoke all on function public.price_watch_due(integer, uuid) from public, anon, authenticated;
grant execute on function public.price_watch_due(integer, uuid) to service_role;

-- 3. Prices for a later fair price check ---------------------------------------------------------------

create table if not exists public.fair_price_samples (
  id bigint generated always as identity primary key,
  kind text not null default 'stay' check (kind in ('stay')),
  -- email: a forwarded booking email. file: a ticket or confirmation uploaded to a trip and read with AI.
  source text not null check (source in ('email', 'file')),
  -- One sample per plan in an import ("<import id>:<plan number>"), so reading it again doesn't count twice.
  source_ref text not null unique check (char_length(source_ref) <= 80),
  place_name text not null check (char_length(place_name) <= 160),
  google_place_id text check (char_length(google_place_id) <= 300),
  city text check (char_length(city) <= 160),
  checkin date not null,
  nights integer not null check (nights between 1 and 60),
  nightly numeric(12, 2) not null check (nightly > 0),
  total numeric(12, 2) not null check (total > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now()
);

create index if not exists fair_price_samples_place_idx on public.fair_price_samples (google_place_id, checkin);
create index if not exists fair_price_samples_city_idx on public.fair_price_samples (lower(city), checkin);

alter table public.fair_price_samples enable row level security;
-- Nobody reads these from the app yet; only the server writes them.
revoke all on public.fair_price_samples from anon, authenticated;
grant select, insert on public.fair_price_samples to service_role;

-- The checker also needs these (this project doesn't grant new things to the service role by itself).
grant select, insert, update on public.notifications to service_role;
grant select on public.profiles to service_role;
grant select on public.admins to service_role;

notify pgrst, 'reload schema';
