-- Photo storage for trip covers and itinerary item photos.
-- Photos are public (anyone with the link can see them), like the trips they belong to.
-- Each person can only upload into, and delete from, their own folder: <user id>/...

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-photos', 'trip-photos', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload own trip photos" on storage.objects;
create policy "upload own trip photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "delete own trip photos" on storage.objects;
create policy "delete own trip photos" on storage.objects for delete to authenticated
  using (bucket_id = 'trip-photos' and (storage.foldername(name))[1] = auth.uid()::text);
