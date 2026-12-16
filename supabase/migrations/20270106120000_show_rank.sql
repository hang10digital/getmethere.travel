-- Show my rank (Settings → Profile): an opt-in mini rank badge on your profile ("Level 45 · Nomad").
--
-- profiles.show_rank: off by default, so nobody's rank shows unless they turn it on.
-- profiles_for() returns it alongside the other profile settings (same privacy rule: only to people who can
-- see the profile). The rank itself is worked out in the app from the trips the viewer can see, like badges.
-- Safe to run more than once.

alter table public.profiles add column if not exists show_rank boolean not null default false;

drop function if exists public.profiles_for(uuid[]);
create function public.profiles_for(p_ids uuid[])
returns table (
  id uuid, name text, home_city text, avatar_url text, plan public.plan_id, created_at timestamptz,
  travel_styles text[], username text, profile_visibility text,
  bio text, home_airport text, dream_destinations text[], countries_visited text[], show_upcoming_trips boolean,
  first_name text, last_name text, cover_url text, instagram text, countries_hidden text[], preferences jsonb,
  show_rank boolean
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
         case when p.id = auth.uid() then p.preferences end,
         case when ok then p.show_rank end
  from profiles p
  cross join lateral (select public.can_see_profile(p.id) as ok) v
  where p.id = any(p_ids[1:300])
    and (auth.uid() = p.id or not (p.id in (select public.suspended_user_ids())) or public.is_admin())
$$;
revoke all on function public.profiles_for(uuid[]) from public;
grant execute on function public.profiles_for(uuid[]) to anon, authenticated, service_role;

-- Undo: run the profiles_for definition from 20261219100000_scraper_lockdown.sql again, then
--   alter table public.profiles drop column show_rank;
