-- Getmethere.travel: several payers and custom splits on trip prices (Mark, 2026-12-15). Paste into the
-- Supabase SQL Editor and click Run. Run after settle-up.sql and paid-group-budget.sql. Safe to run more than once.
--
-- item_costs.payers lists everyone who paid a price. paid_by stays as the first of them, so anything that
-- reads one payer keeps working. Each payer must be on the trip.
-- item_costs.owe_split and paid_split are custom amounts per person ({"<user id>": 120.5, ...}, in the
-- price's currency). Null means split evenly. All of these are paid group tools, like paid_by.

begin;

alter table public.item_costs add column if not exists payers uuid[];
alter table public.item_costs add column if not exists owe_split jsonb;
alter table public.item_costs add column if not exists paid_split jsonb;

-- Prices saved with one payer get it as their list too.
update public.item_costs set payers = array[paid_by] where paid_by is not null and payers is null;

drop policy if exists "planners add prices" on public.item_costs;
create policy "planners add prices" on public.item_costs for insert to authenticated
  with check (
    public.can_edit_trip(trip_id)
    and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = item_costs.trip_id)
    and (paid_by is null or public.is_person_on_trip(trip_id, paid_by))
    and (payers is null or not exists (select 1 from unnest(payers) p where not public.is_person_on_trip(trip_id, p)))
  );
drop policy if exists "planners change prices" on public.item_costs;
create policy "planners change prices" on public.item_costs for update to authenticated
  using (public.can_edit_trip(trip_id))
  with check (
    public.can_edit_trip(trip_id)
    and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = item_costs.trip_id)
    and (paid_by is null or public.is_person_on_trip(trip_id, paid_by))
    and (payers is null or not exists (select 1 from unnest(payers) p where not public.is_person_on_trip(trip_id, p)))
  );

-- The paid check now covers payers and custom splits as well as paid_by.
create or replace function public.enforce_paid_group_budget() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  msg constant text := 'PAID_GROUP: Splitting costs with your group needs a paid plan. One paid planner is enough for the whole group.';
  owner uuid;
begin
  if auth.uid() is null then return new; end if;
  if tg_table_name = 'item_costs' then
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

commit;
