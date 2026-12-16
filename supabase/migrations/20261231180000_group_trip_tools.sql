-- Group trip tools: when can everyone go, a shared packing list, a live calendar feed link and
-- payment links (Venmo / PayPal / Wise) for settling up. Safe to run more than once.
--
-- Who can do what:
--   availability   everyone on the trip sees the grid; you change only your own days
--   packing list   everyone on the trip sees every list; you change your own list and the shared one
--   calendar feed  a private link per person per trip, only its owner can see or reset it
--   pay links      you set your own; people who share a trip with you can read them

-- 1. When can everyone go -----------------------------------------------------------------------

create table if not exists public.trip_availability (
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  day date not null,
  status text not null default 'yes' check (status in ('yes', 'maybe')),
  primary key (trip_id, user_id, day)
);
alter table public.trip_availability enable row level security;

drop policy if exists "trip members see availability" on public.trip_availability;
create policy "trip members see availability" on public.trip_availability for select to authenticated
  using (public.is_trip_member(trip_id));

drop policy if exists "members add own availability" on public.trip_availability;
create policy "members add own availability" on public.trip_availability for insert to authenticated
  with check (user_id = auth.uid() and public.is_trip_member(trip_id));

drop policy if exists "members change own availability" on public.trip_availability;
create policy "members change own availability" on public.trip_availability for update to authenticated
  using (user_id = auth.uid() and public.is_trip_member(trip_id))
  with check (user_id = auth.uid() and public.is_trip_member(trip_id));

drop policy if exists "members remove own availability" on public.trip_availability;
create policy "members remove own availability" on public.trip_availability for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on table public.trip_availability to authenticated;

-- 2. Packing list -------------------------------------------------------------------------------
-- owner_id null = the shared list ("Sunscreen", "Adapter"); otherwise it is that person's own list.

create table if not exists public.trip_packing (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  packed boolean not null default false,
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists trip_packing_trip_idx on public.trip_packing (trip_id);
alter table public.trip_packing enable row level security;

drop policy if exists "trip members see packing" on public.trip_packing;
create policy "trip members see packing" on public.trip_packing for select to authenticated
  using (public.is_trip_member(trip_id));

drop policy if exists "members add packing" on public.trip_packing;
create policy "members add packing" on public.trip_packing for insert to authenticated
  with check (created_by = auth.uid() and public.is_trip_member(trip_id) and (owner_id is null or owner_id = auth.uid()));

drop policy if exists "members change packing" on public.trip_packing;
create policy "members change packing" on public.trip_packing for update to authenticated
  using (public.is_trip_member(trip_id) and (owner_id is null or owner_id = auth.uid()))
  with check (public.is_trip_member(trip_id) and (owner_id is null or owner_id = auth.uid()));

drop policy if exists "members remove packing" on public.trip_packing;
create policy "members remove packing" on public.trip_packing for delete to authenticated
  using (public.is_trip_member(trip_id) and (owner_id is null or owner_id = auth.uid()));

grant select, insert, update, delete on table public.trip_packing to authenticated;

-- 3. Live calendar feed -------------------------------------------------------------------------
-- One secret link per person per trip. The feed itself (/api/trip-calendar) looks the token up with the
-- service key, so the table is only readable by its owner. "Reset link" deletes the row and makes a new one.

create table if not exists public.trip_calendar_tokens (
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);
alter table public.trip_calendar_tokens enable row level security;

drop policy if exists "see own calendar link" on public.trip_calendar_tokens;
create policy "see own calendar link" on public.trip_calendar_tokens for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "make own calendar link" on public.trip_calendar_tokens;
create policy "make own calendar link" on public.trip_calendar_tokens for insert to authenticated
  with check (user_id = auth.uid() and public.is_trip_member(trip_id));

drop policy if exists "reset own calendar link" on public.trip_calendar_tokens;
create policy "reset own calendar link" on public.trip_calendar_tokens for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, delete on table public.trip_calendar_tokens to authenticated;

-- 4. Payment links for settling up --------------------------------------------------------------
-- Usernames only (never account numbers). Readable by people you share a trip with, so Settle up
-- can show "Pay Sam with Venmo".

create or replace function public.shares_trip_with(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select other = auth.uid() or exists (
    select 1 from (
      select id as trip_id, owner_id as person from trips
      union all
      select trip_id, user_id from trip_members
    ) mine
    join (
      select id as trip_id, owner_id as person from trips
      union all
      select trip_id, user_id from trip_members
    ) theirs on theirs.trip_id = mine.trip_id
    where mine.person = auth.uid() and theirs.person = other
  );
$$;
revoke all on function public.shares_trip_with(uuid) from public;
grant execute on function public.shares_trip_with(uuid) to authenticated;

create table if not exists public.pay_handles (
  user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
  venmo text check (venmo is null or venmo ~ '^[A-Za-z0-9_-]{2,40}$'),
  paypal text check (paypal is null or paypal ~ '^[A-Za-z0-9._-]{2,40}$'),
  wise text check (wise is null or wise ~ '^[A-Za-z0-9._-]{2,60}$'),
  updated_at timestamptz not null default now()
);
alter table public.pay_handles enable row level security;

drop policy if exists "see pay links of people you travel with" on public.pay_handles;
create policy "see pay links of people you travel with" on public.pay_handles for select to authenticated
  using (public.shares_trip_with(user_id));

drop policy if exists "add own pay links" on public.pay_handles;
create policy "add own pay links" on public.pay_handles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "change own pay links" on public.pay_handles;
create policy "change own pay links" on public.pay_handles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "remove own pay links" on public.pay_handles;
create policy "remove own pay links" on public.pay_handles for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on table public.pay_handles to authenticated;
