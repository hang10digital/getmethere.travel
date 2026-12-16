-- Getmethere.travel: family members (kids, a partner or parent who isn't on Getmethere, pets) (Mark, 2026-12-16).
-- Paste into the Supabase SQL Editor and click Run. Safe to run more than once.
--
-- They aren't accounts. A traveller adds them once on their profile (name, kid / grown-up / pet, birth year,
-- a small avatar, an optional note like "needs a car seat") and then adds them to any trip they're on in one tap.
--
-- Privacy:
--   * family_members is readable only by its owner. Nothing about them is ever on a public profile or a
--     public/link-shared trip.
--   * People on a trip see the family members added to it through trip_family_list(): first name, kind,
--     birth year and avatar only. The note stays with the owner (and the owner's own AI planner).
--   * trip_family (who is on which trip) is readable only by people on that trip.
--
-- Counting: family members are like budget guests. They split costs (their part rolls up to their person),
-- they never count toward the people-per-trip cap (trip-people-cap.sql), and they don't need a paid plan.
-- Pets come along on the trip but never take a share of the costs.

begin;

create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  kind text not null default 'kid' check (kind in ('kid', 'adult', 'pet')),
  birth_year int check (birth_year is null or birth_year between 1900 and 2100),
  avatar text check (avatar is null or char_length(avatar) <= 40),
  needs text check (needs is null or char_length(needs) <= 200),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists family_members_owner on public.family_members (owner_id, sort);
alter table public.family_members enable row level security;

drop policy if exists "owner reads family" on public.family_members;
create policy "owner reads family" on public.family_members for select to authenticated using (owner_id = auth.uid());
drop policy if exists "owner adds family" on public.family_members;
create policy "owner adds family" on public.family_members for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "owner changes family" on public.family_members;
create policy "owner changes family" on public.family_members for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner removes family" on public.family_members;
create policy "owner removes family" on public.family_members for delete to authenticated using (owner_id = auth.uid());
grant select, insert, update, delete on table public.family_members to authenticated;

-- At most 12 family members each (the app says the same: FAMILY_MAX in src/lib/family.ts).
create or replace function public.family_members_cap() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from family_members where owner_id = new.owner_id) >= 12 then
    raise exception 'You can add up to 12 family members.';
  end if;
  return new;
end;
$$;
drop trigger if exists family_members_cap on public.family_members;
create trigger family_members_cap before insert on public.family_members
  for each row execute function public.family_members_cap();

-- Which family members are on which trip. owner_id is the family member's person (copied so policies stay simple).
create table if not exists public.trip_family (
  trip_id uuid not null references public.trips(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (trip_id, member_id)
);
create index if not exists trip_family_owner on public.trip_family (owner_id);
alter table public.trip_family enable row level security;

drop policy if exists "trip people see family" on public.trip_family;
create policy "trip people see family" on public.trip_family for select to authenticated
  using (public.is_trip_member(trip_id));
-- Only your own family, and only onto a trip you're on.
drop policy if exists "add own family to trip" on public.trip_family;
create policy "add own family to trip" on public.trip_family for insert to authenticated
  with check (
    owner_id = auth.uid()
    and public.is_trip_member(trip_id)
    and exists (select 1 from public.family_members f where f.id = member_id and f.owner_id = auth.uid())
  );
-- Their person takes them off; the trip's owner can too (someone else's family on their trip).
drop policy if exists "take family off trip" on public.trip_family;
create policy "take family off trip" on public.trip_family for delete to authenticated
  using (owner_id = auth.uid() or exists (select 1 from public.trips t where t.id = trip_id and t.owner_id = auth.uid()));
grant select, insert, delete on table public.trip_family to authenticated;

-- Someone who leaves a trip (or is taken off it) takes their family with them.
create or replace function public.trip_family_leave() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  delete from trip_family where trip_id = old.trip_id and owner_id = old.user_id;
  return old;
end;
$$;
drop trigger if exists trip_family_leave on public.trip_members;
create trigger trip_family_leave after delete on public.trip_members
  for each row execute function public.trip_family_leave();

-- The family members on a trip, for the people on it: no notes, nothing for anyone else.
create or replace function public.trip_family_list(p_trip uuid)
returns table (member_id uuid, owner_id uuid, name text, kind text, birth_year int, avatar text)
  language sql stable security definer set search_path = public as $$
  select f.id, f.owner_id, f.name, f.kind, f.birth_year, f.avatar
    from trip_family tf
    join family_members f on f.id = tf.member_id
   where tf.trip_id = p_trip and public.is_trip_member(p_trip)
   order by tf.added_at, f.sort, f.created_at;
$$;
revoke all on function public.trip_family_list(uuid) from public, anon;
grant execute on function public.trip_family_list(uuid) to authenticated;

commit;
