-- Keeps like/copy counts in sync, and adds server functions for "Copy to my trips" and inviting co-planners.

-- Like counts
create or replace function public.sync_like_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update trips set like_count = like_count + 1 where id = new.trip_id;
  else
    update trips set like_count = greatest(like_count - 1, 0) where id = old.trip_id;
  end if;
  return null;
end;
$$;
create trigger trip_likes_count after insert or delete on public.trip_likes
  for each row execute function public.sync_like_count();

-- Copy counts
create or replace function public.sync_copy_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.copied_from_id is not null then
    update trips set copy_count = copy_count + 1 where id = new.copied_from_id;
  end if;
  return null;
end;
$$;
create trigger trips_copy_count after insert on public.trips
  for each row execute function public.sync_copy_count();

-- Counts are only changed by the triggers above, never directly by clients.
create or replace function public.protect_counts() returns trigger
language plpgsql as $$
begin
  if current_user = 'authenticated' then
    new.like_count := old.like_count;
    new.copy_count := old.copy_count;
    new.owner_id := old.owner_id;
  end if;
  return new;
end;
$$;
create trigger trips_protect_counts before update on public.trips
  for each row execute function public.protect_counts();

-- "Copy to my trips": runs as the caller, so the free-plan limit and row-level security still apply.
create or replace function public.copy_trip(source uuid) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  src trips;
  new_id uuid;
begin
  select * into src from trips where id = source;
  if not found then
    raise exception 'Trip not found';
  end if;
  insert into trips (owner_id, title, destination, start_date, end_date, cover_emoji, cover_url, visibility, copied_from_id)
  values (auth.uid(), src.title || ' (my copy)', src.destination, src.start_date, src.end_date, src.cover_emoji, src.cover_url, 'private', src.id)
  returning id into new_id;
  insert into itinerary_items (trip_id, day, kind, title, details, sort_time, created_by)
  select new_id, day, kind, title, details, sort_time, auth.uid() from itinerary_items where trip_id = source;
  return new_id;
end;
$$;

-- Invite a co-planner by the email they signed up with. Only the trip owner can invite.
create or replace function public.invite_member(trip uuid, email text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  invitee uuid;
begin
  if not exists (select 1 from trips where id = trip and owner_id = auth.uid()) then
    raise exception 'Only the trip owner can invite people';
  end if;
  select id into invitee from auth.users where lower(auth.users.email) = lower(trim(invite_member.email));
  if invitee is null then
    raise exception 'No Getmethere account uses that email yet. Ask them to sign up first.';
  end if;
  if invitee = auth.uid() then
    raise exception 'You already own this trip';
  end if;
  insert into trip_members (trip_id, user_id) values (trip, invitee) on conflict do nothing;
  return invitee;
end;
$$;

revoke execute on function public.invite_member(uuid, text) from anon;
revoke execute on function public.copy_trip(uuid) from anon;
