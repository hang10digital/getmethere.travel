-- File storage per trip, by the trip owner's plan (Mark, 2026-12-14):
-- Free 50 MB, Traveller 250 MB, Explorer 1 GB, Planner 2 GB. Keep in step with STORAGE_MB in src/lib/plans.ts.
-- Counts the real stored bytes in the trip-attachments bucket (the file is uploaded before its row is added,
-- so the new file is already counted). Over the cap, the row is refused and the app removes the upload.
-- Existing files are never removed. Admins and server runs (email import) are exempt.

create or replace function public.trip_storage_cap_mb(trip uuid) returns integer
language sql stable security definer set search_path = public as $$
  select case p.plan when 'traveller' then 250 when 'explorer' then 1024 when 'planner' then 2048 else 50 end
  from trips t join profiles p on p.id = t.owner_id
  where t.id = trip;
$$;
revoke all on function public.trip_storage_cap_mb(uuid) from public;
grant execute on function public.trip_storage_cap_mb(uuid) to authenticated;

-- Bytes stored for a trip right now (planners only see their own trips' numbers).
create or replace function public.trip_storage_used(trip uuid) returns bigint
language sql stable security definer set search_path = public, storage as $$
  select case when can_edit_trip(trip) then
    coalesce((select sum((o.metadata->>'size')::bigint) from storage.objects o
              where o.bucket_id = 'trip-attachments' and o.name like trip::text || '/%'), 0)
  else 0 end;
$$;
revoke all on function public.trip_storage_used(uuid) from public;
grant execute on function public.trip_storage_used(uuid) to authenticated;

create or replace function public.enforce_trip_storage() returns trigger
language plpgsql security definer set search_path = public, storage as $$
declare
  used bigint;
  cap integer;
begin
  if auth.uid() is null or exists (select 1 from admins a where a.user_id = auth.uid()) then
    return new;
  end if;
  cap := coalesce(trip_storage_cap_mb(new.trip_id), 50);
  select coalesce(sum((o.metadata->>'size')::bigint), 0) into used
    from storage.objects o
    where o.bucket_id = 'trip-attachments' and o.name like new.trip_id::text || '/%';
  if used > cap::bigint * 1024 * 1024 then
    raise exception 'STORAGE_LIMIT: This trip has used its % of file space. Remove a file, or the trip owner can upgrade for more room.',
      case when cap >= 1024 then (cap / 1024)::text || ' GB' else cap::text || ' MB' end;
  end if;
  return new;
end;
$$;

drop trigger if exists trip_storage_limit on public.item_attachments;
create trigger trip_storage_limit before insert on public.item_attachments
  for each row execute function public.enforce_trip_storage();

notify pgrst, 'reload schema';
