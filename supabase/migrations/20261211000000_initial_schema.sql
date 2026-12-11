-- Getmethere.travel initial schema.
-- Mirrors src/lib/types.ts. Not yet wired into the app (the site runs on demo data until Supabase keys are set).

create type plan_id as enum ('free', 'traveller', 'explorer', 'planner');
create type trip_visibility as enum ('private', 'unlisted', 'public');
create type item_kind as enum ('flight', 'hotel', 'transport', 'activity');

-- One row per signed-up user, created by the trigger below.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  home_city text,
  avatar_url text,
  plan plan_id not null default 'free',
  plan_renews_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  destination text not null,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  cover_emoji text not null default '✈️',
  cover_url text,
  visibility trip_visibility not null default 'private',
  copied_from_id uuid references public.trips (id) on delete set null,
  like_count integer not null default 0,
  copy_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index trips_owner_idx on public.trips (owner_id);
create index trips_public_idx on public.trips (visibility, created_at desc) where visibility = 'public';

-- Co-planners. The owner is not listed here.
create table public.trip_members (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

-- Flights, hotels, transport and activities. Kind-specific fields live in `details`
-- (shape per kind is defined in src/lib/types.ts).
create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  day date not null,
  kind item_kind not null,
  title text not null,
  details jsonb not null default '{}'::jsonb,
  sort_time time,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index itinerary_items_trip_day_idx on public.itinerary_items (trip_id, day, sort_time);

create table public.trip_likes (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

-- ---------- Helpers ----------

create or replace function public.can_edit_trip(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and owner_id = auth.uid())
      or exists (select 1 from trip_members where trip_id = t and user_id = auth.uid());
$$;

create or replace function public.can_view_trip(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = t and visibility <> 'private') or public.can_edit_trip(t);
$$;

-- Free plan: 2 owned trips. Enforced in the database so the limit can't be bypassed from the client.
create or replace function public.enforce_trip_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  user_plan plan_id;
  owned integer;
begin
  select plan into user_plan from profiles where id = new.owner_id;
  if user_plan = 'free' then
    select count(*) into owned from trips where owner_id = new.owner_id;
    if owned >= 2 then
      raise exception 'PLAN_LIMIT: free plan allows 2 trips';
    end if;
  end if;
  return new;
end;
$$;
create trigger trips_enforce_limit before insert on public.trips
  for each row execute function public.enforce_trip_limit();

-- Create a profile when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)));
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row-level security ----------

alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.trip_likes enable row level security;

create policy "profiles are readable" on public.profiles for select using (true);
-- Plan changes come from the billing webhook (service role), not the client.
create policy "users update own profile" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and plan = (select plan from public.profiles where id = auth.uid()));

-- Checks the row's own columns first: a trip being inserted isn't yet visible to can_view_trip's lookup,
-- and insert ... returning needs this policy to pass.
create policy "view public, unlisted or own trips" on public.trips for select
  using (owner_id = auth.uid() or visibility <> 'private' or public.can_edit_trip(id));
create policy "create own trips" on public.trips for insert with check (owner_id = auth.uid());
create policy "planners update trips" on public.trips for update using (public.can_edit_trip(id));
create policy "owner deletes trip" on public.trips for delete using (owner_id = auth.uid());

create policy "planners see members" on public.trip_members for select using (public.can_view_trip(trip_id));
create policy "owner adds members" on public.trip_members for insert
  with check (exists (select 1 from public.trips where id = trip_id and owner_id = auth.uid()));
create policy "owner removes members, members can leave" on public.trip_members for delete
  using (user_id = auth.uid() or exists (select 1 from public.trips where id = trip_id and owner_id = auth.uid()));

create policy "view items of visible trips" on public.itinerary_items for select using (public.can_view_trip(trip_id));
create policy "planners add items" on public.itinerary_items for insert with check (public.can_edit_trip(trip_id));
create policy "planners edit items" on public.itinerary_items for update using (public.can_edit_trip(trip_id));
create policy "planners delete items" on public.itinerary_items for delete using (public.can_edit_trip(trip_id));

create policy "likes are readable" on public.trip_likes for select using (true);
create policy "like as yourself" on public.trip_likes for insert with check (user_id = auth.uid());
create policy "unlike as yourself" on public.trip_likes for delete using (user_id = auth.uid());
