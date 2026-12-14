-- Inviting people to a trip is a paid feature (Mark, 2026-12-14).
-- A trip can take new people when someone planning it (the owner, or a member with the planner role)
-- is on a paid plan. One paid planner per group is enough; people on Free can still accept and join.
-- Covers every way in: add_trip_people, invite_member, invite_by_email, invite links (join_trip) and
-- friend invites that carry a trip. Existing members are never removed. Admins and server runs are exempt.

create or replace function public.trip_can_invite(trip uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select
    exists (select 1 from admins a where a.user_id = auth.uid())
    or exists (
      select 1 from trips t
      where t.id = trip
        and (
          exists (select 1 from admins a where a.user_id = t.owner_id)
          or exists (select 1 from profiles p where p.id = t.owner_id and p.plan <> 'free')
          or exists (
            select 1 from trip_members m join profiles p on p.id = m.user_id
            where m.trip_id = t.id and m.role = 'planner' and p.plan <> 'free'
          )
        )
    );
$$;
revoke all on function public.trip_can_invite(uuid) from public;
grant execute on function public.trip_can_invite(uuid) to authenticated;

create or replace function public.enforce_paid_invites() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;
  if tg_table_name = 'trip_members' then
    -- Already on the trip (an RSVP or role update through an upsert): nothing new is added.
    if exists (select 1 from trip_members m where m.trip_id = new.trip_id and m.user_id = new.user_id) then
      return new;
    end if;
    if not trip_can_invite(new.trip_id) then
      raise exception 'PAID_INVITE: This trip can''t take new people yet: someone planning it needs a paid plan. One paid planner is enough for the whole group.';
    end if;
  elsif tg_table_name = 'friend_invites' and new.trip_id is not null then
    if not trip_can_invite(new.trip_id) then
      raise exception 'PAID_INVITE: Inviting people to a trip needs a paid plan. One paid planner is enough for the whole group.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists paid_invites on public.trip_members;
create trigger paid_invites before insert on public.trip_members
  for each row execute function public.enforce_paid_invites();

drop trigger if exists paid_invites on public.friend_invites;
create trigger paid_invites before insert on public.friend_invites
  for each row execute function public.enforce_paid_invites();

notify pgrst, 'reload schema';
