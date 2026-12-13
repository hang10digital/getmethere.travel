-- Edit profile extras (2026-12-13): first and last name, a profile cover photo and an Instagram username.
-- Run once in the Supabase SQL Editor before merging the "Edit profile" PR. Safe to run again.
-- Needs public-profiles.sql first (usernames).
--
-- profiles.first_name / last_name  the name parts; profiles.name stays the full name everything else shows
-- profiles.cover_url               the profile banner; empty = made from the person's trip covers
-- profiles.instagram               Instagram username without the @
--
-- Existing names are split at the first space ("Mary Ann Lee" → Mary / Ann Lee); people can fix theirs
-- in Edit profile. Nothing in profiles.name changes.

alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists last_name text;
alter table public.profiles add column if not exists cover_url text;
alter table public.profiles add column if not exists instagram text;

alter table public.profiles drop constraint if exists profiles_first_name_length;
alter table public.profiles add constraint profiles_first_name_length check (char_length(first_name) <= 30);
alter table public.profiles drop constraint if exists profiles_last_name_length;
alter table public.profiles add constraint profiles_last_name_length check (char_length(last_name) <= 29);
alter table public.profiles drop constraint if exists profiles_cover_url_length;
alter table public.profiles add constraint profiles_cover_url_length check (char_length(cover_url) <= 1000);
alter table public.profiles drop constraint if exists profiles_instagram_format;
alter table public.profiles add constraint profiles_instagram_format check (instagram ~ '^[a-z0-9._]{1,30}$');

-- Split existing names once (only rows not split yet).
update public.profiles
set first_name = left(split_part(btrim(name), ' ', 1), 30),
    last_name = nullif(left(btrim(substr(btrim(name), char_length(split_part(btrim(name), ' ', 1)) + 1)), 29), '')
where first_name is null and coalesce(btrim(name), '') <> '';

-- Undo: alter table public.profiles drop column first_name, drop column last_name, drop column cover_url, drop column instagram;
