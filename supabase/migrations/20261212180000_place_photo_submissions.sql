-- Photos people add to a place page: travellers who took them, or the place's owner or manager.
-- Each one waits for an admin to approve it; approving makes it the place's photo for everyone
-- (through admin_set_place_photo), with the credit the person gave. Safe to run more than once.

create table if not exists public.place_photo_submissions (
  id uuid primary key default gen_random_uuid(),
  city_key text not null check (char_length(city_key) <= 120),
  slug text not null check (char_length(slug) <= 200),
  place_name text not null check (char_length(place_name) between 1 and 200),
  category text check (char_length(category) <= 40),
  subtype text check (char_length(subtype) <= 40),
  location text check (char_length(location) <= 200),
  photo_url text not null check (photo_url ~ '^https://' and char_length(photo_url) <= 600),
  role text not null check (role in ('traveller', 'owner')),
  credit text check (char_length(credit) <= 120),
  submitted_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists place_photo_submissions_pending on public.place_photo_submissions (created_at) where status = 'pending';
create index if not exists place_photo_submissions_by on public.place_photo_submissions (submitted_by);

alter table public.place_photo_submissions enable row level security;

-- How many photos someone has waiting, for the limit below (security definer: counts past RLS).
create or replace function public.my_pending_place_photos() returns integer
  language sql stable security definer set search_path to 'public'
  as $$ select count(*)::int from place_photo_submissions where submitted_by = auth.uid() and status = 'pending' $$;

drop policy if exists "add own place photos" on public.place_photo_submissions;
create policy "add own place photos" on public.place_photo_submissions for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and status = 'pending'
    and reviewed_at is null
    -- Only photos this person uploaded to their own folder of our photo storage.
    and photo_url ~ ('/storage/v1/object/public/trip-photos/' || auth.uid()::text || '/')
    and not is_suspended(auth.uid())
    and my_pending_place_photos() < 20
  );

drop policy if exists "see own or all as admin" on public.place_photo_submissions;
create policy "see own or all as admin" on public.place_photo_submissions for select to authenticated
  using (submitted_by = auth.uid() or is_admin());

-- Admin: approve (the photo becomes the place's photo, credited) or reject a submission.
create or replace function public.admin_review_place_photo(submission uuid, approve boolean) returns void
  language plpgsql security definer set search_path to 'public'
  as $$
declare
  s place_photo_submissions;
  who text;
begin
  perform require_admin();
  select * into s from place_photo_submissions where id = submission;
  if not found then raise exception 'Photo not found'; end if;
  update place_photo_submissions set status = case when approve then 'approved' else 'rejected' end, reviewed_at = now() where id = submission;
  if approve then
    select nullif(trim(name), '') into who from profiles where id = s.submitted_by;
    perform admin_set_place_photo(s.city_key, s.slug, s.place_name, s.category, s.subtype, s.location, s.photo_url,
      coalesce(nullif(trim(s.credit), ''), who, case when s.role = 'owner' then s.place_name else 'a traveller' end), null);
  else
    perform log_admin('reject_place_photo', s.submitted_by, null, left(s.place_name, 200));
  end if;
end;
$$;

grant execute on function public.admin_review_place_photo(uuid, boolean) to authenticated;
grant execute on function public.my_pending_place_photos() to authenticated;
grant select, insert on public.place_photo_submissions to authenticated;
