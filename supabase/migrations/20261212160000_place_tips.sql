-- Place and lounge tips (2026-12-12). Place and lounge pages no longer ask for star ratings (Google's rating and reviews show
-- instead); travellers leave a short tip. A tip is the note on a place_reviews row, so a new tip has
-- no rating. Old ratings stay in the table untouched. Safe to run more than once.

alter table public.place_reviews alter column rating drop not null;

-- A row must carry something: an old rating, a tip, or both.
alter table public.place_reviews drop constraint if exists place_reviews_rating_or_note;
alter table public.place_reviews add constraint place_reviews_rating_or_note
  check (rating is not null or (note is not null and char_length(trim(note)) > 0));

-- Lounges work the same way: Google's reviews show, travellers leave tips.
alter table public.lounge_reviews alter column rating drop not null;
alter table public.lounge_reviews drop constraint if exists lounge_reviews_rating_or_note;
alter table public.lounge_reviews add constraint lounge_reviews_rating_or_note
  check (rating is not null or (note is not null and char_length(trim(note)) > 0));
