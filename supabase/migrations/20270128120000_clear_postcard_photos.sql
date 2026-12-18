-- Clear auto-found photos that are old postcards or ads, not the place (2026-12-18).
-- The photo finder now skips postcards, ads, brochures and posters. These places got one before that rule;
-- clearing them sends them back for a fresh look (the server stores the new answer). Only auto-found photos
-- (credits the site writes itself) are touched, never an admin's pick. Safe to run more than once.

update public.places
   set photo_url = null, photo_credit = null, photo_link = null, photo_checked_at = null, wiki_checked_at = null
 where photo_url is not null
   and (photo_credit like 'Wikipedia: %' or photo_credit like 'Wikimedia Commons%' or photo_credit like '% on Flickr (%' or photo_credit like '% on Wikimedia Commons (%')
   and (photo_url ~* '(postcard|advert|brochure|poster)' or photo_url ~* '[_ -]ads?[_ .-]');
