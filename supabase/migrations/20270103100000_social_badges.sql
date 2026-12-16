-- Social badges (src/lib/badges.ts, "Friends and sharing"): the numbers a profile can't work out from the
-- trips it already loads, because the rows belong to other people or are private to their owner.
--
--   crew        travel friends (accepted)                                   -> Travel crew
--   saves       other people saving or adding your public lists and sample days to a trip -> Inspiration
--   homeVotes   your 👍/👎 votes on places and neighbourhoods in your home city -> Local expert
--   grids       trips you made where 2+ others filled in the "when can you go" dates -> Group decider
--   stories     journal notes you wrote and showed on a trip              -> Storyteller
--   votesCast   👍/👎 on plans in other people's trips                      -> Your say
--   chat        messages in trip chats                                     -> Group chat
--   saved       places, cities, lists and days you saved                  -> Wish list
--   files       tickets and files added to plans                           -> Paper trail
--   imports     booking emails read into a trip                            -> Forwarded
--   todos       trip to-dos you ticked off                                 -> To-dos done
--   photos      place photos you sent that were accepted                   -> Photo contributor
--
-- Counts only: no names, ids or text leave the database, so anyone may ask for anyone's numbers (the badge
-- levels are on public profiles anyway). Safe to run more than once.

create or replace function public.social_badge_counts(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with home as (
    select nullif(lower(trim(split_part(coalesce(p.home_city, ''), ',', 1))), '') as city
    from public.profiles p
    where p.id = p_user
  )
  select jsonb_build_object(
    'crew', (
      select count(*) from public.friendships f
      where f.status = 'accepted' and (f.requester_id = p_user or f.addressee_id = p_user)
    ),
    'saves', (
      (select count(*) from public.hearts h
         join public.lists l on h.kind = 'list' and h.key = l.id::text
        where l.owner_id = p_user and l.visibility = 'public' and h.user_id <> p_user)
      + (select count(*) from public.trip_resources r
           join public.lists l on r.kind = 'list' and r.key = l.id::text
          where l.owner_id = p_user and l.visibility = 'public' and r.added_by <> p_user)
      + (select count(*) from public.hearts h
           join public.explore_days d on h.kind = 'day' and h.key = d.city_key || '|' || d.day_id
           join public.trips t on t.id = d.trip_id
          where t.owner_id = p_user and h.user_id <> p_user)
      + (select count(*) from public.trip_resources r
           join public.explore_days d on r.kind = 'day' and r.key = d.city_key || '|' || d.day_id
           join public.trips t on t.id = d.trip_id
          where t.owner_id = p_user and r.added_by <> p_user)
    ),
    'homeVotes', (
      select
        (select count(*) from public.place_reviews v
          where v.user_id = p_user and v.vote is not null and v.city_key = home.city)
        + (select count(*) from public.content_votes c
            where c.user_id = p_user and c.vote is not null and c.kind = 'area'
              and split_part(c.key, '|', 1) = home.city)
      from home
    ),
    'grids', (
      select count(*) from public.trips t
      where t.owner_id = p_user
        and (select count(distinct a.user_id) from public.trip_availability a
              where a.trip_id = t.id and a.user_id <> p_user) >= 2
    ),
    'stories', (
      select count(*) from public.trip_journal j where j.user_id = p_user and j.shared
    ),
    'votesCast', (
      select count(*) from public.trip_item_votes v
        join public.trips t on t.id = v.trip_id
      where v.user_id = p_user and t.owner_id <> p_user
    ),
    'chat', (select count(*) from public.trip_comments c where c.user_id = p_user),
    'saved', (select count(*) from public.hearts h where h.user_id = p_user),
    'files', (select count(*) from public.item_attachments a where a.created_by = p_user),
    'imports', (select count(*) from public.email_imports e where e.user_id = p_user and e.status = 'done'),
    'todos', (select count(*) from public.trip_todos d where d.done_by = p_user and d.done_at is not null),
    'photos', (
      select count(*) from public.place_photo_submissions ph
      where ph.submitted_by = p_user and ph.status = 'approved'
    )
  );
$$;

revoke all on function public.social_badge_counts(uuid) from public;
grant execute on function public.social_badge_counts(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
