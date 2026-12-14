-- Pro travel planners (the Planner plan). Kept apart from business listings.
--   planner_profiles  a planner's business details: name, logo, contact, bio, specialties, destinations,
--                     and whether they're listed in "Find a travel planner" (/planners)
--   client_links      private links that open one trip for a client who has no account (/c/<code>)
--   client_feedback   👍/👎 and comments a client leaves through their link; the trip's planners read them
--   trips.is_template a trip kept as a starting point; use_template() copies it with new dates
--   trip cap          Planner plan: 1,000 owned trips (was 250)
-- Safe to run more than once.

-- 1. Planner profiles ---------------------------------------------------------------------------

create table if not exists public.planner_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  business_name text not null default '' check (char_length(business_name) <= 80),
  logo_url text check (char_length(logo_url) <= 600),
  tagline text check (char_length(tagline) <= 120),
  bio text check (char_length(bio) <= 1500),
  based_in text check (char_length(based_in) <= 80),
  specialties text[] not null default '{}' check (cardinality(specialties) <= 12),
  destinations text[] not null default '{}' check (cardinality(destinations) <= 20),
  website text check (char_length(website) <= 200),
  contact_email text check (char_length(contact_email) <= 200),
  phone text check (char_length(phone) <= 40),
  listed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.planner_profiles enable row level security;

-- Is this person on the Planner plan right now?
create or replace function public.is_pro_planner(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = u and plan = 'planner');
$$;
revoke all on function public.is_pro_planner(uuid) from public;
grant execute on function public.is_pro_planner(uuid) to anon, authenticated;

drop policy if exists "planner profiles: listed are public" on public.planner_profiles;
create policy "planner profiles: listed are public" on public.planner_profiles for select
  using (user_id = auth.uid() or public.is_admin() or (listed and public.is_pro_planner(user_id)));

drop policy if exists "planner profiles: own insert" on public.planner_profiles;
create policy "planner profiles: own insert" on public.planner_profiles for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "planner profiles: own update" on public.planner_profiles;
create policy "planner profiles: own update" on public.planner_profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "planner profiles: own delete" on public.planner_profiles;
create policy "planner profiles: own delete" on public.planner_profiles for delete to authenticated
  using (user_id = auth.uid());

grant select on public.planner_profiles to anon, authenticated;
grant insert, update, delete on public.planner_profiles to authenticated;

create or replace function public.touch_planner_profile() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists planner_profiles_touch on public.planner_profiles;
create trigger planner_profiles_touch before update on public.planner_profiles
  for each row execute function public.touch_planner_profile();

-- 2. Templates ------------------------------------------------------------------------------------

alter table public.trips add column if not exists is_template boolean not null default false;

-- Moves every date in an item's details by `shift` days (check-out / arrival, and connecting flights).
create or replace function public.shift_item_details(d jsonb, shift integer) returns jsonb
language plpgsql immutable as $$
declare
  legs jsonb;
begin
  if d is null or shift = 0 then return d; end if;
  if coalesce(d->>'endDay', '') ~ '^\d{4}-\d{2}-\d{2}$' then
    d := jsonb_set(d, '{endDay}', to_jsonb(to_char((d->>'endDay')::date + shift, 'YYYY-MM-DD')));
  end if;
  if jsonb_typeof(d->'legs') = 'array' then
    select coalesce(jsonb_agg(
             l
             || case when coalesce(l->>'day', '') ~ '^\d{4}-\d{2}-\d{2}$'
                     then jsonb_build_object('day', to_char((l->>'day')::date + shift, 'YYYY-MM-DD')) else '{}'::jsonb end
             || case when coalesce(l->>'endDay', '') ~ '^\d{4}-\d{2}-\d{2}$'
                     then jsonb_build_object('endDay', to_char((l->>'endDay')::date + shift, 'YYYY-MM-DD')) else '{}'::jsonb end
             order by n), '[]'::jsonb)
      into legs
      from jsonb_array_elements(d->'legs') with ordinality as x(l, n);
    d := jsonb_set(d, '{legs}', legs);
  end if;
  return d;
end;
$$;

-- A fresh trip from one of your templates: new name, every day moved so the trip starts on `start_on`
-- (null keeps the template's dates). Booking codes and "who's doing this" are left off: they belong to
-- the old trip's travellers.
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
         public.shift_item_details(details - 'confirmation' - 'who', shift), sort_time, auth.uid()
  from itinerary_items where trip_id = source;
  return new_id;
end;
$$;
revoke all on function public.use_template(uuid, text, date) from public;
grant execute on function public.use_template(uuid, text, date) to authenticated;

-- 3. Client links --------------------------------------------------------------------------------

create table if not exists public.client_links (
  code text primary key,
  trip_id uuid not null references public.trips(id) on delete cascade,
  client_name text not null default '' check (char_length(client_name) <= 80),
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  opened_at timestamptz,
  opens integer not null default 0
);
create index if not exists client_links_trip on public.client_links (trip_id);

alter table public.client_links enable row level security;

-- The trip's planners see and manage its client links. New links only come from make_client_link().
drop policy if exists "client links: trip planners read" on public.client_links;
create policy "client links: trip planners read" on public.client_links for select to authenticated
  using (public.can_edit_trip(trip_id));
drop policy if exists "client links: trip planners update" on public.client_links;
create policy "client links: trip planners update" on public.client_links for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
drop policy if exists "client links: trip planners delete" on public.client_links;
create policy "client links: trip planners delete" on public.client_links for delete to authenticated
  using (public.can_edit_trip(trip_id));
grant select, update, delete on public.client_links to authenticated;

create or replace function public.make_client_link(trip uuid, client text) returns text
language plpgsql security definer set search_path = public as $$
declare
  c text;
begin
  if not exists (select 1 from trips where id = trip and owner_id = auth.uid()) then
    raise exception 'Only the trip''s owner can make client links';
  end if;
  if not (public.is_pro_planner(auth.uid()) or public.is_admin()) then
    raise exception 'PRO_ONLY: Client links are part of the Planner plan';
  end if;
  if (select count(*) from client_links where trip_id = trip) >= 25 then
    raise exception 'A trip can have up to 25 client links';
  end if;
  c := substr(replace(gen_random_uuid()::text, '-', ''), 1, 14);
  insert into client_links (code, trip_id, client_name, created_by)
    values (c, trip, left(coalesce(trim(client), ''), 80), auth.uid());
  return c;
end;
$$;
revoke all on function public.make_client_link(uuid, text) from public;
grant execute on function public.make_client_link(uuid, text) to authenticated;

-- 4. Client feedback -----------------------------------------------------------------------------

create table if not exists public.client_feedback (
  id uuid primary key default gen_random_uuid(),
  link_code text not null references public.client_links(code) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  item_id uuid references public.itinerary_items(id) on delete cascade,
  vote smallint check (vote in (-1, 1)),
  comment text check (char_length(comment) <= 1000),
  author_name text check (char_length(author_name) <= 60),
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  check (vote is not null or coalesce(trim(comment), '') <> '')
);
create index if not exists client_feedback_trip on public.client_feedback (trip_id, created_at desc);
-- One vote per plan per link (comments are separate rows).
create unique index if not exists client_feedback_one_vote on public.client_feedback (link_code, item_id) where comment is null;

alter table public.client_feedback enable row level security;
drop policy if exists "client feedback: trip planners read" on public.client_feedback;
create policy "client feedback: trip planners read" on public.client_feedback for select to authenticated
  using (public.can_edit_trip(trip_id));
drop policy if exists "client feedback: trip planners update" on public.client_feedback;
create policy "client feedback: trip planners update" on public.client_feedback for update to authenticated
  using (public.can_edit_trip(trip_id)) with check (public.can_edit_trip(trip_id));
drop policy if exists "client feedback: trip planners delete" on public.client_feedback;
create policy "client feedback: trip planners delete" on public.client_feedback for delete to authenticated
  using (public.can_edit_trip(trip_id));
grant select, update, delete on public.client_feedback to authenticated;

-- Everything a client link shows, for anyone holding the code (no account). Counts the open.
-- Branding shows while the owner is on the Planner plan. Prices, files and chat are never included.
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
  update client_links set opens = opens + 1, opened_at = now() where client_links.code = l.code;
  pro := public.is_pro_planner(t.owner_id);
  return jsonb_build_object(
    'code', l.code,
    'client_name', l.client_name,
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
                                                              'created_at', f.created_at) order by f.created_at)
                          from client_feedback f where f.link_code = l.code), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.client_trip(text) from public;
grant execute on function public.client_trip(text) to anon, authenticated;

-- A client's 👍/👎 (vote 0 takes it back) or comment on one plan (item null = on the whole trip).
create or replace function public.client_feedback_add(code text, item uuid, vote integer, comment text, author text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  l client_links;
  new_id uuid;
  body text := nullif(trim(coalesce(comment, '')), '');
begin
  select * into l from client_links where client_links.code = client_feedback_add.code;
  if l.code is null or l.revoked_at is not null then raise exception 'This link has been switched off'; end if;
  if item is not null and not exists (select 1 from itinerary_items where id = item and trip_id = l.trip_id) then
    raise exception 'That plan is no longer on the trip';
  end if;
  if (select count(*) from client_feedback f where f.link_code = l.code and f.created_at > now() - interval '1 day') >= 300 then
    raise exception 'That''s a lot of feedback for one day. Try again tomorrow.';
  end if;
  if body is null then
    if item is null then raise exception 'Pick a plan to vote on'; end if;
    delete from client_feedback f where f.link_code = l.code and f.item_id = item and f.comment is null;
    if coalesce(vote, 0) = 0 then return null; end if;
    insert into client_feedback (link_code, trip_id, item_id, vote, author_name)
      values (l.code, l.trip_id, item, sign(vote)::smallint, left(nullif(trim(author), ''), 60))
      returning id into new_id;
  else
    insert into client_feedback (link_code, trip_id, item_id, comment, author_name)
      values (l.code, l.trip_id, item, left(body, 1000), left(nullif(trim(author), ''), 60))
      returning id into new_id;
  end if;
  return new_id;
end;
$$;
revoke all on function public.client_feedback_add(text, uuid, integer, text, text) from public;
grant execute on function public.client_feedback_add(text, uuid, integer, text, text) to anon, authenticated;

-- 5. Find a travel planner -----------------------------------------------------------------------

-- A listed planner's public page: profile, plus their public trips marked as templates (sample trips).
create or replace function public.planner_page(planner uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'profile', to_jsonb(pp) - 'listed',
    'name', p.name, 'avatar_url', p.avatar_url, 'username', p.username,
    'samples', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'cover_url', t.cover_url,
                                                             'cover_emoji', t.cover_emoji, 'start_date', t.start_date,
                                                             'end_date', t.end_date) order by t.created_at desc)
                         from trips t where t.owner_id = pp.user_id and t.is_template and t.visibility = 'public'
                           and t.hidden_at is null), '[]'::jsonb))
  from planner_profiles pp join profiles p on p.id = pp.user_id
  where pp.user_id = planner and pp.listed and p.plan = 'planner';
$$;
revoke all on function public.planner_page(uuid) from public;
grant execute on function public.planner_page(uuid) to anon, authenticated;

-- 6. Planner plan: up to 1,000 owned trips --------------------------------------------------------

create or replace function public.enforce_trip_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  user_plan plan_id;
  owned integer;
  cap integer;
begin
  if auth.uid() is null or exists (select 1 from admins a where a.user_id = new.owner_id) then
    return new;
  end if;
  select plan into user_plan from profiles where id = new.owner_id;
  cap := case when user_plan = 'free' then 50 when user_plan = 'planner' then 1000 else 250 end;
  select count(*) into owned from trips where owner_id = new.owner_id;
  if owned >= cap then
    raise exception 'PLAN_LIMIT: % plan allows % trips', user_plan, cap;
  end if;
  return new;
end;
$$;

notify pgrst, 'reload schema';
