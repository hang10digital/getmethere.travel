-- Getmethere.travel: group budgeting is a paid feature (Mark, 2026-12-14). Paste into Supabase SQL Editor
-- and click Run. Run after settle-up.sql, guest-hosts.sql and paid-invites.sql. Safe to run more than once.
--
-- Free on every trip: prices, the trip total, Total/Each prices and your own share.
-- Paid: the group tools: who paid each price, payments between people (settle up) and guests who are
-- with someone other than the owner. Like invites, they unlock when anyone planning the trip (the
-- owner, or a member with the planner role) is on a paid plan: trip_can_invite() from paid-invites.sql.
-- Nothing already saved is removed; only new or changed values are checked. Admins and server runs are exempt.

create or replace function public.enforce_paid_group_budget() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  msg constant text := 'PAID_GROUP: Splitting costs with your group needs a paid plan. One paid planner is enough for the whole group.';
  owner uuid;
begin
  if auth.uid() is null then return new; end if;
  if tg_table_name = 'item_costs' then
    if new.paid_by is not null
       and (tg_op = 'INSERT' or old.paid_by is distinct from new.paid_by)
       and not trip_can_invite(new.trip_id) then
      raise exception '%', msg;
    end if;
  elsif tg_table_name = 'trip_payments' then
    if not trip_can_invite(new.trip_id) then
      raise exception '%', msg;
    end if;
  elsif tg_table_name = 'trip_budgets' then
    -- The owner's own extra travellers stay free (they're the old traveller count); guests with
    -- anyone else are a group tool.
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

drop trigger if exists paid_group_budget on public.item_costs;
create trigger paid_group_budget before insert or update on public.item_costs
  for each row execute function public.enforce_paid_group_budget();

drop trigger if exists paid_group_budget on public.trip_payments;
create trigger paid_group_budget before insert on public.trip_payments
  for each row execute function public.enforce_paid_group_budget();

drop trigger if exists paid_group_budget on public.trip_budgets;
create trigger paid_group_budget before insert or update on public.trip_budgets
  for each row execute function public.enforce_paid_group_budget();
