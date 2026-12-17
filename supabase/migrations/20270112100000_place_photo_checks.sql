-- Place photo checks: remember when each place was last looked up for a photo (2026-12-16).
--
-- Admin → Content → Place photos used to look up every place without a photo on each run, including the ones that
-- came back empty last time. Now each lookup is recorded, so the tool can split the work:
-- - Find photos for new places: places never looked up.
-- - Re-check places with no photo: looked up before and nothing found, oldest check first.
-- photo_checked_at is the last lookup (found or not), photo_checks how many lookups have been made.
-- Needs places.sql. Safe to run more than once.

alter table public.places
  add column if not exists photo_checked_at timestamptz,
  add column if not exists photo_checks integer not null default 0;

-- Places that already have a photo were looked up at some point: count them as checked once.
update public.places
   set photo_checked_at = coalesce(photo_checked_at, updated_at, created_at), photo_checks = greatest(photo_checks, 1)
 where photo_url is not null and photo_checked_at is null;

create index if not exists places_photo_checked on public.places (photo_checked_at) where photo_url is null;

-- Admin only: records a finished lookup for these places ("city_key/slug" keys), whether or not a photo was found.
create or replace function public.admin_note_photo_checks(p_keys text[])
returns integer
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.role() <> 'service_role' and not public.is_admin() then raise exception 'Admins only'; end if;
  if coalesce(array_length(p_keys, 1), 0) > 500 then raise exception 'At most 500 places at a time.'; end if;
  update public.places p
     set photo_checked_at = now(), photo_checks = p.photo_checks + 1
   where (p.city_key || '/' || p.slug) = any (p_keys);
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.admin_note_photo_checks(text[]) from public, anon;
grant execute on function public.admin_note_photo_checks(text[]) to authenticated, service_role;
