-- Getmethere.travel: tickets and files on itinerary items. Paste into Supabase SQL Editor and click Run.
-- Safe to run more than once.
--
-- Boarding passes, hotel confirmations, tickets: PDFs and photos attached to an itinerary item.
-- They are PRIVATE to the people planning the trip (the owner and co-planners), even when the trip
-- itself is public or shared by link. Viewers of a public trip, and copies of it, never see them.
--
-- Files live in a private storage bucket, `trip-attachments`, under <trip id>/<item id>/<file>.
-- The app shows them through short-lived signed links, never public URLs.

begin;

-- 1. Private storage bucket. 10 MB per file; PDFs and common photo formats.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-attachments', 'trip-attachments', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- The trip a stored file belongs to: the first folder of its path. Null for anything else.
create or replace function public.attachment_trip_id(path text) returns uuid
language plpgsql immutable as $$
begin
  return split_part(path, '/', 1)::uuid;
exception when others then
  return null;
end;
$$;

-- Only the trip's planners can read, upload or delete its files.
drop policy if exists "planners read trip attachments" on storage.objects;
create policy "planners read trip attachments" on storage.objects for select to authenticated
  using (bucket_id = 'trip-attachments' and public.can_edit_trip(public.attachment_trip_id(name)));

drop policy if exists "planners upload trip attachments" on storage.objects;
create policy "planners upload trip attachments" on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-attachments' and public.can_edit_trip(public.attachment_trip_id(name)));

drop policy if exists "planners delete trip attachments" on storage.objects;
create policy "planners delete trip attachments" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-attachments' and public.can_edit_trip(public.attachment_trip_id(name)));

-- 2. Which files belong to which item. Deleting an item or trip removes its rows
--    (the app also removes the stored files first).
create table if not exists public.item_attachments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  item_id uuid not null references public.itinerary_items (id) on delete cascade,
  path text not null unique,
  name text not null,
  mime_type text not null,
  size_bytes integer,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists item_attachments_trip_idx on public.item_attachments (trip_id);

alter table public.item_attachments enable row level security;
revoke all on public.item_attachments from anon;
-- Newer Supabase projects don't grant table access to the API roles automatically.
grant select, insert, delete on public.item_attachments to authenticated;
grant execute on function public.attachment_trip_id(text) to authenticated;

drop policy if exists "planners see attachments" on public.item_attachments;
create policy "planners see attachments" on public.item_attachments for select to authenticated
  using (public.can_edit_trip(trip_id));

drop policy if exists "planners add attachments" on public.item_attachments;
create policy "planners add attachments" on public.item_attachments for insert to authenticated
  with check (
    public.can_edit_trip(trip_id)
    and public.attachment_trip_id(path) = trip_id
    and exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = item_attachments.trip_id)
  );

drop policy if exists "planners remove attachments" on public.item_attachments;
create policy "planners remove attachments" on public.item_attachments for delete to authenticated
  using (public.can_edit_trip(trip_id));

-- 3. Live updates, so co-planners see a new ticket as soon as it's added.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'item_attachments') then
    alter publication supabase_realtime add table public.item_attachments;
  end if;
end $$;

commit;
