-- Find a friend by their exact email (People page search, 2026-12-16).
--
-- find_person_by_email(p_email) returns the id of the traveller whose account email is EXACTLY this address,
-- or null. It never returns the email, and it is built so it can't be used to check which emails have accounts:
--   * signed-in people only, and exact full-address match only (no partial or wildcard matching);
--   * 15 lookups a day each (every call counts, found or not); the limit message tells them to use an invite link;
--   * people whose profile is Private are never found (same answer as "no account"), so a lookup can't tell
--     "private" from "not on Getmethere"; the app then offers "Invite them", the existing friend invite.
-- Safe to run more than once.

begin;

create table if not exists public.email_lookups (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  looked_at timestamptz not null default now()
);
create index if not exists email_lookups_user_time on public.email_lookups (user_id, looked_at desc);
alter table public.email_lookups enable row level security;
revoke all on public.email_lookups from public, anon, authenticated;

create or replace function public.find_person_by_email(p_email text) returns uuid
language plpgsql volatile security definer set search_path = public as $_$
declare
  me uuid := auth.uid();
  addr text := lower(trim(p_email));
  found uuid;
begin
  if me is null then raise exception 'Sign in first'; end if;
  if addr !~ '^\S+@\S+\.\S+$' or char_length(addr) > 320 then raise exception 'Enter the full email address'; end if;
  if (select count(*) from public.email_lookups where user_id = me and looked_at > now() - interval '1 day') >= 15 then
    raise exception 'You''ve looked up a lot of emails today. Send them your invite link instead, or try again tomorrow.';
  end if;
  insert into public.email_lookups (user_id) values (me);
  -- Keep the table small: nobody needs lookups older than a week.
  delete from public.email_lookups where user_id = me and looked_at < now() - interval '7 days';

  select u.id into found
    from auth.users u
    join public.profiles p on p.id = u.id
   where lower(u.email) = addr
     and u.id <> me
     and p.profile_visibility <> 'private'
     and coalesce(p.name, '') <> '';
  return found;
end;
$_$;
revoke all on function public.find_person_by_email(text) from public, anon;
grant execute on function public.find_person_by_email(text) to authenticated;

commit;
