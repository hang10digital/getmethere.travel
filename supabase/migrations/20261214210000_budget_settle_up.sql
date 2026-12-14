-- Getmethere.travel: settle up on the trip Budget tab. Paste into Supabase SQL Editor and click Run.
-- Run after budget.sql and travel-friends.sql. Safe to run more than once.
--
-- 1. Each price can say who paid it (item_costs.paid_by): someone on the trip, or nobody yet.
-- 2. trip_payments records money one person gave another to settle up ("Jess paid Tom $120").
-- Like prices, both are PRIVATE to the trip's planners, even on public trips.

begin;

-- Someone on the trip: its owner or a member (any role or RSVP).
create or replace function public.is_person_on_trip(t uuid, person uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and owner_id = person)
      or exists (select 1 from trip_members where trip_id = t and user_id = person);
$$;
revoke all on function public.is_person_on_trip(uuid, uuid) from public, anon;
grant execute on function public.is_person_on_trip(uuid, uuid) to authenticated;

-- 1. Who paid ---------------------------------------------------------------------------------

alter table public.item_costs add column if not exists paid_by uuid references public.profiles (id) on delete set null;

drop policy if exists "planners add prices" on public.item_costs;
create policy "planners add prices" on public.item_costs for insert to authenticated
  with check (
    public.can_edit_trip(trip_id)
    and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = item_costs.trip_id)
    and (paid_by is null or public.is_person_on_trip(trip_id, paid_by))
  );
drop policy if exists "planners change prices" on public.item_costs;
create policy "planners change prices" on public.item_costs for update to authenticated
  using (public.can_edit_trip(trip_id))
  with check (
    public.can_edit_trip(trip_id)
    and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = item_costs.trip_id)
    and (paid_by is null or public.is_person_on_trip(trip_id, paid_by))
  );

-- 2. Payments between people ------------------------------------------------------------------

create table if not exists public.trip_payments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  note text check (note is null or char_length(note) <= 200),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  check (from_user <> to_user)
);
create index if not exists trip_payments_trip_idx on public.trip_payments (trip_id);

alter table public.trip_payments enable row level security;
revoke all on public.trip_payments from anon;
grant select, insert, delete on public.trip_payments to authenticated;

drop policy if exists "planners see payments" on public.trip_payments;
create policy "planners see payments" on public.trip_payments for select to authenticated
  using (public.can_edit_trip(trip_id));
drop policy if exists "planners record payments" on public.trip_payments;
create policy "planners record payments" on public.trip_payments for insert to authenticated
  with check (
    public.can_edit_trip(trip_id)
    and public.is_person_on_trip(trip_id, from_user)
    and public.is_person_on_trip(trip_id, to_user)
  );
drop policy if exists "planners remove payments" on public.trip_payments;
create policy "planners remove payments" on public.trip_payments for delete to authenticated
  using (public.can_edit_trip(trip_id));

-- Live updates, so co-planners see payments as they're recorded.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'trip_payments') then
    alter publication supabase_realtime add table public.trip_payments;
  end if;
end $$;

commit;
