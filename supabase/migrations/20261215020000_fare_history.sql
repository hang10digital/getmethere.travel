-- Fare history: remember the fares /api/fares already fetches, so small airports get a "usual price".
--
-- The "-X%" badge on flight deals compares a fare with the route's usual price. Aviasales only gives us enough
-- samples for big airports (8+ per route), so small ones like SBA never show it. api/fares.ts now saves each
-- round-trip fare it sees here (one row per route, departure date and day seen), and when Aviasales doesn't
-- have enough samples it uses the median of its own history: 8+ fares seen on 3+ different days in the last
-- 180 days. Over time the small airports fill in.
--
-- Only the server (service key) can read or write this table; app users can't. Nothing personal is stored.
-- Safe to run more than once.

create table if not exists public.fare_history (
  origin text not null check (origin ~ '^[A-Z]{3}$'),
  destination text not null check (destination ~ '^[A-Z]{3}$'),
  depart date not null,
  seen_on date not null default current_date,
  price numeric not null check (price > 0 and price < 100000),
  primary key (origin, destination, depart, seen_on)
);

create index if not exists fare_history_route on public.fare_history (origin, seen_on desc);

alter table public.fare_history enable row level security;
-- No policies: only the service role (which bypasses row level security) can use it.
