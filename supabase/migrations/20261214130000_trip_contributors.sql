-- Trip roles get a middle level. A trip now has three:
--   viewer      sees the whole trip and can chat (as before)
--   contributor NEW: also adds ideas, edits or removes the ideas they added, and votes on plans,
--               but can't change the itinerary, prices, files or people
--   planner     changes everything (as before)
-- The owner is a planner who also changes roles. Tickets, files and prices stay planners-only.
-- Also: the trip's invite link can let people join as any of the three (it was always planner), and
-- everyone who can suggest gets 👍/👎 votes on each plan (trip_item_votes).
-- Safe to run more than once.

-- 1. The new role is allowed everywhere a role is stored ---------------------------------------

alter table public.trip_members drop constraint if exists trip_members_role_check;
alter table public.trip_members add constraint trip_members_role_check check (role in ('planner', 'contributor', 'viewer'));

alter table public.friend_invites drop constraint if exists friend_invites_role_check;
alter table public.friend_invites add constraint friend_invites_role_check check (role in ('planner', 'contributor', 'viewer'));

-- What someone joining through the trip's invite link becomes. Existing links stay planner.
alter table public.trip_invites add column if not exists role text not null default 'planner';
alter table public.trip_invites drop constraint if exists trip_invites_role_check;
alter table public.trip_invites add constraint trip_invites_role_check check (role in ('planner', 'contributor', 'viewer'));

-- 2. Who can suggest: the owner, planners and contributors -------------------------------------

create or replace function public.can_suggest_trip(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and owner_id = auth.uid())
      or exists (select 1 from trip_members where trip_id = t and user_id = auth.uid() and role in ('planner', 'contributor'));
$$;
revoke all on function public.can_suggest_trip(uuid) from public;
grant execute on function public.can_suggest_trip(uuid) to anon, authenticated;

-- 3. Adding people, changing roles and the invite link know the new role -----------------------

create or replace function public.add_trip_people(trip uuid, people uuid[], role text default 'planner') returns integer
language plpgsql security definer set search_path = public as $$
declare
  added int;
begin
  if not public.can_edit_trip(trip) then raise exception 'Only people planning this trip can add people'; end if;
  if role not in ('planner', 'contributor', 'viewer') then raise exception 'Unknown role'; end if;
  insert into trip_members (trip_id, user_id, role, rsvp, invited_by)
    select trip, p, role, 'invited', auth.uid()
    from unnest(people) as p
    where p <> (select owner_id from trips where id = trip)
  on conflict do nothing;
  get diagnostics added = row_count;
  return added;
end;
$$;
revoke all on function public.add_trip_people(uuid, uuid[], text) from public;
grant execute on function public.add_trip_people(uuid, uuid[], text) to authenticated;

create or replace function public.set_member_role(trip uuid, member uuid, role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from trips where id = trip and owner_id = auth.uid()) then
    raise exception 'Only the trip owner can change what people can do';
  end if;
  if role not in ('planner', 'contributor', 'viewer') then raise exception 'Unknown role'; end if;
  update trip_members set role = set_member_role.role where trip_id = trip and user_id = member;
end;
$$;
revoke all on function public.set_member_role(uuid, uuid, text) from public;
grant execute on function public.set_member_role(uuid, uuid, text) to authenticated;

create or replace function public.invite_by_email(email text, trip uuid default null, role text default 'planner') returns jsonb
language plpgsql security definer set search_path = public as $_$
declare
  addr text := lower(trim(email));
  someone uuid;
  c text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if addr !~ '^\S+@\S+\.\S+$' then raise exception 'Enter a valid email address'; end if;
  if role not in ('planner', 'contributor', 'viewer') then raise exception 'Unknown role'; end if;
  if trip is not null and not public.can_edit_trip(trip) then raise exception 'Only people planning this trip can add people'; end if;
  select id into someone from auth.users where lower(auth.users.email) = addr;
  if someone = auth.uid() then raise exception 'That''s your own email'; end if;
  if someone is not null then
    perform public.request_friend(someone);
    if trip is not null then perform public.add_trip_people(trip, array[someone], role); end if;
    return jsonb_build_object('status', 'existing', 'user_id', someone);
  end if;
  select code into c from friend_invites
    where inviter_id = auth.uid() and lower(friend_invites.email) = addr
      and trip_id is not distinct from trip and accepted_at is null;
  if c is null then
    c := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
    insert into friend_invites (code, inviter_id, email, trip_id, role) values (c, auth.uid(), addr, trip, role);
  else
    update friend_invites set role = invite_by_email.role where code = c;
  end if;
  return jsonb_build_object('status', 'invited', 'code', c);
end;
$_$;
revoke all on function public.invite_by_email(text, uuid, text) from public;
grant execute on function public.invite_by_email(text, uuid, text) to authenticated;

-- Joining through the link gives the link's role (planner for links made before this file).
create or replace function public.join_trip(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  t trips%rowtype;
  r text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select tr.* into t from trip_invites i join trips tr on tr.id = i.trip_id where i.code = join_trip.code;
  select i.role into r from trip_invites i where i.code = join_trip.code;
  if t.id is null then raise exception 'This invite link is no longer valid. Ask for a new one.'; end if;
  if t.owner_id <> auth.uid() then
    insert into trip_members (trip_id, user_id, role, rsvp) values (t.id, auth.uid(), coalesce(r, 'planner'), 'going')
      on conflict (trip_id, user_id) do update set rsvp = 'going';
  end if;
  return t.id;
end;
$$;
revoke all on function public.join_trip(text) from public;
grant execute on function public.join_trip(text) to authenticated;

-- What the invite link makes people: planners can read it, the owner changes it.
create or replace function public.invite_role(trip uuid) returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.can_edit_trip(trip) then raise exception 'Only people planning this trip can see the invite link'; end if;
  return coalesce((select i.role from trip_invites i where i.trip_id = trip), 'planner');
end;
$$;
revoke all on function public.invite_role(uuid) from public;
grant execute on function public.invite_role(uuid) to authenticated;

create or replace function public.set_invite_role(trip uuid, role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from trips where id = trip and owner_id = auth.uid()) then
    raise exception 'Only the trip owner can change what the invite link lets people do';
  end if;
  if role not in ('planner', 'contributor', 'viewer') then raise exception 'Unknown role'; end if;
  update trip_invites set role = set_invite_role.role where trip_id = trip;
  if not found then
    insert into trip_invites (trip_id, code, role)
      values (trip, substr(replace(gen_random_uuid()::text, '-', ''), 1, 16), set_invite_role.role);
  end if;
end;
$$;
revoke all on function public.set_invite_role(uuid, text) from public;
grant execute on function public.set_invite_role(uuid, text) to authenticated;

-- The join page says what the link makes you, so it gains a column (hence drop and create).
drop function if exists public.preview_invite(text);
create function public.preview_invite(code text)
returns table(trip_id uuid, title text, cover_url text, cover_emoji text, owner_name text, start_date date, end_date date, planners integer, link_role text)
language sql stable security definer set search_path = public as $$
  select t.id, t.title, t.cover_url, t.cover_emoji, p.name, t.start_date, t.end_date,
         1 + (select count(*) from trip_members m where m.trip_id = t.id)::int,
         i.role
  from trip_invites i join trips t on t.id = i.trip_id join profiles p on p.id = t.owner_id
  where i.code = preview_invite.code;
$$;
revoke all on function public.preview_invite(text) from public;
grant execute on function public.preview_invite(text) to anon, authenticated;

-- 4. Contributors add ideas (plans with no day) and change or remove only their own ------------
-- These sit beside the planners' policies; Postgres lets a row through if any policy allows it.
-- A contributor can't put an idea on a day: the row must stay undated on the way in and out.

drop policy if exists "contributors add ideas" on public.itinerary_items;
create policy "contributors add ideas" on public.itinerary_items for insert to authenticated
  with check (day is null and created_by = auth.uid() and public.can_suggest_trip(trip_id));

drop policy if exists "contributors edit own ideas" on public.itinerary_items;
create policy "contributors edit own ideas" on public.itinerary_items for update to authenticated
  using (day is null and created_by = auth.uid() and public.can_suggest_trip(trip_id))
  with check (day is null and created_by = auth.uid() and public.can_suggest_trip(trip_id));

drop policy if exists "contributors remove own ideas" on public.itinerary_items;
create policy "contributors remove own ideas" on public.itinerary_items for delete to authenticated
  using (day is null and created_by = auth.uid() and public.can_suggest_trip(trip_id));

-- 5. 👍 / 👎 on each plan ----------------------------------------------------------------------
-- Everyone on the trip sees the votes; planners and contributors cast them (one each, per plan).

create table if not exists public.trip_item_votes (
  item_id uuid not null references public.itinerary_items(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);
create index if not exists trip_item_votes_trip_idx on public.trip_item_votes (trip_id);
create index if not exists trip_item_votes_user_idx on public.trip_item_votes (user_id);
alter table public.trip_item_votes enable row level security;

drop policy if exists "trip members see votes" on public.trip_item_votes;
create policy "trip members see votes" on public.trip_item_votes for select to authenticated
  using (public.is_trip_member(trip_id));

drop policy if exists "suggesters vote" on public.trip_item_votes;
create policy "suggesters vote" on public.trip_item_votes for insert to authenticated
  with check (
    user_id = auth.uid() and public.can_suggest_trip(trip_id)
    and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = trip_item_votes.trip_id)
  );

drop policy if exists "change own vote" on public.trip_item_votes;
create policy "change own vote" on public.trip_item_votes for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid() and public.can_suggest_trip(trip_id)
    and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = trip_item_votes.trip_id)
  );

drop policy if exists "take back own vote" on public.trip_item_votes;
create policy "take back own vote" on public.trip_item_votes for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on table public.trip_item_votes to authenticated;

-- Live updates while the trip is open.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'trip_item_votes') then
    alter publication supabase_realtime add table public.trip_item_votes;
  end if;
end;
$$;
