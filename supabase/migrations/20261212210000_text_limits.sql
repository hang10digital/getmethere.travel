-- Text limits on everything people type (2026-12-12), so nobody can paste a novel or spam
-- a field. The app cuts input at the same numbers (src/lib/limits.ts) and shows a quiet
-- counter near the limit; these checks stop anything sent around the app.
--
-- Limits already in place and kept: trip title 120, bio 200, place and lounge tips 1000,
-- trip chat 2000, list title 120, list place names 160.
--
-- Before adding each check, any older text over the new limit is cut to fit, so the checks
-- can't fail on existing rows. On 2026-12-12 every row readable without signing in was well
-- under these limits (longest plan note 116, longest name 18, longest list intro 236).
-- Safe to run more than once.

-- To see what would be cut first, run this on its own (read only):
--   select 'profiles.name' as field, count(*) from profiles where char_length(name) > 60
--   union all select 'profiles.home_city', count(*) from profiles where char_length(home_city) > 80
--   union all select 'trips.destination', count(*) from trips where char_length(destination) > 120
--   union all select 'items.title', count(*) from itinerary_items where char_length(title) > 160
--   union all select 'items.notes', count(*) from itinerary_items where char_length(details->>'notes') > 500
--   union all select 'lists.intro', count(*) from lists where char_length(intro) > 2000
--   union all select 'list_items.note', count(*) from list_items where char_length(note) > 500;

-- The longest entry in a text array, for checks on lists of short strings.
create or replace function public.longest_text(arr text[]) returns integer
  language sql immutable parallel safe
  set search_path to 'public'
as $$ select coalesce(max(char_length(x)), 0) from unnest(arr) as x $$;

-- ---------- Profiles ----------
update public.profiles set name = left(name, 60) where char_length(name) > 60;
update public.profiles set home_city = left(home_city, 80) where char_length(home_city) > 80;
update public.profiles set avatar_url = null where char_length(avatar_url) > 1000;
update public.profiles
  set dream_destinations = array(select left(x, 60) from unnest(dream_destinations) as x)
  where public.longest_text(dream_destinations) > 60;

alter table public.profiles drop constraint if exists profiles_name_length;
alter table public.profiles add constraint profiles_name_length check (char_length(name) <= 60);
alter table public.profiles drop constraint if exists profiles_home_city_length;
alter table public.profiles add constraint profiles_home_city_length check (char_length(home_city) <= 80);
alter table public.profiles drop constraint if exists profiles_avatar_url_length;
alter table public.profiles add constraint profiles_avatar_url_length check (char_length(avatar_url) <= 1000);
alter table public.profiles drop constraint if exists profiles_dream_length;
alter table public.profiles add constraint profiles_dream_length check (public.longest_text(dream_destinations) <= 60);

-- New accounts take their name from sign-up; cut it so a long name can't block sign-up.
create or replace function public.handle_new_user() returns trigger
  language plpgsql security definer
  set search_path to 'public'
as $$
begin
  insert into profiles (id, name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)), 60));
  return new;
end;
$$;

-- ---------- Trips ----------
update public.trips set destination = left(destination, 120) where char_length(destination) > 120;
update public.trips set cover_url = null where char_length(cover_url) > 1000;
update public.trips set hidden_reason = left(hidden_reason, 500) where char_length(hidden_reason) > 500;

alter table public.trips drop constraint if exists trips_destination_length;
alter table public.trips add constraint trips_destination_length check (char_length(destination) <= 120);
alter table public.trips drop constraint if exists trips_cover_url_length;
alter table public.trips add constraint trips_cover_url_length check (char_length(cover_url) <= 1000);
alter table public.trips drop constraint if exists trips_hidden_reason_length;
alter table public.trips add constraint trips_hidden_reason_length check (char_length(hidden_reason) <= 500);

-- A copy's title gets " (my copy)" on the end; keep it within the 120 a title allows.
create or replace function public.copy_trip(source uuid) returns uuid
  language plpgsql
  set search_path to 'public'
as $$
declare
  src trips;
  new_id uuid;
begin
  select * into src from trips where id = source;
  if not found then
    raise exception 'Trip not found';
  end if;
  insert into trips (owner_id, title, destination, start_date, end_date, cover_emoji, cover_url, visibility, copied_from_id)
  values (auth.uid(), left(src.title, 110) || ' (my copy)', src.destination, src.start_date, src.end_date, src.cover_emoji, src.cover_url, 'private', src.id)
  returning id into new_id;
  insert into itinerary_items (trip_id, day, category, subtype, title, details, sort_time, created_by)
  select new_id, day, category, subtype, title, details, sort_time, auth.uid() from itinerary_items where trip_id = source;
  return new_id;
end;
$$;

-- ---------- Plans on a trip ----------
-- Typed fields inside details: notes 500; where/from/to/airline/place 160; confirmation 60;
-- flight number 12. The whole details object stays under 12,000 characters.
update public.itinerary_items set title = left(title, 160) where char_length(title) > 160;
update public.itinerary_items set subtype = left(subtype, 40) where char_length(subtype) > 40;
update public.itinerary_items i
  set details = (
    select coalesce(jsonb_object_agg(
      e.key,
      case
        when jsonb_typeof(e.value) <> 'string' then e.value
        when e.key = 'notes' then to_jsonb(left(e.value #>> '{}', 500))
        when e.key in ('from', 'to', 'location', 'airline', 'placeName') then to_jsonb(left(e.value #>> '{}', 160))
        when e.key = 'confirmation' then to_jsonb(left(e.value #>> '{}', 60))
        when e.key = 'flightNumber' then to_jsonb(left(e.value #>> '{}', 12))
        else e.value
      end), '{}'::jsonb)
    from jsonb_each(i.details) as e)
  where jsonb_typeof(i.details) = 'object'
    and (char_length(i.details ->> 'notes') > 500
      or char_length(i.details ->> 'from') > 160
      or char_length(i.details ->> 'to') > 160
      or char_length(i.details ->> 'location') > 160
      or char_length(i.details ->> 'airline') > 160
      or char_length(i.details ->> 'placeName') > 160
      or char_length(i.details ->> 'confirmation') > 60
      or char_length(i.details ->> 'flightNumber') > 12);

alter table public.itinerary_items drop constraint if exists itinerary_items_title_length;
alter table public.itinerary_items add constraint itinerary_items_title_length check (char_length(title) <= 160);
alter table public.itinerary_items drop constraint if exists itinerary_items_subtype_length;
alter table public.itinerary_items add constraint itinerary_items_subtype_length check (char_length(subtype) <= 40);
alter table public.itinerary_items drop constraint if exists itinerary_items_details_length;
alter table public.itinerary_items add constraint itinerary_items_details_length check (
  jsonb_typeof(details) = 'object'
  and char_length(details::text) <= 12000
  and coalesce(char_length(details ->> 'notes'), 0) <= 500
  and coalesce(char_length(details ->> 'from'), 0) <= 160
  and coalesce(char_length(details ->> 'to'), 0) <= 160
  and coalesce(char_length(details ->> 'location'), 0) <= 160
  and coalesce(char_length(details ->> 'airline'), 0) <= 160
  and coalesce(char_length(details ->> 'placeName'), 0) <= 160
  and coalesce(char_length(details ->> 'confirmation'), 0) <= 60
  and coalesce(char_length(details ->> 'flightNumber'), 0) <= 12
);

-- Ticket file names.
update public.item_attachments set name = left(name, 200) where char_length(name) > 200;
alter table public.item_attachments drop constraint if exists item_attachments_name_length;
alter table public.item_attachments add constraint item_attachments_name_length check (char_length(name) <= 200);

-- ---------- Lists (guides) ----------
-- Intro comes down from 4000 to 2000 and place notes from 1000 to 500.
update public.lists set intro = left(intro, 2000) where char_length(intro) > 2000;
update public.list_items set note = left(note, 500) where char_length(note) > 500;
alter table public.lists drop constraint if exists lists_intro_check;
alter table public.lists add constraint lists_intro_check check (char_length(intro) <= 2000);
alter table public.list_items drop constraint if exists list_items_note_check;
alter table public.list_items add constraint list_items_note_check check (char_length(note) <= 500);

-- ---------- Friends and admin ----------
-- Not valid: old invites are left alone (an email can't be cut), new ones are checked.
alter table public.friend_invites drop constraint if exists friend_invites_email_length;
alter table public.friend_invites add constraint friend_invites_email_length check (char_length(email) <= 254) not valid;

update public.user_suspensions set reason = left(reason, 500) where char_length(reason) > 500;
alter table public.user_suspensions drop constraint if exists user_suspensions_reason_length;
alter table public.user_suspensions add constraint user_suspensions_reason_length check (char_length(reason) <= 500);
