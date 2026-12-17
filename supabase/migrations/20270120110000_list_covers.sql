-- List covers: the author can pick the photo at the top of their list (one of its places' photos, or their
-- own upload). Without one, a list leads with its first place's photo, as before.
--
-- Run in the Supabase SQL Editor. Safe to run more than once.

alter table public.lists add column if not exists cover_url text;

alter table public.lists drop constraint if exists lists_cover_url_check;
alter table public.lists add constraint lists_cover_url_check
  check (cover_url is null or (char_length(cover_url) <= 1000 and cover_url like 'https://%'));

-- Make the API see the new column straight away.
notify pgrst, 'reload schema';
