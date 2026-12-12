-- Thumbs up / thumbs down on places and lounges (2026-12-12), replacing star ratings, Google reviews and
-- separate tips: one vote per person per place or lounge, with an optional comment. A place's rating is
-- the share of thumbs up. Old star ratings become votes (4-5 up, 1-2 down, 3 none); old tips stay as
-- comments. Safe to run more than once.

alter table public.place_reviews add column if not exists vote smallint;
alter table public.lounge_reviews add column if not exists vote smallint;

-- A vote row has no star rating. (place-tips.sql did this too, but it may not have been run.)
alter table public.place_reviews alter column rating drop not null;
alter table public.lounge_reviews alter column rating drop not null;

do $$ begin
  alter table public.place_reviews add constraint place_reviews_vote_check check (vote in (-1, 1));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.lounge_reviews add constraint lounge_reviews_vote_check check (vote in (-1, 1));
exception when duplicate_object then null; end $$;

update public.place_reviews set vote = case when rating >= 4 then 1 when rating <= 2 then -1 end where vote is null and rating is not null;
update public.lounge_reviews set vote = case when rating >= 4 then 1 when rating <= 2 then -1 end where vote is null and rating is not null;

-- A row must carry something: a vote, an old rating, or a comment.
alter table public.place_reviews drop constraint if exists place_reviews_rating_or_note;
alter table public.place_reviews add constraint place_reviews_rating_or_note
  check (vote is not null or rating is not null or (note is not null and char_length(trim(note)) > 0));
alter table public.lounge_reviews drop constraint if exists lounge_reviews_rating_or_note;
alter table public.lounge_reviews add constraint lounge_reviews_rating_or_note
  check (vote is not null or rating is not null or (note is not null and char_length(trim(note)) > 0));

-- Comments can be a little longer than the old one-line tips.
alter table public.place_reviews drop constraint if exists place_reviews_note_check;
alter table public.place_reviews add constraint place_reviews_note_check check (char_length(note) <= 1000);
alter table public.lounge_reviews drop constraint if exists lounge_reviews_note_check;
alter table public.lounge_reviews add constraint lounge_reviews_note_check check (char_length(note) <= 1000);

-- Make the API see the new column straight away.
notify pgrst, 'reload schema';
