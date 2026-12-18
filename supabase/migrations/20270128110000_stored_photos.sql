-- Stored photos for everything shown without a photo of its own (2026-12-18).
--
-- Lounges, cities, neighbourhoods and places on cards used to look their photo up in each visitor's browser
-- (Wikipedia searches, stock photo searches) on every visit. Now the server (api/photos.ts) looks each one up
-- once and keeps the answer here: a real photo when one is found, else a stock photo of its kind (status
-- 'stock'), else nothing ('none'). Stock picks and nones are looked at again after 60 days, so a real photo
-- replaces them when one turns up. To change a photo by hand, update its row (status 'found' keeps it).
-- Only the server (service role) reads and writes it. Safe to run more than once.

create table if not exists public.stored_photos (
  id text primary key,          -- "place:san diego/balboa-park", "name:centurion lounge new york"
  url text,                     -- the image (hotlinked from Wikimedia, Flickr, Unsplash or Pexels)
  credit text,
  link text,
  alt text,                     -- alt text for the image
  status text not null default 'none' check (status in ('found', 'stock', 'none')),
  subject jsonb,                -- what was looked up (title, town, category, stock kind)
  checked_at timestamptz not null default now()
);

create index if not exists stored_photos_status_checked on public.stored_photos (status, checked_at);

alter table public.stored_photos enable row level security;
-- No policies: visitors can't read or write it directly; the server uses the service role.
revoke all on public.stored_photos from anon, authenticated;
