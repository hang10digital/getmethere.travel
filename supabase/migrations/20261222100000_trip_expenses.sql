-- Getmethere.travel: expenses on the Budget tab that aren't itinerary plans (gas, groceries, an Uber,
-- something paid after the fact) (Mark, 2026-12-15). Paste into the Supabase SQL Editor and click Run.
-- Run after budget-splits.sql and budget-guests.sql. Safe to run more than once.
--
-- An expense has a name, a kind (food, gas, transport, shopping, fees, other), an optional day, who it's
-- for (null = everyone) and the same price fields as item_costs: amount, currency, per person, who paid
-- (payers), custom splits and guests. It never shows on the itinerary. Like prices, expenses are private
-- to the trip's planners. Splitting with the group (who paid, custom splits) stays a paid group tool.

begin;

create table if not exists public.trip_expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  kind text not null default 'other' check (kind in ('food', 'gas', 'transport', 'shopping', 'fees', 'other')),
  day date,
  who uuid[],
  amount numeric(12, 2) not null check (amount >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  per_person boolean not null default false,
  paid_by uuid references public.profiles (id) on delete set null,
  payers uuid[],
  owe_split jsonb,
  paid_split jsonb,
  guests text[],
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists trip_expenses_trip_idx on public.trip_expenses (trip_id);

alter table public.trip_expenses enable row level security;
revoke all on public.trip_expenses from anon;
grant select, insert, update, delete on public.trip_expenses to authenticated;

drop policy if exists "planners see expenses" on public.trip_expenses;
create policy "planners see expenses" on public.trip_expenses for select to authenticated
  using (public.can_edit_trip(trip_id));
drop policy if exists "planners add expenses" on public.trip_expenses;
create policy "planners add expenses" on public.trip_expenses for insert to authenticated
  with check (
    public.can_edit_trip(trip_id)
    and (paid_by is null or public.is_person_on_trip(trip_id, paid_by))
    and (payers is null or not exists (select 1 from unnest(payers) p where not public.is_person_on_trip(trip_id, p)))
    and (who is null or cardinality(who) <= 50)
  );
drop policy if exists "planners change expenses" on public.trip_expenses;
create policy "planners change expenses" on public.trip_expenses for update to authenticated
  using (public.can_edit_trip(trip_id))
  with check (
    public.can_edit_trip(trip_id)
    and (paid_by is null or public.is_person_on_trip(trip_id, paid_by))
    and (payers is null or not exists (select 1 from unnest(payers) p where not public.is_person_on_trip(trip_id, p)))
    and (who is null or cardinality(who) <= 50)
  );
drop policy if exists "planners remove expenses" on public.trip_expenses;
create policy "planners remove expenses" on public.trip_expenses for delete to authenticated
  using (public.can_edit_trip(trip_id));

-- Same paid gate as item_costs: picking who paid or custom amounts needs a paid planner on the trip.
create or replace function public.enforce_paid_group_budget() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  msg constant text := 'PAID_GROUP: Splitting costs with your group needs a paid plan. One paid planner is enough for the whole group.';
  owner uuid;
begin
  if auth.uid() is null then return new; end if;
  if tg_table_name in ('item_costs', 'trip_expenses') then
    if ((new.paid_by is not null and (tg_op = 'INSERT' or old.paid_by is distinct from new.paid_by))
        or (coalesce(cardinality(new.payers), 0) > 0 and (tg_op = 'INSERT' or old.payers is distinct from new.payers))
        or (new.owe_split is not null and (tg_op = 'INSERT' or old.owe_split is distinct from new.owe_split))
        or (new.paid_split is not null and (tg_op = 'INSERT' or old.paid_split is distinct from new.paid_split)))
       and not trip_can_invite(new.trip_id) then
      raise exception '%', msg;
    end if;
  elsif tg_table_name = 'trip_payments' then
    if not trip_can_invite(new.trip_id) then
      raise exception '%', msg;
    end if;
  elsif tg_table_name = 'trip_budgets' then
    if new.guest_hosts is not null
       and (tg_op = 'INSERT' or old.guest_hosts is distinct from new.guest_hosts) then
      select t.owner_id into owner from trips t where t.id = new.trip_id;
      if exists (select 1 from unnest(new.guest_hosts) h where h is distinct from owner)
         and not trip_can_invite(new.trip_id) then
        raise exception '%', msg;
      end if;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists paid_group_budget on public.trip_expenses;
create trigger paid_group_budget before insert or update on public.trip_expenses
  for each row execute function public.enforce_paid_group_budget();

-- Co-planners see new expenses live, like prices.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'trip_expenses') then
    alter publication supabase_realtime add table public.trip_expenses;
  end if;
end $$;

commit;
