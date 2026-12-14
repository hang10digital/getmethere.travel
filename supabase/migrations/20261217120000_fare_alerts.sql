-- Fare alerts (Flights → Points and Deals → Create alert; Settings → Alerts at /alerts).
--
-- One row per saved search a traveller wants watched: kind 'points' (award seats) or 'cash' (cheap fares),
-- route or region, cabins, programs (or "programs I can book from my Wallet"), max points / max price,
-- nonstop, months, seats needed. Private: each person sees and changes only their own.
--
-- Jetsetter and Professional ('planner') only, plus admins; up to 25 alerts each. Keep in step with
-- ALERT_PLANS and MAX_ALERTS in src/lib/plans.ts.
--
-- Nothing sends yet. A matcher (server job, service role) will fill last_checked_at and last_sent_at once a
-- live award feed is connected; it can read every row because the service role skips RLS.
--
-- Safe to run more than once.

create table if not exists public.fare_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('points', 'cash')),
  from_place text check (char_length(from_place) <= 80),
  to_place text check (char_length(to_place) <= 80),
  cabins text[] not null default '{}' check (cabins <@ array['Economy', 'Premium economy', 'Business', 'First']),
  programs text[] not null default '{}' check (cardinality(programs) <= 30),
  only_mine boolean not null default false,
  max_points integer check (max_points is null or max_points between 1 and 2000000),
  max_price integer check (max_price is null or max_price between 1 and 100000),
  nonstop boolean not null default false,
  months text[] not null default '{}' check (cardinality(months) <= 12),
  seats smallint not null default 1 check (seats between 1 and 9),
  paused boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_checked_at timestamptz,
  last_sent_at timestamptz
);

create index if not exists fare_alerts_user_idx on public.fare_alerts (user_id, created_at desc);
-- For the matcher: live alerts of one kind, the ones checked longest ago first.
create index if not exists fare_alerts_live_idx on public.fare_alerts (kind, last_checked_at nulls first) where not paused;

alter table public.fare_alerts enable row level security;

drop policy if exists "fare_alerts own read" on public.fare_alerts;
create policy "fare_alerts own read" on public.fare_alerts for select to authenticated using (user_id = auth.uid());
drop policy if exists "fare_alerts own insert" on public.fare_alerts;
create policy "fare_alerts own insert" on public.fare_alerts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "fare_alerts own update" on public.fare_alerts;
create policy "fare_alerts own update" on public.fare_alerts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "fare_alerts own delete" on public.fare_alerts;
create policy "fare_alerts own delete" on public.fare_alerts for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.fare_alerts to authenticated;

-- Who may add alerts, and how many. Updates (pause, edit) are always allowed, so someone who drops to a
-- lower plan can still pause or delete what they made.
create or replace function public.enforce_fare_alerts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if; -- server jobs
  if exists (select 1 from admins a where a.user_id = auth.uid()) then return new; end if;
  if not exists (select 1 from profiles p where p.id = new.user_id and p.plan::text in ('jetsetter', 'planner')) then
    raise exception 'ALERTS: Fare alerts come with the Jetsetter plan.';
  end if;
  if (select count(*) from fare_alerts where user_id = new.user_id) >= 25 then
    raise exception 'ALERTS: You can keep up to 25 alerts. Delete one to add another.';
  end if;
  return new;
end;
$$;

drop trigger if exists fare_alerts_enforce on public.fare_alerts;
create trigger fare_alerts_enforce before insert on public.fare_alerts for each row execute function public.enforce_fare_alerts();

notify pgrst, 'reload schema';
