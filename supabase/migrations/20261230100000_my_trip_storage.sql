-- File space used by your own trips, for Plan & billing (Mark, 2026-12-15).
-- trip_storage_used is internal since scraper-lockdown.sql, so the app can't call it. This returns the bytes stored
-- in Files for the trips you own, and nothing else. Safe to run twice.

create or replace function public.my_trip_storage(p_trips uuid[])
returns table (trip_id uuid, bytes bigint)
language sql stable security definer set search_path = public, storage as $$
  select t.id,
         coalesce((select sum((o.metadata->>'size')::bigint) from storage.objects o
                   where o.bucket_id = 'trip-attachments' and o.name like t.id::text || '/%'), 0)
    from trips t
   where t.id = any(p_trips[1:50]) and t.owner_id = auth.uid();
$$;
revoke all on function public.my_trip_storage(uuid[]) from public, anon;
grant execute on function public.my_trip_storage(uuid[]) to authenticated;

notify pgrst, 'reload schema';
