-- Wikipedia checks from Find photos runs (2026-12-18).
--
-- Find photos tries each place's own Wikipedia article before Commons and Flickr. So when it saved a photo,
-- that place has already had the check "Use Wikipedia photos" does, but it was only recorded as a photo check
-- and came back under "Use Wikipedia photos for N new places". The app now records both; this copies the
-- photo check over for places Find photos filled since checks were recorded (place-photo-checks.sql).
-- Re-check Wikipedia still tries them again later, oldest first. Needs wiki-photo-checks.sql. Safe to run more than once.

update public.places
   set wiki_checked_at = photo_checked_at,
       wiki_checks = greatest(wiki_checks, 1)
 where photo_url is not null
   and wiki_checked_at is null
   and photo_checked_at >= '2026-12-16 23:00+00';
