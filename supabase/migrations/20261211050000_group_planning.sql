-- Plan trips together: invite links, and live updates between co-planners.

-- 1. Invite links. Each trip can have one invite code; anyone signed in who opens
--    /join/<code> becomes a co-planner. Any planner on the trip can share or reset it.
--    Codes live in their own table with no policies, so only the functions below can read them:
--    people who can merely view a trip never see its invite code.
create table if not exists public.trip_invites (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);
alter table public.trip_invites enable row level security;
revoke all on public.trip_invites from anon, authenticated;

create or replace function public.get_invite_code(trip uuid, reset boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare
  code text;
begin
  if not public.can_edit_trip(trip) then
    raise exception 'Only people planning this trip can share an invite link';
  end if;
  select i.code into code from trip_invites i where i.trip_id = trip;
  if code is null or reset then
    code := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
    insert into trip_invites (trip_id, code) values (trip, code)
      on conflict (trip_id) do update set code = excluded.code, created_at = now();
  end if;
  return code;
end;
$$;

-- What the join page shows before someone joins. Safe to show to anyone holding the link.
create or replace function public.preview_invite(code text) returns table (
  trip_id uuid, title text, cover_url text, cover_emoji text, owner_name text, start_date date, end_date date, planners int
)
language sql stable security definer set search_path = public as $$
  select t.id, t.title, t.cover_url, t.cover_emoji, p.name, t.start_date, t.end_date,
         1 + (select count(*) from trip_members m where m.trip_id = t.id)::int
  from trip_invites i join trips t on t.id = i.trip_id join profiles p on p.id = t.owner_id
  where i.code = preview_invite.code;
$$;

create or replace function public.join_trip(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  t trips%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  select tr.* into t from trip_invites i join trips tr on tr.id = i.trip_id where i.code = join_trip.code;
  if t.id is null then
    raise exception 'This invite link is no longer valid. Ask for a new one.';
  end if;
  if t.owner_id <> auth.uid() then
    insert into trip_members (trip_id, user_id) values (t.id, auth.uid()) on conflict do nothing;
  end if;
  return t.id;
end;
$$;

revoke execute on function public.get_invite_code(uuid, boolean) from public, anon;
revoke execute on function public.join_trip(text) from public, anon;
grant execute on function public.get_invite_code(uuid, boolean) to authenticated;
grant execute on function public.join_trip(text) to authenticated;
grant execute on function public.preview_invite(text) to anon, authenticated;

-- 2. Live updates: send changes to trips, members and itinerary items to subscribed browsers.
--    Row level security still decides who receives each change.
do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['itinerary_items', 'trips', 'trip_members'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end $$;
