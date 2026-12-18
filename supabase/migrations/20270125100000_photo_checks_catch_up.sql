-- Place photos catch-up (2026-12-18).
--
-- Until now a place only counted as looked up when every source answered. Once Openverse hit its daily
-- limit, every place after that stayed "new", so whole Find photos and Use Wikipedia photos runs recorded
-- nothing and the same places came back as new. The app now records any lookup that got an answer.
-- This moves the places those earlier runs went through to the re-check lists (Re-check places with no
-- photo, Re-check Wikipedia), so the "new" buttons only count places added from now on.
-- Run once, only if the earlier runs really went through every new place. Needs place-photo-checks.sql
-- and wiki-photo-checks.sql. Safe to run more than once (it only touches places never checked).

update public.places
   set photo_checked_at = now(),
       photo_checks = greatest(photo_checks, 1)
 where photo_url is null
   and photo_checked_at is null;

update public.places
   set wiki_checked_at = now(),
       wiki_checks = greatest(wiki_checks, 1)
 where photo_url is not null
   and wiki_checked_at is null;
