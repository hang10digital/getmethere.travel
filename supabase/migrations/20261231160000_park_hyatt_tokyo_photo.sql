-- Park Hyatt Tokyo's stored photo was a Flickr shot of two people ("KENNY G at Park Hyatt, Tokyo"),
-- picked by the free-photo lookup before it learned to turn down "someone at <hotel>" titles.
-- Clearing it lets the next visitor's card look the hotel up again with the new guard
-- (its own Wikipedia photo, else a stock hotel photo). Only clears that one photo; safe to run twice.
update public.places
set photo_url = null, photo_credit = null, photo_link = null
where city_key = 'tokyo'
  and slug = 'park-hyatt-tokyo'
  and photo_url = 'https://live.staticflickr.com/65535/53611898663_c170d736cc_b.jpg';
