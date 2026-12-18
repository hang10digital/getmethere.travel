-- Booking confirmation numbers are for a trip's planners only (security audit, Mark 2026-12-18).
--
-- Before: the number lived in itinerary_items.details.confirmation, so anyone who could view a trip
-- (a public or link-only trip, or a Viewer) could read it straight from the database, even though the
-- app only shows it to planners. A booking code plus a surname is often enough to change or cancel a
-- booking.
--
-- Now:
--   * item_private holds the number. No one reads the table directly.
--   * A trigger on itinerary_items takes `confirmation` out of details on every insert and update, saves
--     it in item_private, and leaves details.hasConfirmation = true behind, so everyone can still see that
--     a plan is booked. Every existing writer (the app, mark_item_booked, email import, AI) keeps working.
--       - a non-empty confirmation saves it
--       - an empty one ('' or null) clears it, but only for the trip's planners or the server
--       - no confirmation key at all leaves the saved one alone
--   * item_confirmation(itinerary_items) is a computed column: the number for planners (and the server),
--     null for everyone else. The app selects it as confirmation_code:item_confirmation.
--   * Existing numbers are moved over, and price_watch_due / search_days look at hasConfirmation.
--
-- Run this BEFORE the app update ships. Safe to run more than once.

create table if not exists public.item_private (
  item_id uuid primary key references public.itinerary_items (id) on delete cascade deferrable initially deferred,
  confirmation text not null check (char_length(confirmation) between 1 and 60),
  updated_at timestamptz not null default now()
);
alter table public.item_private enable row level security;
revoke all on public.item_private from anon, authenticated;
grant all on public.item_private to service_role;

-- The split. Runs before every other trigger on the table (triggers fire in name order).
create or replace function public.item_private_split() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  code text;
begin
  if new.details ? 'confirmation' then
    code := left(btrim(coalesce(new.details ->> 'confirmation', '')), 60);
    new.details := new.details - 'confirmation';
    if code <> '' then
      insert into item_private (item_id, confirmation) values (new.id, code)
        on conflict (item_id) do update set confirmation = excluded.confirmation, updated_at = now();
    elsif auth.uid() is null or public.can_edit_trip(new.trip_id) then
      delete from item_private where item_id = new.id;
    end if;
  end if;
  if exists (select 1 from item_private p where p.item_id = new.id) then
    new.details := new.details || '{"hasConfirmation": true}'::jsonb;
  else
    new.details := new.details - 'hasConfirmation';
  end if;
  return new;
end;
$$;
revoke all on function public.item_private_split() from public, anon, authenticated;

drop trigger if exists a_item_private_split on public.itinerary_items;
create trigger a_item_private_split before insert or update of details on public.itinerary_items
  for each row execute function public.item_private_split();

-- The number, for planners and the server only.
create or replace function public.item_confirmation(i public.itinerary_items) returns text
language sql stable security definer set search_path = public as $$
  select p.confirmation from item_private p
  where p.item_id = i.id
    and (coalesce(auth.role(), '') = 'service_role' or public.can_edit_trip(i.trip_id));
$$;
revoke all on function public.item_confirmation(public.itinerary_items) from public;
grant execute on function public.item_confirmation(public.itinerary_items) to anon, authenticated, service_role;

-- Move existing numbers (the trigger does the work). Only rows that still carry one.
update public.itinerary_items set details = details where details ? 'confirmation';

-- Functions that treated "has a confirmation number" as booked now read the marker instead.
do $$
declare
  f record;
  src text;
begin
  for f in
    select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('price_watch_due', 'search_days')
  loop
    src := pg_get_functiondef(f.oid);
    src := regexp_replace(src, $r$coalesce\(\s*(trim\()?\s*(\w+)\.details\s*->>\s*'confirmation'\s*\)?\s*,\s*''\s*\)\s*<>\s*''$r$,
                          $r$coalesce((\2.details ->> 'hasConfirmation')::boolean, false)$r$, 'gi');
    execute src;
  end loop;
end;
$$;

notify pgrst, 'reload schema';
