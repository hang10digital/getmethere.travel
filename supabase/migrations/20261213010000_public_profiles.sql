-- Public profiles (2026-12-13): a share handle, who can see your profile, and whether upcoming trips show.
-- Run once in the Supabase SQL Editor before merging the "shareable profiles" PR. Safe to run again.
--
-- profiles.username            getmethere.travel/u/<username>; lowercase letters, digits, _; 3–24; unique
-- profiles.profile_visibility  'public' (anyone, with a link-preview card), 'travellers' (signed in; default),
--                              'private' (travel friends only)
-- profiles.show_upcoming_trips false hides trips that haven't started yet from your profile
-- profile_friends(uid)         someone's accepted travel friends, only if their setting lets the caller see them
--
-- Sample travellers get a handle made from their name and are set to Public so the showcase has examples.

alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists profile_visibility text not null default 'travellers';
alter table public.profiles add column if not exists show_upcoming_trips boolean not null default true;

alter table public.profiles drop constraint if exists profiles_username_format;
alter table public.profiles add constraint profiles_username_format check (username ~ '^[a-z0-9][a-z0-9_]{2,23}$');
alter table public.profiles drop constraint if exists profiles_username_reserved;
alter table public.profiles add constraint profiles_username_reserved check (username not in (
  'admin', 'administrator', 'settings', 'account', 'api', 'support', 'help', 'getmethere', 'getmethere_travel', 'travel',
  'people', 'trips', 'lists', 'places', 'me', 'new', 'edit', 'profile', 'official', 'staff', 'team', 'null', 'undefined'));
alter table public.profiles drop constraint if exists profiles_visibility_values;
alter table public.profiles add constraint profiles_visibility_values check (profile_visibility in ('public', 'travellers', 'private'));
create unique index if not exists profiles_username_key on public.profiles (username);

-- Travel friends are private to the two people (RLS on friendships), so profiles read them through this.
create or replace function public.profile_friends(uid uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select case when f.requester_id = uid then f.addressee_id else f.requester_id end
  from friendships f
  join profiles p on p.id = uid
  where f.status = 'accepted'
    and (f.requester_id = uid or f.addressee_id = uid)
    and (
      auth.uid() = uid
      or p.profile_visibility = 'public'
      or (p.profile_visibility = 'travellers' and auth.uid() is not null)
      or exists (
        select 1 from friendships g
        where g.status = 'accepted'
          and ((g.requester_id = uid and g.addressee_id = auth.uid()) or (g.addressee_id = uid and g.requester_id = auth.uid()))
      )
    );
$$;
revoke all on function public.profile_friends(uuid) from public;
grant execute on function public.profile_friends(uuid) to anon, authenticated;

-- Sample travellers: a handle from their name (numbered when two share one) and a Public profile.
with sample as (
  select p.id, left(nullif(regexp_replace(lower(p.name), '[^a-z0-9]+', '', 'g'), ''), 20) as base
  from public.profiles p
  join auth.users u on u.id = p.id
  where (u.email like '%samples.getmethere.travel' or u.email like '%@friends.getmethere.travel')
    and p.username is null
),
numbered as (
  select id, base, row_number() over (partition by base order by id) as n from sample where length(base) >= 3
),
handles as (
  select id, case when n = 1 then base else left(base, 18) || '_' || n end as handle from numbered
)
update public.profiles p
set username = h.handle, profile_visibility = 'public'
from handles h
where p.id = h.id
  and not exists (select 1 from public.profiles q where q.username = h.handle);

-- Undo (drops the settings): alter table public.profiles drop column username, drop column profile_visibility,
--   drop column show_upcoming_trips; drop function public.profile_friends(uuid);
