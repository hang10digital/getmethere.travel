-- Scraper lock-down, part 1 (2026-12-14).
--
-- The app reads Supabase straight from the browser with the public anon key, so anything the anon role
-- can read, a script can read too, without visiting the site. This file closes the gaps that leak more
-- than the pages themselves show. Safe to run more than once. Run it AFTER the matching app deploy
-- (the new app falls back to the old reads until this has run; the old app keeps working afterwards,
-- just without other people's profile details until the new app is live).
--
-- 1. "Link only" trips really are link only. Before: anyone could list every unlisted trip and its plans
--    (hotels, dates) with one request. Now a non-member sees an unlisted trip only when the request names
--    that trip's id in the x-trip-links header (the app adds it for trips it asks for by id, i.e. the
--    link was opened). Owners, members and admins see their trips as before.
-- 2. Internal helper functions can't be called from the browser. The live project already refuses them
--    to signed-out visitors (checked 2026-12-14), but the migration files only revoke them from PUBLIC, so
--    signed-in users (or a fresh project) may still reach befriend() (make any two people travel friends,
--    which opens friends-only profiles), approve_claim_internal() / set_claim_code() (take over a business
--    claim) and log_admin(). This revokes them from everyone but the server.
-- 3. Profile privacy is enforced in the database. Before: every profile column of every person was
--    readable, including "Only travel friends" profiles, plan_renews_at and display preferences.
--    Now the table only gives the card columns; the rest comes from profiles_for(), which applies the
--    profile's visibility setting (public / signed-in travellers / travel friends).
-- 4. Admin functions aren't callable by signed-out visitors at all (they already refused non-admins).

-- ---------- 1. Link-only trips ----------

create or replace function public.link_trip_ids()
returns uuid[]
language sql
stable
set search_path = ''
as $$
  select coalesce(array_agg(x::uuid), '{}'::uuid[])
  from (
    select x
    from unnest(string_to_array(left(coalesce(
      (nullif(current_setting('request.headers', true), '')::json ->> 'x-trip-links'), ''), 4000), ',')) as x
    where x ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    limit 100
  ) s
$$;
grant execute on function public.link_trip_ids() to anon, authenticated, service_role;

create or replace function public.can_view_trip(t uuid)
returns boolean
language sql
stable
security definer
set search_path = 'public'
as $$
  select exists (
    select 1 from trips
    where id = t
      and (visibility = 'public' or (visibility = 'unlisted' and t = any(public.link_trip_ids())))
      and hidden_at is null and not public.is_suspended(owner_id)
  ) or public.is_trip_member(t);
$$;

drop policy if exists "view public, unlisted or own trips" on public.trips;
drop policy if exists "view public, linked or own trips" on public.trips;
create policy "view public, linked or own trips" on public.trips for select using (
  owner_id = (select auth.uid())
  or id in (select public.my_trip_ids())
  or (
    (visibility = 'public' or (visibility = 'unlisted' and id in (select unnest(public.link_trip_ids()))))
    and hidden_at is null
    and not (owner_id in (select public.suspended_user_ids()))
  )
);

-- ---------- 2. Internal helpers: server and other database functions only ----------

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.befriend(uuid, uuid)',
    'public.are_friends(uuid, uuid)',
    'public.log_admin(text, uuid, uuid, text)',
    'public.require_admin()',
    'public.approve_claim_internal(uuid, text, uuid)',
    'public.set_claim_code(uuid, text, text, boolean)',
    'public.ai_monthly_allowance(public.plan_id)',
    'public.trip_storage_cap_mb(uuid)',
    'public.trip_storage_used(uuid)',
    'public.trip_date_range(uuid, date, date)',
    'public.slow_down_tier(uuid)',
    'public.slow_down_today(uuid, text)'
  ] loop
    if to_regprocedure(f) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', f);
      execute format('grant execute on function %s to service_role', f);
    end if;
  end loop;
end $$;

-- Admin functions check is_admin() themselves; signed-out visitors don't need to reach them at all.
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'admin\_%'
  loop
    execute format('revoke execute on function %s from public, anon', r.sig);
  end loop;
end $$;

-- ---------- 3. Profiles: card columns direct, the rest by visibility ----------

-- Who may see the full profile of `uid` (same rule as canSeeProfile in src/lib/profile.ts).
create or replace function public.can_see_profile(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = 'public'
as $$
  select auth.uid() = uid
    or public.is_admin()
    or exists (
      select 1 from profiles p
      where p.id = uid
        and (
          coalesce(p.profile_visibility, 'public') = 'public'
          or (p.profile_visibility = 'travellers' and auth.uid() is not null)
          or (auth.uid() is not null and exists (
            select 1 from friendships f
            where f.status = 'accepted'
              and ((f.requester_id = uid and f.addressee_id = auth.uid()) or (f.addressee_id = uid and f.requester_id = auth.uid()))
          ))
        )
    );
$$;
revoke all on function public.can_see_profile(uuid) from public;
grant execute on function public.can_see_profile(uuid) to anon, authenticated, service_role;

-- Profiles by id, with the details blanked where the viewer isn't allowed to see them.
-- Preferences only come back for your own profile; plan_renews_at never does (admins use admin_user_extras).
drop function if exists public.profiles_for(uuid[]);
create function public.profiles_for(p_ids uuid[])
returns table (
  id uuid, name text, home_city text, avatar_url text, plan public.plan_id, created_at timestamptz,
  travel_styles text[], username text, profile_visibility text,
  bio text, home_airport text, dream_destinations text[], countries_visited text[], show_upcoming_trips boolean,
  first_name text, last_name text, cover_url text, instagram text, countries_hidden text[], preferences jsonb
)
language sql
stable
security definer
set search_path = 'public'
as $$
  select p.id, p.name, p.home_city, p.avatar_url, p.plan, p.created_at,
         p.travel_styles, p.username, p.profile_visibility,
         case when ok then p.bio end,
         case when ok then p.home_airport end,
         case when ok then p.dream_destinations end,
         case when ok then p.countries_visited end,
         case when ok then p.show_upcoming_trips end,
         case when ok then p.first_name end,
         case when ok then p.last_name end,
         case when ok then p.cover_url end,
         case when ok then p.instagram end,
         case when ok then p.countries_hidden end,
         case when p.id = auth.uid() then p.preferences end
  from profiles p
  cross join lateral (select public.can_see_profile(p.id) as ok) v
  where p.id = any(p_ids[1:300])
    and (auth.uid() = p.id or not (p.id in (select public.suspended_user_ids())) or public.is_admin())
$$;
revoke all on function public.profiles_for(uuid[]) from public;
grant execute on function public.profiles_for(uuid[]) to anon, authenticated, service_role;

-- Direct reads: card columns only (names, photos, home town, travel styles, plan badge, handle).
revoke select on public.profiles from anon, authenticated;
grant select (id, name, home_city, avatar_url, plan, created_at, travel_styles, username, profile_visibility)
  on public.profiles to anon, authenticated;

-- Undo (puts the old, open reads back):
--   grant select on public.profiles to anon, authenticated;
--   drop policy "view public, linked or own trips" on public.trips;
--   create policy "view public, unlisted or own trips" on public.trips for select using (owner_id = (select auth.uid())
--     or id in (select public.my_trip_ids()) or (visibility <> 'private' and hidden_at is null
--     and not (owner_id in (select public.suspended_user_ids()))));
--   (and the can_view_trip body without link_trip_ids)
