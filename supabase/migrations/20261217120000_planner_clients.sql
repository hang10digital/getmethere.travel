-- Planning with clients (the Professional plan, key 'planner'). Builds on pro-planners.sql and planner-profiles-v2.sql.
--   planner_clients     the people a planner plans trips for (name, email, phone, a private note). Like travel
--                       friends, but they don't need an account. Only the planner sees them.
--   trips.client_id     which client a trip is for (one of the owner's clients)
--   client_links        sent_at (copied or shared), first_opened_at, approved_at / approved_name
--   client_feedback     kind: 'pick' (the client picked one of the options) or 'approve' (approved the trip)
--   client_trip()       opening your own link to preview it no longer counts as the client seeing it;
--                       also returns approved_at / approved_name
--   client_pick_option() the client picks one of a set of options (itinerary_items.details.choice)
--   client_approve()     the client approves the itinerary (or takes it back)
-- Options need no new columns: plans offered as alternatives share details.choice (a group id), and the
-- one that was picked has details.picked = true.
-- Safe to run more than once.

-- 1. Clients ---------------------------------------------------------------------------------------

create table if not exists public.planner_clients (
  id uuid primary key default gen_random_uuid(),
  planner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  email text check (char_length(email) <= 200),
  phone text check (char_length(phone) <= 40),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists planner_clients_planner on public.planner_clients (planner_id, name);

alter table public.planner_clients enable row level security;

drop policy if exists "planner clients: own read" on public.planner_clients;
create policy "planner clients: own read" on public.planner_clients for select to authenticated
  using (planner_id = auth.uid());
-- Adding clients is part of the Professional plan. Editing and removing them stays open, so nothing gets stuck
-- if the plan lapses.
drop policy if exists "planner clients: pro insert" on public.planner_clients;
create policy "planner clients: pro insert" on public.planner_clients for insert to authenticated
  with check (planner_id = auth.uid() and (public.is_pro_planner(auth.uid()) or public.is_admin()));
drop policy if exists "planner clients: own update" on public.planner_clients;
create policy "planner clients: own update" on public.planner_clients for update to authenticated
  using (planner_id = auth.uid()) with check (planner_id = auth.uid());
drop policy if exists "planner clients: own delete" on public.planner_clients;
create policy "planner clients: own delete" on public.planner_clients for delete to authenticated
  using (planner_id = auth.uid());
grant select, insert, update, delete on public.planner_clients to authenticated;

-- Up to 5,000 clients each (spam guard), and updated_at kept current.
create or replace function public.guard_planner_client() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and (select count(*) from planner_clients where planner_id = new.planner_id) >= 5000 then
    raise exception 'You can keep up to 5,000 clients';
  end if;
  new.name := trim(new.name);
  new.email := nullif(lower(trim(coalesce(new.email, ''))), '');
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists planner_clients_guard on public.planner_clients;
create trigger planner_clients_guard before insert or update on public.planner_clients
  for each row execute function public.guard_planner_client();

-- 2. Which client a trip is for ----------------------------------------------------------------------

alter table public.trips add column if not exists client_id uuid references public.planner_clients(id) on delete set null;
create index if not exists trips_client on public.trips (client_id) where client_id is not null;

-- A trip can only be for one of its owner's own clients.
create or replace function public.guard_trip_client() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.client_id is not null and (tg_op = 'INSERT' or new.client_id is distinct from old.client_id) then
    if not exists (select 1 from planner_clients c where c.id = new.client_id and c.planner_id = new.owner_id) then
      raise exception 'That client isn''t one of the trip owner''s clients';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists trips_guard_client on public.trips;
create trigger trips_guard_client before insert or update of client_id, owner_id on public.trips
  for each row execute function public.guard_trip_client();

-- 3. Sent / seen / approved ------------------------------------------------------------------------------

alter table public.client_links add column if not exists sent_at timestamptz;
alter table public.client_links add column if not exists first_opened_at timestamptz;
alter table public.client_links add column if not exists approved_at timestamptz;
alter table public.client_links add column if not exists approved_name text check (char_length(approved_name) <= 60);
update public.client_links set first_opened_at = opened_at where first_opened_at is null and opened_at is not null;

alter table public.client_feedback add column if not exists kind text check (kind in ('pick', 'approve'));

-- Same as before, plus: the trip's own planners previewing the link don't count as the client opening it,
-- and the approval comes back too.
create or replace function public.client_trip(code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  l client_links;
  t trips;
  pro boolean;
begin
  select * into l from client_links where client_links.code = client_trip.code;
  if l.code is null or l.revoked_at is not null then return null; end if;
  select * into t from trips where id = l.trip_id and hidden_at is null;
  if t.id is null then return null; end if;
  if auth.uid() is null or not public.can_edit_trip(t.id) then
    update client_links
       set opens = opens + 1, opened_at = now(), first_opened_at = coalesce(first_opened_at, now())
     where client_links.code = l.code;
  end if;
  pro := public.is_pro_planner(t.owner_id);
  return jsonb_build_object(
    'code', l.code,
    'client_name', l.client_name,
    'approved_at', l.approved_at,
    'approved_name', l.approved_name,
    'trip', jsonb_build_object('id', t.id, 'title', t.title, 'cover_url', t.cover_url, 'cover_emoji', t.cover_emoji,
                               'destination', t.destination, 'start_date', t.start_date, 'end_date', t.end_date),
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'category', i.category, 'subtype', i.subtype,
                                                           'day', i.day, 'sort_time', i.sort_time, 'title', i.title,
                                                           'details', i.details - 'who' - 'sortAt')
                                        order by i.day nulls last, i.sort_time nulls last, i.created_at)
                       from itinerary_items i where i.trip_id = t.id), '[]'::jsonb),
    'planner', (select jsonb_build_object('name', p.name, 'avatar_url', p.avatar_url, 'pro', pro,
                                          'business_name', case when pro then pp.business_name end,
                                          'logo_url', case when pro then pp.logo_url end,
                                          'website', case when pro then pp.website end,
                                          'contact_email', case when pro then pp.contact_email end,
                                          'phone', case when pro then pp.phone end,
                                          'listed', coalesce(pro and pp.listed, false))
                from profiles p left join planner_profiles pp on pp.user_id = p.id where p.id = t.owner_id),
    'feedback', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'item_id', f.item_id, 'vote', f.vote,
                                                              'comment', f.comment, 'author_name', f.author_name,
                                                              'kind', f.kind, 'created_at', f.created_at) order by f.created_at)
                          from client_feedback f where f.link_code = l.code), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.client_trip(text) from public;
grant execute on function public.client_trip(text) to anon, authenticated;

-- 4. The client picks one of the options ------------------------------------------------------------------

-- Plans offered as alternatives share details.choice. Picking one marks it details.picked and unmarks the
-- rest; `pick` false takes the pick back. The planner sees it in What clients said (kind 'pick').
create or replace function public.client_pick_option(code text, item uuid, author text default null, pick boolean default true)
returns void
language plpgsql security definer set search_path = public as $$
declare
  l client_links;
  grp text;
begin
  select * into l from client_links where client_links.code = client_pick_option.code;
  if l.code is null or l.revoked_at is not null then raise exception 'This link has been switched off'; end if;
  select i.details->>'choice' into grp from itinerary_items i where i.id = item and i.trip_id = l.trip_id;
  if grp is null then raise exception 'That option is no longer on the trip'; end if;
  if (select count(*) from client_feedback f where f.link_code = l.code and f.created_at > now() - interval '1 day') >= 300 then
    raise exception 'That''s a lot of changes for one day. Try again tomorrow.';
  end if;
  update itinerary_items i
     set details = case when pick and i.id = item then i.details || '{"picked": true}'::jsonb else i.details - 'picked' end
   where i.trip_id = l.trip_id and i.details->>'choice' = grp
     and (i.details ? 'picked' or (pick and i.id = item));
  -- One note per set of options: the latest pick replaces the last one.
  delete from client_feedback f
   where f.link_code = l.code and f.kind = 'pick'
     and f.item_id in (select i.id from itinerary_items i where i.trip_id = l.trip_id and i.details->>'choice' = grp);
  if pick then
    delete from client_feedback f where f.link_code = l.code and f.item_id = item and f.comment is null;
    insert into client_feedback (link_code, trip_id, item_id, vote, author_name, kind)
      values (l.code, l.trip_id, item, 1, left(nullif(trim(author), ''), 60), 'pick');
  end if;
end;
$$;
revoke all on function public.client_pick_option(text, uuid, text, boolean) from public;
grant execute on function public.client_pick_option(text, uuid, text, boolean) to anon, authenticated;

-- 5. The client approves the itinerary ----------------------------------------------------------------------

create or replace function public.client_approve(code text, author text default null, approve boolean default true)
returns void
language plpgsql security definer set search_path = public as $$
declare
  l client_links;
  who text := left(nullif(trim(coalesce(author, '')), ''), 60);
begin
  select * into l from client_links where client_links.code = client_approve.code;
  if l.code is null or l.revoked_at is not null then raise exception 'This link has been switched off'; end if;
  update client_links
     set approved_at = case when approve then now() end,
         approved_name = case when approve then who end
   where client_links.code = l.code;
  delete from client_feedback f where f.link_code = l.code and f.kind = 'approve';
  if approve then
    insert into client_feedback (link_code, trip_id, item_id, comment, author_name, kind)
      values (l.code, l.trip_id, null, 'Approved the itinerary', who, 'approve');
  end if;
end;
$$;
revoke all on function public.client_approve(text, text, boolean) from public;
grant execute on function public.client_approve(text, text, boolean) to anon, authenticated;

-- 6. Templates: a new trip starts with no options picked -----------------------------------------------------

create or replace function public.use_template(source uuid, new_title text, start_on date default null) returns uuid
language plpgsql set search_path = public as $$
declare
  src trips;
  new_id uuid;
  shift integer := 0;
begin
  select * into src from trips where id = source and owner_id = auth.uid();
  if not found then raise exception 'Only the template''s owner can use it'; end if;
  if start_on is not null and src.start_date is not null then shift := start_on - src.start_date; end if;
  insert into trips (owner_id, title, destination, start_date, end_date, cover_emoji, cover_url, visibility, copied_from_id)
  values (auth.uid(), left(coalesce(nullif(trim(new_title), ''), src.title), 80), src.destination,
          src.start_date + shift, src.end_date + shift, src.cover_emoji, src.cover_url, 'private', src.id)
  returning id into new_id;
  insert into itinerary_items (trip_id, day, category, subtype, title, details, sort_time, created_by)
  select new_id, day + shift, category, subtype, title,
         public.shift_item_details(details - 'confirmation' - 'who' - 'picked', shift), sort_time, auth.uid()
  from itinerary_items where trip_id = source;
  return new_id;
end;
$$;
revoke all on function public.use_template(uuid, text, date) from public;
grant execute on function public.use_template(uuid, text, date) to authenticated;

notify pgrst, 'reload schema';
