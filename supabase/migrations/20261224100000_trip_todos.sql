-- To-dos on a trip ("Get travel insurance", "Book the ferry"), each with an optional person and due date.
--
-- Two kinds, one list in the app:
--   * plans marked "To book" live on the plan itself (itinerary_items.details: toBook, bookBy, booked),
--     so they need no table. mark_item_booked() below lets the person it's assigned to tick it off.
--   * loose to-dos that aren't a plan live in trip_todos.
--
-- Who can do what:
--   everyone on the trip   sees the to-dos
--   planners               add, change, assign, tick off and remove any of them
--   contributors           add to-dos, and change or remove the ones they added
--   the person it's for    ticks it off (or back on), whatever their role, viewers included
-- Safe to run more than once.

-- 1. Loose to-dos ------------------------------------------------------------------------------

create table if not exists public.trip_todos (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  assignee uuid references public.profiles(id) on delete set null,
  due date,
  done_at timestamptz,
  done_by uuid references public.profiles(id) on delete set null,
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists trip_todos_trip_idx on public.trip_todos (trip_id);
create index if not exists trip_todos_assignee_idx on public.trip_todos (assignee) where assignee is not null;
alter table public.trip_todos enable row level security;

-- Someone a to-do can be for: the owner or anyone added to the trip.
create or replace function public.on_trip(t uuid, person uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and owner_id = person)
      or exists (select 1 from trip_members where trip_id = t and user_id = person);
$$;
revoke all on function public.on_trip(uuid, uuid) from public;
grant execute on function public.on_trip(uuid, uuid) to authenticated;

drop policy if exists "trip members see todos" on public.trip_todos;
create policy "trip members see todos" on public.trip_todos for select to authenticated
  using (public.is_trip_member(trip_id));

drop policy if exists "suggesters add todos" on public.trip_todos;
create policy "suggesters add todos" on public.trip_todos for insert to authenticated
  with check (
    created_by = auth.uid() and public.can_suggest_trip(trip_id)
    and (assignee is null or public.on_trip(trip_id, assignee))
  );

drop policy if exists "planners and authors change todos" on public.trip_todos;
create policy "planners and authors change todos" on public.trip_todos for update to authenticated
  using (public.can_edit_trip(trip_id) or (created_by = auth.uid() and public.can_suggest_trip(trip_id)))
  with check (
    (public.can_edit_trip(trip_id) or (created_by = auth.uid() and public.can_suggest_trip(trip_id)))
    and (assignee is null or public.on_trip(trip_id, assignee))
  );

drop policy if exists "planners and authors remove todos" on public.trip_todos;
create policy "planners and authors remove todos" on public.trip_todos for delete to authenticated
  using (public.can_edit_trip(trip_id) or (created_by = auth.uid() and public.can_suggest_trip(trip_id)));

grant select, insert, update, delete on table public.trip_todos to authenticated;

-- Ticking a to-do off (or back on): also allowed for the person it's for, who may only be a viewer.
create or replace function public.set_todo_done(todo uuid, done boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  r trip_todos%rowtype;
begin
  select * into r from trip_todos where id = todo;
  if r.id is null then raise exception 'That to-do was removed.'; end if;
  if not (public.can_edit_trip(r.trip_id)
          or (r.created_by = auth.uid() and public.can_suggest_trip(r.trip_id))
          or (r.assignee = auth.uid() and public.is_trip_member(r.trip_id))) then
    raise exception 'Only the trip''s planners or the person it''s for can tick this off';
  end if;
  update trip_todos
     set done_at = case when done then coalesce(done_at, now()) else null end,
         done_by = case when done then auth.uid() else null end
   where id = todo;
end;
$$;
revoke all on function public.set_todo_done(uuid, boolean) from public;
grant execute on function public.set_todo_done(uuid, boolean) to authenticated;

-- Live updates while the trip is open.
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'trip_todos') then
    alter publication supabase_realtime add table public.trip_todos;
  end if;
end;
$$;

-- 2. Plans marked "To book" ---------------------------------------------------------------------
-- Planners set details.toBook / details.bookBy like any other change to the plan. The person it's for
-- may not be able to change plans (a viewer), so ticking it off goes through this: it clears To book,
-- marks the plan booked and, if they typed one, saves the confirmation number.

create or replace function public.mark_item_booked(item uuid, confirmation text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r itinerary_items%rowtype;
  next jsonb;
begin
  select * into r from itinerary_items where id = item;
  if r.id is null then raise exception 'That plan was removed.'; end if;
  if not (public.can_edit_trip(r.trip_id)
          or (r.details->>'bookBy' = auth.uid()::text and public.is_trip_member(r.trip_id))) then
    raise exception 'Only the trip''s planners or the person booking it can mark it booked';
  end if;
  next := (coalesce(r.details, '{}'::jsonb) - 'toBook' - 'bookBy') || jsonb_build_object('booked', true);
  if nullif(btrim(coalesce(confirmation, '')), '') is not null then
    next := next || jsonb_build_object('confirmation', left(btrim(confirmation), 60));
  end if;
  update itinerary_items set details = next where id = item;
  return next;
end;
$$;
revoke all on function public.mark_item_booked(uuid, text) from public;
grant execute on function public.mark_item_booked(uuid, text) to authenticated;
