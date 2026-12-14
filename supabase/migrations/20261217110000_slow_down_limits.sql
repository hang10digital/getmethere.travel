-- "Slow down" limits against bots and spam (Mark, 2026-12-14).
--
-- Real people almost never hit these; scripts do. Free accounts get the tighter limits; paid accounts are
-- real people, so theirs are laxer (about 3x a day, large totals). Admins and server jobs are exempt.
--
--                                Free                    Paid
--   Saves (hearts + saved trips)  300 a day, 5,000 total  1,000 a day, 25,000 total
--   Plans and ideas per trip      300 (by trip owner)     1,000
--   Votes and comments            200 a day               600 a day
--   Invites (friends and trips)   50 a day                150 a day
--
-- Each limit is checked by a BEFORE INSERT trigger and refused with a plain-English message that the app shows
-- as it is. Changing an existing vote or review is an update and never counts. Keep in step with
-- SLOW_DOWN in src/lib/limits.ts. Safe to run more than once.

-- Free (true), paid (false), or exempt (null: admins and server runs).
create or replace function public.slow_down_tier(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null or u is null then null
    when exists (select 1 from admins a where a.user_id = u) then null
    else coalesce((select p.plan::text = 'free' from profiles p where p.id = u), true)
  end
$$;
revoke all on function public.slow_down_tier(uuid) from public;

-- Things done by u since the start of today (UTC) across a few tables.
create or replace function public.slow_down_today(u uuid, what text) returns integer
language sql stable security definer set search_path = public as $$
  select case what
    when 'saves' then
      (select count(*) from hearts where user_id = u and created_at >= date_trunc('day', now()))
      + (select count(*) from trip_likes where user_id = u and created_at >= date_trunc('day', now()))
    when 'votes' then
      (select count(*) from trip_comments where user_id = u and created_at >= date_trunc('day', now()))
      + (select count(*) from trip_item_votes where user_id = u and created_at >= date_trunc('day', now()))
      + (select count(*) from place_reviews where user_id = u and created_at >= date_trunc('day', now()))
      + (select count(*) from lounge_reviews where user_id = u and created_at >= date_trunc('day', now()))
      + (select count(*) from content_votes where user_id = u and created_at >= date_trunc('day', now()))
    when 'invites' then
      (select count(*) from friend_invites where inviter_id = u and created_at >= date_trunc('day', now()))
      + (select count(*) from trip_members where invited_by = u and added_at >= date_trunc('day', now()))
    else 0
  end::integer
$$;
revoke all on function public.slow_down_today(uuid, text) from public;

-- One trigger function for every table; TG_ARGV[0] says which limit it is.
create or replace function public.enforce_slow_down() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  what text := tg_argv[0];
  who uuid;
  free boolean;
  n integer;
begin
  if what = 'plans' then
    select t.owner_id into who from trips t where t.id = new.trip_id;
  elsif what = 'invites' then
    -- Each table names its own field (a CASE naming both fails on friend_invites: fix-invite-link.sql).
    if tg_table_name = 'friend_invites' then
      who := (to_jsonb(new) ->> 'inviter_id')::uuid;
    else
      who := (to_jsonb(new) ->> 'invited_by')::uuid;
    end if;
  else
    who := new.user_id;
  end if;
  free := slow_down_tier(who);
  if free is null then
    return new;
  end if;

  if what = 'saves' then
    n := slow_down_today(who, 'saves');
    if n >= (case when free then 300 else 1000 end) then
      raise exception 'Slow down: you''ve saved a lot today. Try again tomorrow.' using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
    if (select count(*) from hearts where user_id = who) + (select count(*) from trip_likes where user_id = who) >= (case when free then 5000 else 25000 end) then
      raise exception '%', (case when free
        then 'You''ve saved 5,000 things, the most on the Free plan. Remove a few, or upgrade to save more.'
        else 'You''ve saved 25,000 things, the most an account can hold. Remove a few to save more.' end)
        using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  elsif what = 'plans' then
    select count(*) into n from itinerary_items where trip_id = new.trip_id;
    if n >= (case when free then 300 else 1000 end) then
      raise exception 'This trip has % plans and ideas, the most a trip can hold%.', n,
        (case when free then ' on the Free plan' else '' end) using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  elsif what = 'votes' then
    n := slow_down_today(who, 'votes');
    if n >= (case when free then 200 else 600 end) then
      raise exception 'Slow down: you''ve voted and commented a lot today. Try again tomorrow.' using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  elsif what = 'invites' then
    n := slow_down_today(who, 'invites');
    if n >= (case when free then 50 else 150 end) then
      raise exception 'Slow down: you''ve sent a lot of invites today. Try again tomorrow.' using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  end if;
  return new;
end;
$$;

-- Saves
drop trigger if exists slow_down on public.hearts;
create trigger slow_down before insert on public.hearts for each row execute function public.enforce_slow_down('saves');
drop trigger if exists slow_down on public.trip_likes;
create trigger slow_down before insert on public.trip_likes for each row execute function public.enforce_slow_down('saves');

-- Plans and ideas per trip
drop trigger if exists slow_down on public.itinerary_items;
create trigger slow_down before insert on public.itinerary_items for each row execute function public.enforce_slow_down('plans');

-- Votes and comments
drop trigger if exists slow_down on public.trip_comments;
create trigger slow_down before insert on public.trip_comments for each row execute function public.enforce_slow_down('votes');
drop trigger if exists slow_down on public.trip_item_votes;
create trigger slow_down before insert on public.trip_item_votes for each row execute function public.enforce_slow_down('votes');
drop trigger if exists slow_down on public.place_reviews;
create trigger slow_down before insert on public.place_reviews for each row execute function public.enforce_slow_down('votes');
drop trigger if exists slow_down on public.lounge_reviews;
create trigger slow_down before insert on public.lounge_reviews for each row execute function public.enforce_slow_down('votes');
drop trigger if exists slow_down on public.content_votes;
create trigger slow_down before insert on public.content_votes for each row execute function public.enforce_slow_down('votes');

-- Invites
drop trigger if exists slow_down on public.friend_invites;
create trigger slow_down before insert on public.friend_invites for each row execute function public.enforce_slow_down('invites');
drop trigger if exists slow_down on public.trip_members;
create trigger slow_down before insert on public.trip_members for each row execute function public.enforce_slow_down('invites');

-- So the daily counts stay quick.
create index if not exists hearts_user_created on public.hearts (user_id, created_at);
create index if not exists trip_likes_user_created on public.trip_likes (user_id, created_at);
create index if not exists trip_comments_user_created on public.trip_comments (user_id, created_at);
create index if not exists trip_item_votes_user_created on public.trip_item_votes (user_id, created_at);
create index if not exists place_reviews_user_created on public.place_reviews (user_id, created_at);
create index if not exists lounge_reviews_user_created on public.lounge_reviews (user_id, created_at);
create index if not exists content_votes_user_created on public.content_votes (user_id, created_at);
create index if not exists friend_invites_inviter_created on public.friend_invites (inviter_id, created_at);
create index if not exists trip_members_invited_by_added on public.trip_members (invited_by, added_at) where invited_by is not null;

notify pgrst, 'reload schema';
