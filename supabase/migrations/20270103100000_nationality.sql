-- Nationality, driving licence country and languages, kept private, for visa, entry, driving permit and advisory
-- notices on trips abroad.
-- Paste into the Supabase SQL Editor and click Run. Safe to run more than once. Needs notifications.sql first.
--
-- traveller_private   one row per person: their nationalities (ISO codes, up to 4 for dual citizens), the country
--                     their driving licence is from and the languages they speak. Only that
--                     person can read or change it: not on profiles (which others can read), not visible to other
--                     travellers, not copied with trips. Free on every plan.
-- entry_check_due()   for the daily check (api/entry-check.ts, service role only): everyone with a trip starting in
--                     the next 120 days (owner or going), their nationalities (if saved) and the places on each,
--                     so the server can send 🔔s: a country needs a permit, e-visa or visa on their passport; the
--                     apply-by date has come; a country on the trip is at travel advisory level 3 or 4.

-- 1. The private row -----------------------------------------------------------------------------------------

create table if not exists public.traveller_private (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nationalities text[] not null default '{}',
  -- The country your driving licence is from (ISO code), for International Driving Permit notices.
  licence text,
  -- Languages you speak (names from the app's list), for trip pages and Ask AI.
  languages text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.traveller_private add column if not exists licence text;
alter table public.traveller_private add column if not exists languages text[] not null default '{}';

alter table public.traveller_private drop constraint if exists traveller_private_nationalities_shape;
alter table public.traveller_private add constraint traveller_private_nationalities_shape check (
  cardinality(nationalities) <= 4 and array_to_string(nationalities, ',') ~ '^([A-Z]{2}(,[A-Z]{2})*)?$'
);

alter table public.traveller_private drop constraint if exists traveller_private_licence_shape;
alter table public.traveller_private add constraint traveller_private_licence_shape check (licence is null or licence ~ '^[A-Z]{2}$');
alter table public.traveller_private drop constraint if exists traveller_private_languages_shape;
alter table public.traveller_private add constraint traveller_private_languages_shape check (
  cardinality(languages) <= 6 and pg_column_size(languages) < 400
);

alter table public.traveller_private enable row level security;

drop policy if exists "traveller_private own read" on public.traveller_private;
create policy "traveller_private own read" on public.traveller_private for select to authenticated using (user_id = auth.uid());
drop policy if exists "traveller_private own insert" on public.traveller_private;
create policy "traveller_private own insert" on public.traveller_private for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "traveller_private own update" on public.traveller_private;
create policy "traveller_private own update" on public.traveller_private for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "traveller_private own delete" on public.traveller_private;
create policy "traveller_private own delete" on public.traveller_private for delete to authenticated using (user_id = auth.uid());

-- Signed-out visitors get nothing. This project doesn't grant new tables automatically, so grant by hand.
revoke all on public.traveller_private from anon;
grant select, insert, update, delete on public.traveller_private to authenticated;
grant select on public.traveller_private to service_role;

-- 2. What the daily entry check looks at ---------------------------------------------------------------------
-- A trip counts for its owner and for anyone on it who said they're going. Places are where you stay and what
-- you do (ideas left out); arrivals are where journeys land, used only when a trip has no places yet (so a
-- connection airport on a planned trip doesn't count as a destination).

drop function if exists public.entry_check_due(integer);
create or replace function public.entry_check_due(lim integer default 5000)
returns table (user_id uuid, nationalities text[], trip_id uuid, title text, start_date date, places text[], arrivals text[])
language sql stable security definer set search_path = public as $$
  with people as (
    select t.id as trip_id, t.owner_id as uid from trips t
     where t.archived_at is null and t.start_date between current_date and current_date + 120
    union
    select m.trip_id, m.user_id from trip_members m
      join trips t on t.id = m.trip_id
     where m.rsvp = 'going' and t.archived_at is null and t.start_date between current_date and current_date + 120
  )
  select p.uid, coalesce(tp.nationalities, '{}'), t.id, t.title, t.start_date,
         array(
           select distinct nullif(trim(i.details->>'location'), '')
             from itinerary_items i
            where i.trip_id = t.id and i.category in ('stay', 'activity') and i.day is not null
              and coalesce((i.details->>'idea')::boolean, false) = false
              and nullif(trim(i.details->>'location'), '') is not null
            limit 40
         ),
         array(
           select distinct nullif(trim(i.details->>'to'), '')
             from itinerary_items i
            where i.trip_id = t.id and i.category = 'travel'
              and nullif(trim(i.details->>'to'), '') is not null
            limit 20
         )
    from people p
    left join traveller_private tp on tp.user_id = p.uid
    join trips t on t.id = p.trip_id
   order by t.start_date
   limit lim;
$$;

revoke all on function public.entry_check_due(integer) from public, anon, authenticated;
grant execute on function public.entry_check_due(integer) to service_role;

-- The checker writes 🔔 rows (kind 'entry') with the service role.
grant select, insert on public.notifications to service_role;
