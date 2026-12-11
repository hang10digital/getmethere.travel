-- Getmethere.travel: let admins edit site content (lounges first, then more) and override place photos.
-- Paste into the Supabase SQL Editor and click Run. Safe to run more than once.
-- Run AFTER admin.sql. The place photo part also needs places.sql and place-photos.sql; it is skipped
-- if those haven't been run yet (run this file again afterwards).
--
-- How it works
-- * The built-in content (lounges, and later cards, deals and city picks) stays in the app's code as the
--   starting point. public.site_content holds an admin's changes on top of it: one row per edited thing,
--   e.g. kind 'lounge', key 'san-chase-sapphire-lounge-by-the-club-terminal-2', data {"photo_url": ...}.
--   Rows with data.added = true are new things that aren't in the code at all.
-- * Everyone can read it. Only admins can change it, through admin_save_content / admin_delete_content,
--   which check is_admin() and write to admin_log, like the rest of the admin area.
-- * Photos admins upload go in the public 'site-content' storage bucket; only admins can write there.

-- 1. Content edits.
create table if not exists public.site_content (
  kind text not null check (kind ~ '^[a-z-]{2,30}$'),
  key text not null check (char_length(key) between 1 and 200),
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) <= 20000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (kind, key)
);

alter table public.site_content enable row level security;
drop policy if exists "anyone reads site content" on public.site_content;
create policy "anyone reads site content" on public.site_content for select to anon, authenticated using (true);
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;

create or replace function public.admin_save_content(p_kind text, p_key text, p_data jsonb, p_label text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  insert into site_content (kind, key, data, updated_at, updated_by)
  values (p_kind, p_key, coalesce(p_data, '{}'::jsonb), now(), auth.uid())
  on conflict (kind, key) do update set data = excluded.data, updated_at = now(), updated_by = auth.uid();
  perform log_admin('edit_' || p_kind, null, null, left(coalesce(p_label, p_key), 200));
end;
$$;

create or replace function public.admin_delete_content(p_kind text, p_key text, p_label text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  delete from site_content where kind = p_kind and key = p_key;
  perform log_admin('reset_' || p_kind, null, null, left(coalesce(p_label, p_key), 200));
end;
$$;

revoke all on function public.admin_save_content(text, text, jsonb, text), public.admin_delete_content(text, text, text) from public, anon;
grant execute on function public.admin_save_content(text, text, jsonb, text), public.admin_delete_content(text, text, text) to authenticated;

-- 2. Photo storage for admins: public to read, admins only to write. 10 MB, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-content', 'site-content', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins upload site photos" on storage.objects;
create policy "admins upload site photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-content' and public.is_admin());
drop policy if exists "admins update site photos" on storage.objects;
create policy "admins update site photos" on storage.objects for update to authenticated
  using (bucket_id = 'site-content' and public.is_admin());
drop policy if exists "admins delete site photos" on storage.objects;
create policy "admins delete site photos" on storage.objects for delete to authenticated
  using (bucket_id = 'site-content' and public.is_admin());

-- 3. Place photo override. Travellers' browsers may only fill an empty photo with a Wikimedia image
-- (set_place_photo); an admin can set any https photo, replace one, or clear it so it's looked up again.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'places' and column_name = 'photo_url') then
    alter table public.places drop constraint if exists places_photo_url_check;
    alter table public.places add constraint places_photo_url_check check (photo_url ~ '^https://' and char_length(photo_url) <= 600);
    alter table public.places drop constraint if exists places_photo_link_check;
    alter table public.places add constraint places_photo_link_check check (photo_link ~ '^https://' and char_length(photo_link) <= 600);
  else
    raise notice 'Skipped the place photo part: run places.sql and place-photos.sql, then this file again.';
  end if;
end;
$$;

create or replace function public.admin_set_place_photo(
  p_city_key text, p_slug text, p_name text, p_category text, p_subtype text, p_location text,
  p_photo_url text, p_photo_credit text default null, p_photo_link text default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  if p_photo_url is not null and p_photo_url !~ '^https://' then
    raise exception 'Photos must be https links.';
  end if;
  insert into places (city_key, slug, name, category, subtype, location, photo_url, photo_credit, photo_link)
  values (p_city_key, p_slug, trim(p_name), p_category, nullif(p_subtype, ''), nullif(trim(p_location), ''),
          p_photo_url, left(nullif(p_photo_credit, ''), 200), nullif(p_photo_link, ''))
  on conflict (city_key, slug) do update
    set photo_url = excluded.photo_url, photo_credit = excluded.photo_credit, photo_link = excluded.photo_link, updated_at = now();
  perform log_admin(case when p_photo_url is null then 'reset_place_photo' else 'edit_place_photo' end, null, null, left(trim(p_name), 200));
end;
$$;

revoke all on function public.admin_set_place_photo(text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.admin_set_place_photo(text, text, text, text, text, text, text, text, text) to authenticated;

select (select count(*) from public.site_content) as content_edits,
       exists (select 1 from storage.buckets where id = 'site-content') as photo_bucket_ready;
