-- Clears the free (Wikimedia) photos stored on hotels and other stays, which were matched too loosely
-- (portraits, a captain's patch, the Moulin Rouge, the wrong hotel). Hotels now show Google's photo first,
-- and any free photo is found again with the stricter hotel matching. Photos an admin picked by hand
-- (anything not on upload.wikimedia.org) are kept. Safe to run more than once.
update public.places
set photo_url = null, photo_credit = null, photo_link = null
where category = 'stay'
  and photo_url like 'https://upload.wikimedia.org/%';
