-- Archived trips are locked away (Mark, 2026-12-18).
--
-- Before (trip-archive.sql): archiving only tucked a trip off My travel's shelves and Home. It still opened by link,
-- could still be edited, and still counted toward the trip cap, profile numbers and badges.
-- Now an archived trip is kept, but shut for everyone:
--   * Nobody can open, read or change its plans, chat, files, to-dos, votes or anything else on it, the owner included.
--   * People on the trip and the public don't see the trip at all. The owner still sees its name and dates
--     (My travel → Archived) so they can Unarchive or Delete it.
--   * It leaves Discover, the sitemap, city "travellers have been" numbers, badges and email import.
--   * It doesn't count toward the trip cap.
--   * Only the owner can archive or unarchive it, and unarchiving needs room under their cap (otherwise someone could
--     archive, make a new trip, then unarchive and go over).
--
-- Needs trip-archive.sql (trips.archived_at). Safe to run more than once. Run it AFTER the matching app deploy
-- (the new app shows archived trips as locked; the old app would just see an archived trip it can't load).

alter table public.trips add column if not exists archived_at timestamptz;
create index if not exists trips_owner_live_idx on public.trips (owner_id) where archived_at is null;

-- ---------- 1. Trip caps: one place, archived trips left out ----------

-- Keep in step with tripLimit in src/lib/plans.ts.
create or replace function public.trip_cap_for(p_user uuid) returns integer
language sql stable security definer set search_path = public as $$
  select case (select plan::text from profiles where id = p_user)
    when 'free' then 3
    when 'traveller' then 25
    when 'explorer' then 50
    when 'jetsetter' then 150
    when 'planner' then 1000
    else 3
  end
$$;
revoke all on function public.trip_cap_for(uuid) from public, anon, authenticated;

create or replace function public.enforce_trip_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  owned integer;
  cap integer;
begin
  if auth.uid() is null or exists (select 1 from admins a where a.user_id = new.owner_id) then
    return new;
  end if;
  cap := public.trip_cap_for(new.owner_id);
  -- Every trip they own counts, past ones too. Archived trips don't (they can only come back with room to spare).
  select count(*) into owned from trips where owner_id = new.owner_id and archived_at is null;
  if owned >= cap then
    raise exception 'PLAN_LIMIT: % plan allows % trips', (select plan::text from profiles where id = new.owner_id), cap;
  end if;
  return new;
end;
$$;

-- ---------- 2. Archive / unarchive rules ----------

create or replace function public.guard_archived_trip() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  watched text[] := array['title', 'destination', 'cover_emoji', 'cover_url', 'visibility', 'is_template', 'stage',
                          'planned_start', 'planned_end', 'rough_month', 'client_id', 'owner_id'];
  before jsonb;
  after jsonb;
  owned integer;
  cap integer;
begin
  -- The server (jobs, imports) and admins aren't held back.
  if auth.uid() is null or exists (select 1 from admins a where a.user_id = auth.uid()) then
    return new;
  end if;
  if new.archived_at is distinct from old.archived_at and old.owner_id <> auth.uid() then
    raise exception 'Only the trip owner can archive or unarchive this trip';
  end if;
  if old.archived_at is null then
    return new;
  end if;
  if new.archived_at is not null then
    -- Still archived: nothing on it can change (counters and dates kept by the database are fine).
    select coalesce(jsonb_object_agg(key, value), '{}') into before from jsonb_each(to_jsonb(old)) where key = any(watched);
    select coalesce(jsonb_object_agg(key, value), '{}') into after from jsonb_each(to_jsonb(new)) where key = any(watched);
    if before is distinct from after then
      raise exception 'This trip is archived. Unarchive it to make changes.';
    end if;
    return new;
  end if;
  -- Unarchiving: only with room under the cap.
  cap := public.trip_cap_for(new.owner_id);
  select count(*) into owned from trips where owner_id = new.owner_id and archived_at is null and id <> new.id;
  if owned >= cap then
    raise exception 'PLAN_LIMIT: % plan allows % trips', (select plan::text from profiles where id = new.owner_id), cap;
  end if;
  return new;
end;
$$;
drop trigger if exists trips_guard_archived on public.trips;
create trigger trips_guard_archived before update on public.trips
  for each row execute function public.guard_archived_trip();

-- ---------- 3. Locked for everyone: the shared permission helpers say no ----------

create or replace function public.is_trip_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and owner_id = auth.uid() and archived_at is null)
      or exists (select 1 from trip_members m join trips tr on tr.id = m.trip_id
                  where m.trip_id = t and m.user_id = auth.uid() and tr.archived_at is null);
$$;

create or replace function public.can_edit_trip(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and owner_id = auth.uid() and archived_at is null)
      or exists (select 1 from trip_members m join trips tr on tr.id = m.trip_id
                  where m.trip_id = t and m.user_id = auth.uid() and m.role = 'planner' and tr.archived_at is null);
$$;

create or replace function public.can_suggest_trip(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and owner_id = auth.uid() and archived_at is null)
      or exists (select 1 from trip_members m join trips tr on tr.id = m.trip_id
                  where m.trip_id = t and m.user_id = auth.uid() and m.role in ('planner', 'contributor') and tr.archived_at is null);
$$;

create or replace function public.can_view_trip(t uuid) returns boolean
language sql stable security definer set search_path = 'public' as $$
  select exists (
    select 1 from trips
    where id = t
      and archived_at is null
      and (visibility = 'public' or (visibility = 'unlisted' and t = any(public.link_trip_ids())))
      and hidden_at is null and not public.is_suspended(owner_id)
  ) or public.is_trip_member(t);
$$;

-- The trip row: the owner still sees it (to unarchive or delete); nobody else does.
drop policy if exists "view public, linked or own trips" on public.trips;
create policy "view public, linked or own trips" on public.trips for select using (
  owner_id = (select auth.uid())
  or (
    archived_at is null
    and (
      id in (select public.my_trip_ids())
      or (
        (visibility = 'public' or (visibility = 'unlisted' and id in (select unnest(public.link_trip_ids()))))
        and hidden_at is null
        and not (owner_id in (select public.suspended_user_ids()))
      )
    )
  )
);

-- The owner can always reach the row (to unarchive); guard_archived_trip stops anything else while it's archived.
drop policy if exists "planners update trips" on public.trips;
create policy "planners update trips" on public.trips for update
  using (owner_id = auth.uid() or public.can_edit_trip(id))
  with check (owner_id = auth.uid() or public.can_edit_trip(id));

-- Deleting an archived trip still clears its files (the app lists them, then removes them).
drop policy if exists "owners list files of archived trips" on public.item_attachments;
create policy "owners list files of archived trips" on public.item_attachments for select to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid() and t.archived_at is not null));
drop policy if exists "owners delete files of archived trips" on storage.objects;
create policy "owners delete files of archived trips" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-attachments' and exists (
    select 1 from public.trips t where t.id = public.attachment_trip_id(name) and t.owner_id = auth.uid() and t.archived_at is not null));

-- ---------- 4. Out of Discover ----------

create or replace function public.explore_visible_trips() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.id from public.trips t
  where t.visibility = 'public' and t.hidden_at is null and t.archived_at is null
    and t.owner_id not in (select s.user_id from public.user_suspensions s)
$$;
revoke all on function public.explore_visible_trips() from public, anon, authenticated;

create or replace function public.explore_trips_fill() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  select tr.visibility, tr.hidden_at, tr.owner_id, tr.created_at, tr.like_count, tr.copy_count, tr.featured_at,
         tr.start_date, tr.end_date, tr.archived_at
    into t from public.trips tr where tr.id = new.trip_id;
  if found then
    new.visible := public.trip_is_discoverable(t.visibility, t.hidden_at, t.owner_id) and t.archived_at is null;
    new.featured := t.featured_at is not null;
    new.score := t.like_count + 3 * t.copy_count;
    new.like_count := t.like_count;
    new.copy_count := t.copy_count;
    new.owner_id := t.owner_id;
    new.created_at := t.created_at;
    new.start_date := t.start_date;
    new.end_date := coalesce(t.end_date, t.start_date);
  end if;
  return new;
end;
$$;

create or replace function public.explore_trip_cities_fill() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t record;
begin
  select tr.visibility, tr.hidden_at, tr.owner_id, tr.like_count, tr.copy_count, tr.archived_at
    into t from public.trips tr where tr.id = new.trip_id;
  if found then
    new.visible := public.trip_is_discoverable(t.visibility, t.hidden_at, t.owner_id) and t.archived_at is null;
    new.score := t.like_count + 3 * t.copy_count;
  end if;
  return new;
end;
$$;

-- When a trip's visibility, archive state, saves, copies, featured flag or dates change, its index rows follow.
create or replace function public.explore_trip_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.visibility, new.hidden_at, new.archived_at, new.featured_at, new.like_count, new.copy_count, new.owner_id, new.start_date, new.end_date)
     is distinct from (old.visibility, old.hidden_at, old.archived_at, old.featured_at, old.like_count, old.copy_count, old.owner_id, old.start_date, old.end_date) then
    update public.explore_trips set built_at = built_at where trip_id = new.id;
    if (new.visibility, new.hidden_at, new.archived_at, new.featured_at, new.like_count, new.copy_count, new.owner_id)
       is distinct from (old.visibility, old.hidden_at, old.archived_at, old.featured_at, old.like_count, old.copy_count, old.owner_id) then
      update public.explore_trip_cities set counted = counted where trip_id = new.id;
    end if;
  end if;
  return null;
end;
$$;

-- An unarchived public trip that was never indexed goes in the queue.
create or replace function public.explore_queue_trip() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.visibility = 'public' and new.hidden_at is null and new.archived_at is null
     and not exists (select 1 from public.explore_trips e where e.trip_id = new.id) then
    insert into public.explore_index_queue (trip_id) values (new.id) on conflict do nothing;
  end if;
  return null;
end;
$$;
drop trigger if exists trips_explore_queue on public.trips;
create trigger trips_explore_queue after insert or update of visibility, hidden_at, archived_at on public.trips
  for each row execute function public.explore_queue_trip();

-- Trips already archived drop out now.
update public.explore_trips set built_at = built_at
 where trip_id in (select id from public.trips where archived_at is not null);
update public.explore_trip_cities set counted = counted
 where trip_id in (select id from public.trips where archived_at is not null);

-- ---------- 5. Out of email import ----------

create or replace function public.email_import_can_edit(p_trip uuid, p_user uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = p_trip and owner_id = p_user and archived_at is null)
      or exists (select 1 from trip_members m join trips t on t.id = m.trip_id
                  where m.trip_id = p_trip and m.user_id = p_user and m.role = 'planner' and t.archived_at is null)
$$;

create or replace function public.email_import_pick_trip(p_user uuid, p_start date, p_end date)
returns uuid
language sql stable security definer set search_path = public as $$
  with mine as (
    select t.id, t.start_date, t.end_date, t.created_at
      from trips t
     where t.archived_at is null
       and (t.owner_id = p_user
        or exists (select 1 from trip_members m where m.trip_id = t.id and m.user_id = p_user and m.role = 'planner'))
  )
  select id from (
    select id, 0 as rank,
           -- Overlap in days (bigger is better), then the trip that starts closest.
           -(least(end_date, coalesce(p_end, p_start)) - greatest(start_date, p_start)) as score
      from mine
     where p_start is not null and start_date is not null
       and start_date - 3 <= coalesce(p_end, p_start) and coalesce(end_date, start_date) + 3 >= p_start
    union all
    select id, 1, -extract(epoch from created_at)::int
      from mine
     where start_date is null and created_at > now() - interval '30 days'
  ) x
  order by rank, score
  limit 1
$$;

-- ---------- 6. Out of numbers and badges ----------

-- City guides' "travellers have been" numbers skip archived trips.
create or replace function public.city_community_stats(p_city text)
returns table (visited integer, planning integer, locals integer, visit_rank integer)
language sql stable security definer set search_path = '' as $$
  with live as (
    select t.id, t.owner_id, t.start_date, coalesce(t.end_date, t.start_date) as end_date
    from public.trips t
    where t.hidden_at is null
      and t.archived_at is null
      and t.start_date is not null
      and not exists (select 1 from public.user_suspensions s where s.user_id = t.owner_id)
  ),
  people as (
    select l.id as trip_id, l.owner_id as user_id, l.start_date, l.end_date from live l
    union
    select l.id, m.user_id, l.start_date, l.end_date
    from live l join public.trip_members m on m.trip_id = l.id and m.rsvp = 'going'
  ),
  per_city as (
    select c.city_key,
      count(distinct p.user_id) filter (where p.end_date < current_date)::int as visited,
      count(distinct p.user_id) filter (where p.start_date > current_date)::int as planning
    from public.explore_trip_cities c
    join people p on p.trip_id = c.trip_id
    where c.counted
    group by c.city_key
  ),
  ranked as (
    select city_key, visited, planning, rank() over (order by visited desc)::int as visit_rank from per_city
  ),
  here as (
    select * from ranked where city_key = lower(btrim(p_city))
  ),
  home as (
    select count(*)::int as n
    from public.profiles pr
    where lower(btrim(split_part(pr.home_city, ',', 1))) = lower(btrim(p_city))
      and not exists (select 1 from public.user_suspensions s where s.user_id = pr.id)
  )
  select
    case when coalesce((select visited from here), 0) >= 10 then (select visited from here) end,
    case when coalesce((select planning from here), 0) >= 10 then (select planning from here) end,
    case when (select n from home) >= 10 then (select n from home) end,
    case when coalesce((select visited from here), 0) >= 10 then (select visit_rank from here) end
$$;

-- Social badges skip what happened on archived trips.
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
          where t.owner_id = p_user and t.archived_at is null and h.user_id <> p_user)
      + (select count(*) from public.trip_resources r
           join public.explore_days d on r.kind = 'day' and r.key = d.city_key || '|' || d.day_id
           join public.trips t on t.id = d.trip_id
          where t.owner_id = p_user and t.archived_at is null and r.added_by <> p_user)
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
      where t.owner_id = p_user and t.archived_at is null
        and (select count(distinct a.user_id) from public.trip_availability a
              where a.trip_id = t.id and a.user_id <> p_user) >= 2
    ),
    'stories', (
      select count(*) from public.trip_journal j where j.user_id = p_user and j.shared
    ),
    'votesCast', (
      select count(*) from public.trip_item_votes v
        join public.trips t on t.id = v.trip_id
      where v.user_id = p_user and t.owner_id <> p_user and t.archived_at is null
    ),
    'chat', (select count(*) from public.trip_comments c where c.user_id = p_user and not exists (select 1 from public.trips t where t.id = c.trip_id and t.archived_at is not null)),
    'saved', (select count(*) from public.hearts h where h.user_id = p_user),
    'files', (select count(*) from public.item_attachments a where a.created_by = p_user and not exists (select 1 from public.trips t where t.id = a.trip_id and t.archived_at is not null)),
    'imports', (select count(*) from public.email_imports e where e.user_id = p_user and e.status = 'done'),
    'todos', (select count(*) from public.trip_todos d where d.done_by = p_user and d.done_at is not null and not exists (select 1 from public.trips t where t.id = d.trip_id and t.archived_at is not null)),
    'photos', (
      select count(*) from public.place_photo_submissions ph
      where ph.submitted_by = p_user and ph.status = 'approved'
    )
  );
$$;

notify pgrst, 'reload schema';
