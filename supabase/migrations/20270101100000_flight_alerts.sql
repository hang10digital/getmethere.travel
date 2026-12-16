-- Travel-day flight alerts (Mark, 2026-12-16): live flight status, gate and delay alerts, a check-in reminder,
-- a "leave now" alert, web push, and sharing your flights with family.
--
-- flight_watches          one row per real flight on a day (flight number + local departure day + from airport),
--                         shared by everyone on it. Holds the latest live status from AeroDataBox and which alerts
--                         went out. Server only: api/flight-watch.ts reads and writes it as the service role, and
--                         people on a trip read it through trip_flight_status().
-- flight_watch_people     who gets live updates for a watch. Decided once per person per flight: the plan's free
--                         flights this month, then Travel credits (usage_allow, kind 'flight_watch'). Server only.
-- flight_alert_settings   each traveller's switches (all on by default) and how long they take to get to the airport.
-- push_subscriptions      browsers that said yes to notifications (web push). Own rows only.
-- travel_followers        people who get your flight updates: travel friends (🔔 + push) or family by email
--                         (they confirm from an email first). At most 10. Own rows only; the server sends.
-- flight_watch_key        a random key the scheduled job sends, so only it can start a check run.
--
-- A check run every 10 minutes: Vercel's Hobby plan only allows daily crons, so Supabase's own scheduler (pg_cron +
-- pg_net) calls https://getmethere.travel/api/flight-watch. Paid calls happen only for flights leaving in the next
-- day or so, about 7 calls per flight (see api/flight-watch.ts).
--
-- Needs notifications.sql, usage-allowance.sql and travel-friends.sql first. Safe to run more than once.

-- 1. Live status ------------------------------------------------------------------------------------------

create table if not exists public.flight_watches (
  id uuid primary key default gen_random_uuid(),
  -- "UA123|2027-01-15|SAN"
  key text not null unique check (char_length(key) <= 40),
  flight_number text not null check (char_length(flight_number) <= 10),
  depart_day date not null,
  from_code text not null check (char_length(from_code) = 3),
  to_code text check (char_length(to_code) = 3),
  -- From the itinerary at first, then from the live data.
  sched_dep timestamptz,
  sched_arr timestamptz,
  -- status, gate, terminal, revisedDep, revisedArr, delay, belt… (FlightLive in src/lib/flight-status.ts)
  live jsonb not null default '{}'::jsonb check (pg_column_size(live) < 4000),
  -- Which alerts went out: {"gate": "B12", "delay": 45, "cancelled": true, "landed": true…}
  sent jsonb not null default '{}'::jsonb check (pg_column_size(sent) < 2000),
  checks int not null default 0,
  checked_at timestamptz,
  next_check_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists flight_watches_due_idx on public.flight_watches (next_check_at) where next_check_at is not null;
create index if not exists flight_watches_day_idx on public.flight_watches (depart_day);
alter table public.flight_watches enable row level security;

create table if not exists public.flight_watch_people (
  watch_id uuid not null references public.flight_watches (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- false = no free flights or credits left this month: only the check-in and leave reminders.
  live boolean not null,
  via text,
  created_at timestamptz not null default now(),
  primary key (watch_id, user_id)
);
alter table public.flight_watch_people enable row level security;

-- Old flights go after a week.
create or replace function public.prune_flight_watches() returns integer
language plpgsql security definer set search_path = public as $$
declare
  n integer;
begin
  delete from flight_watches where depart_day < (now() at time zone 'utc')::date - 7;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.prune_flight_watches() from public, anon, authenticated;

-- 2. Settings ---------------------------------------------------------------------------------------------

create table if not exists public.flight_alert_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  enabled boolean not null default true,
  checkin boolean not null default true,
  leave boolean not null default true,
  gate boolean not null default true,
  delay boolean not null default true,
  email boolean not null default true,
  push boolean not null default true,
  -- Minutes from where you are to the airport, for "leave now".
  leave_minutes int not null default 45 check (leave_minutes between 0 and 240),
  updated_at timestamptz not null default now()
);
alter table public.flight_alert_settings enable row level security;
drop policy if exists "flight settings own" on public.flight_alert_settings;
create policy "flight settings own" on public.flight_alert_settings for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.flight_alert_settings to authenticated;

-- 3. Web push ---------------------------------------------------------------------------------------------

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  device text check (char_length(device) <= 120),
  created_at timestamptz not null default now(),
  last_ok_at timestamptz
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push own" on public.push_subscriptions;
create policy "push own" on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- A few browsers each is plenty.
create or replace function public.push_subscriptions_cap() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from push_subscriptions where user_id = new.user_id) >= 10 then
    delete from push_subscriptions where id = (
      select id from push_subscriptions where user_id = new.user_id order by coalesce(last_ok_at, created_at) asc limit 1);
  end if;
  return new;
end;
$$;
drop trigger if exists push_subscriptions_cap on public.push_subscriptions;
create trigger push_subscriptions_cap before insert on public.push_subscriptions for each row execute function public.push_subscriptions_cap();

-- 4. Sharing your flights ---------------------------------------------------------------------------------

create table if not exists public.travel_followers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- A travel friend…
  follower_id uuid references auth.users (id) on delete cascade,
  -- …or someone by email (family without an account).
  email text check (email is null or (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  name text check (char_length(name) <= 60),
  -- Their own link: /follow/<token> shows your flights, and confirms or stops the emails.
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  -- pending = email not confirmed yet; on; off = they said stop.
  status text not null default 'pending' check (status in ('pending', 'on', 'off')),
  invited_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((follower_id is null) <> (email is null)),
  unique (user_id, follower_id),
  unique (user_id, email)
);
alter table public.travel_followers enable row level security;
drop policy if exists "followers own read" on public.travel_followers;
create policy "followers own read" on public.travel_followers for select to authenticated
  using (user_id = auth.uid() or follower_id = auth.uid());
drop policy if exists "followers own add" on public.travel_followers;
create policy "followers own add" on public.travel_followers for insert to authenticated with check (user_id = auth.uid());
-- The traveller removes anyone; a friend can stop following.
drop policy if exists "followers own delete" on public.travel_followers;
create policy "followers own delete" on public.travel_followers for delete to authenticated
  using (user_id = auth.uid() or follower_id = auth.uid());
grant select, insert, delete on public.travel_followers to authenticated;

create or replace function public.travel_followers_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from travel_followers where user_id = new.user_id) >= 10 then
    raise exception 'You can share your flights with up to 10 people.';
  end if;
  new.email := lower(btrim(new.email));
  new.name := nullif(btrim(new.name), '');
  new.invited_at := null;
  new.confirmed_at := null;
  if new.follower_id is not null then
    if new.follower_id = new.user_id then raise exception 'That''s you.'; end if;
    if not exists (
      select 1 from friendships f where f.status = 'accepted'
        and ((f.requester_id = new.user_id and f.addressee_id = new.follower_id) or (f.requester_id = new.follower_id and f.addressee_id = new.user_id))
    ) then
      raise exception 'Only travel friends can follow your flights in the app. Add them by email instead.';
    end if;
    -- Friends already know you: no confirming needed, and they can stop any time.
    new.status := 'on';
    new.confirmed_at := now();
  else
    -- Email followers start pending until they say yes from the email (api/flight-watch.ts sends it).
    new.status := 'pending';
  end if;
  return new;
end;
$$;
drop trigger if exists travel_followers_check on public.travel_followers;
create trigger travel_followers_check before insert on public.travel_followers for each row execute function public.travel_followers_check();

-- A friend hears about it in their 🔔.
create or replace function public.notify_travel_follower() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.follower_id is not null then
    perform notify(new.follower_id, 'flight_share',
      coalesce(short_name(new.user_id), 'A travel friend') || ' is sharing flight updates with you',
      'You''ll hear when their flights take off, land, or are delayed or cancelled.',
      '/alerts#following', 'flight_share:' || new.id::text, new.user_id, '{}'::jsonb);
  end if;
  return new;
end;
$$;
drop trigger if exists travel_followers_notify on public.travel_followers;
create trigger travel_followers_notify after insert on public.travel_followers for each row execute function public.notify_travel_follower();

-- 5. Who's on which flight --------------------------------------------------------------------------------

-- Flights (by itinerary item) leaving between two days, with each person on them: the owner and everyone going,
-- less anyone the plan leaves out (details.who). Sample travellers (…@*.getmethere.travel) are skipped so their
-- made-up trips never cost a paid call. Optionally for one person (their follow page).
create or replace function public.flight_watch_candidates(p_from date, p_to date, p_user uuid default null)
returns table (item_id uuid, trip_id uuid, trip_title text, day date, sort_time time, title text, details jsonb, user_id uuid)
language sql stable security definer set search_path = public as $$
  with flights as (
    select i.id, i.trip_id, t.title as trip_title, i.day, i.sort_time, i.title, i.details, t.owner_id
      from itinerary_items i join trips t on t.id = i.trip_id
     where i.category = 'travel' and i.subtype = 'flight'
       and i.day between p_from and p_to
       and (coalesce(i.details->>'flightNumber', '') <> '' or jsonb_array_length(coalesce(i.details->'legs', '[]'::jsonb)) > 1)
       and coalesce((i.details->>'flightTbd')::boolean, false) = false
  ),
  people as (
    select f.id as item_id, f.owner_id as user_id from flights f
    union
    select f.id, m.user_id from flights f join trip_members m on m.trip_id = f.trip_id where m.rsvp = 'going'
  )
  select f.id, f.trip_id, f.trip_title, f.day, f.sort_time, f.title, f.details, p.user_id
    from flights f
    join people p on p.item_id = f.id
    join auth.users u on u.id = p.user_id
   where (p_user is null or p.user_id = p_user)
     and u.email not like '%@%.getmethere.travel'
     and (jsonb_array_length(coalesce(f.details->'who', '[]'::jsonb)) = 0 or f.details->'who' ? p.user_id::text);
$$;
revoke all on function public.flight_watch_candidates(date, date, uuid) from public, anon, authenticated;

-- Live status for the flights on a trip, for people on it (not the public: where someone is is private).
create or replace function public.trip_flight_status(p_trip uuid)
returns table (key text, flight_number text, depart_day date, from_code text, to_code text, live jsonb, checked_at timestamptz)
language sql stable security definer set search_path = public as $$
  select w.key, w.flight_number, w.depart_day, w.from_code, w.to_code, w.live, w.checked_at
    from flight_watches w
   where public.is_trip_member(p_trip)
     and w.depart_day between (now() at time zone 'utc')::date - 2 and (now() at time zone 'utc')::date + 3
     and exists (
       select 1 from itinerary_items i
        where i.trip_id = p_trip and i.category = 'travel' and i.subtype = 'flight'
          and i.day between w.depart_day - 1 and w.depart_day + 1
          and (upper(replace(coalesce(i.details->>'flightNumber', ''), ' ', '')) = w.flight_number
               or exists (select 1 from jsonb_array_elements(coalesce(i.details->'legs', '[]'::jsonb)) l
                           where upper(replace(coalesce(l->>'flightNumber', ''), ' ', '')) = w.flight_number))
     );
$$;
revoke all on function public.trip_flight_status(uuid) from public, anon;
grant execute on function public.trip_flight_status(uuid) to authenticated;

-- 6. The scheduled run ------------------------------------------------------------------------------------

create table if not exists public.flight_watch_key (
  id int primary key default 1 check (id = 1),
  key text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  last_run_at timestamptz
);
alter table public.flight_watch_key enable row level security;
insert into public.flight_watch_key (id) values (1) on conflict (id) do nothing;

-- Server access (this Supabase project doesn't grant new tables to the service role by itself).
grant select, insert, update, delete on public.flight_watches to service_role;
grant select, insert, update, delete on public.flight_watch_people to service_role;
grant select, insert, update, delete on public.flight_alert_settings to service_role;
grant select, insert, update, delete on public.push_subscriptions to service_role;
grant select, insert, update, delete on public.travel_followers to service_role;
grant select, update on public.flight_watch_key to service_role;
grant select, insert, update, delete on public.notifications to service_role;
grant select on public.profiles to service_role;
grant select on public.admins to service_role;
grant execute on function public.flight_watch_candidates(date, date, uuid) to service_role;
grant execute on function public.prune_flight_watches() to service_role;
grant execute on function public.usage_allow(uuid, text, int, int, text) to service_role;

-- Every 10 minutes, Supabase calls the check run (pg_cron schedules, pg_net makes the web call).
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
begin
  perform cron.unschedule('flight-watch') where exists (select 1 from cron.job where jobname = 'flight-watch');
  perform cron.schedule(
    'flight-watch',
    '*/10 * * * *',
    $job$
      select net.http_get(
        url := 'https://getmethere.travel/api/flight-watch',
        headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
        timeout_milliseconds := 60000
      );
    $job$
  );
end;
$$;

notify pgrst, 'reload schema';
