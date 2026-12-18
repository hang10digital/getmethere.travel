-- Stored stock photos (2026-12-18).
--
-- The stand-in photos on cards (lounges, stays, sights with no photo of their own) come from Unsplash
-- searches. Until now the answers were only kept in Vercel's cache, which every deploy empties, so when
-- Unsplash refused our calls (wrong key or its hourly limit) every stand-in went grey. This keeps each
-- search's answer (photo links, credits) here, so it survives deploys and outages. The images still load
-- from Unsplash's own servers, as Unsplash asks. Only the server (service role) reads and writes it.
-- To swap a search's photos later, update or delete its row: a deleted row is searched again.
-- Safe to run more than once.

create table if not exists public.stock_photos (
  query text primary key,            -- "airport lounge|30|generic"
  photos jsonb not null default '[]', -- [{url, credit, link, source}]
  source text,                        -- unsplash / pexels / mixed
  checked_at timestamptz not null default now()
);

alter table public.stock_photos enable row level security;
-- No policies: visitors can't read or write it; the server uses the service role.
revoke all on public.stock_photos from anon, authenticated;
