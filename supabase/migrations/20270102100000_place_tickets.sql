-- Automatic ticket matches: catalog attractions matched to their Tiqets venue page, by a daily job.
--
-- place_tickets      one row per catalog thing to do the matcher has looked at (api/tiqets-match.ts, service role).
--                    `path` is the Tiqets venue page ("uss-midway-museum-tickets-l146278"), or null when there
--                    was no match. `checked_at` is when it was last looked at, so the oldest are checked first.
--                    Everyone can read the matches (they are public Tiqets pages); only the job writes.
-- ticket_match_due   the places the job should look at next: never checked first, then matches older than
--                    30 days (still selling?), then misses older than 60 days (Tiqets adds venues).
--
-- Hand-checked tickets in src/lib/ticket-catalog.ts and an admin's ✎ Tickets still come first in the app.
-- Needs places.sql. Safe to run more than once.

create table if not exists public.place_tickets (
  city_key text not null,
  slug text not null,
  path text check (path is null or path ~ '^[a-z0-9-]{3,200}-l[0-9]{3,10}$'),
  title text check (char_length(title) <= 200),
  -- Ticket options the venue page listed when last checked.
  products integer,
  matched_at timestamptz,
  checked_at timestamptz not null default now(),
  primary key (city_key, slug)
);

create index if not exists place_tickets_checked_idx on public.place_tickets (checked_at);

alter table public.place_tickets enable row level security;

drop policy if exists "place tickets read" on public.place_tickets;
create policy "place tickets read" on public.place_tickets for select to anon, authenticated using (path is not null);

revoke all on public.place_tickets from anon, authenticated;
grant select (city_key, slug, path, title) on public.place_tickets to anon, authenticated;
grant select, insert, update, delete on public.place_tickets to service_role;

create or replace function public.ticket_match_due(lim integer default 400)
returns table (city_key text, slug text, name text, location text, path text, checked_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.city_key, p.slug, p.name, p.location, t.path, t.checked_at
  from public.places p
  left join public.place_tickets t on t.city_key = p.city_key and t.slug = p.slug
  where p.category = 'activity'
    and (t.checked_at is null
      or (t.path is not null and t.checked_at < now() - interval '30 days')
      or (t.path is null and t.checked_at < now() - interval '60 days'))
  order by t.checked_at nulls first, p.fame desc nulls last
  limit least(greatest(lim, 1), 5000);
$$;

revoke all on function public.ticket_match_due(integer) from public, anon, authenticated;
grant execute on function public.ticket_match_due(integer) to service_role;
