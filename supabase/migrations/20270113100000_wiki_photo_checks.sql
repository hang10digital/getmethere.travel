-- Wikipedia photo checks: remember when each place was last checked for its own Wikipedia article's photo (2026-12-16).
--
-- Admin → Content → Place photos → "Use Wikipedia photos" looked up the same places on every run, even ones whose own
-- article has no photo (or that have no article). Now each finished check is recorded, so the tool splits the work:
-- - Use Wikipedia photos for new places: places never checked this way.
-- - Re-check Wikipedia: checked before with nothing better found, oldest check first.
-- wiki_checked_at is the last check, wiki_checks how many have been made. Same idea as place-photo-checks.sql.
-- Needs places.sql. Safe to run more than once.

alter table public.places
  add column if not exists wiki_checked_at timestamptz,
  add column if not exists wiki_checks integer not null default 0;

create index if not exists places_wiki_checked on public.places (wiki_checked_at) where photo_url is not null;

-- Admin only: records a finished Wikipedia check for these places ("city_key/slug" keys), whether or not a photo was swapped in.
create or replace function public.admin_note_wiki_checks(p_keys text[])
returns integer
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.role() <> 'service_role' and not public.is_admin() then raise exception 'Admins only'; end if;
  if coalesce(array_length(p_keys, 1), 0) > 500 then raise exception 'At most 500 places at a time.'; end if;
  update public.places p
     set wiki_checked_at = now(), wiki_checks = p.wiki_checks + 1
   where (p.city_key || '/' || p.slug) = any (p_keys);
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.admin_note_wiki_checks(text[]) from public, anon;
grant execute on function public.admin_note_wiki_checks(text[]) to authenticated, service_role;
