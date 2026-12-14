-- Getmethere.travel: extra email addresses people can forward bookings from. Paste into Supabase SQL Editor and click Run.
-- Safe to run more than once. Run after email-import.sql.
--
-- Email import only reads mail from someone's own email. Besides their sign-in email, each traveller can add
-- up to 2 more (work, personal), each confirmed with a 6-digit code we email to it (api/sender-email.ts).
-- A confirmed address belongs to one account only.

begin;

create table if not exists public.account_emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  verified_at timestamptz,
  -- The pending code, hashed (sha256 hex), when it stops working, and how many wrong tries so far.
  code_hash text,
  code_expires timestamptz,
  code_sent_at timestamptz,
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, email)
);
create unique index if not exists account_emails_verified_once on public.account_emails (email) where verified_at is not null;

alter table public.account_emails enable row level security;
revoke all on public.account_emails from anon, authenticated;
-- People see and remove their own addresses; codes never leave the database.
grant select (id, email, verified_at, created_at) on public.account_emails to authenticated;
grant delete on public.account_emails to authenticated;
grant select, insert, update, delete on public.account_emails to service_role;

drop policy if exists "own sender emails" on public.account_emails;
create policy "own sender emails" on public.account_emails for select to authenticated using (user_id = auth.uid());
drop policy if exists "remove own sender emails" on public.account_emails;
create policy "remove own sender emails" on public.account_emails for delete to authenticated using (user_id = auth.uid());

-- Starts (or restarts) confirming an address: returns a fresh 6-digit code for the webhook to email.
-- Service role only (api/sender-email.ts, which checks who's signed in). Raises a friendly message when it can't.
create or replace function public.account_email_start(p_user uuid, p_email text)
returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  e text := lower(trim(p_email));
  -- gen_random_uuid() is cryptographically random; 32 bits of it make the 6 digits.
  code text := lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint) % 1000000)::text, 6, '0');
  rec account_emails;
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'That doesn''t look like an email address.'; end if;
  if exists (select 1 from auth.users u where u.id = p_user and lower(u.email) = e) then
    raise exception 'That''s already your sign-in email, so it works already.';
  end if;
  if exists (select 1 from account_emails a where a.email = e and a.verified_at is not null) then
    raise exception 'That email is already added to an account.';
  end if;
  select * into rec from account_emails a where a.user_id = p_user and a.email = e;
  if rec.id is null then
    if (select count(*) from account_emails a where a.user_id = p_user) >= 2 then
      raise exception 'You can add up to 2 extra emails. Remove one first.';
    end if;
  elsif rec.code_sent_at > now() - interval '60 seconds' then
    raise exception 'We just sent a code. Wait a minute before asking for another.';
  end if;
  insert into account_emails (user_id, email, code_hash, code_expires, code_sent_at, attempts)
  values (p_user, e, encode(sha256(convert_to(code, 'UTF8')), 'hex'), now() + interval '30 minutes', now(), 0)
  on conflict (user_id, email) do update
    set code_hash = excluded.code_hash, code_expires = excluded.code_expires, code_sent_at = excluded.code_sent_at,
        attempts = 0, verified_at = null;
  return code;
end $$;
revoke all on function public.account_email_start(uuid, text) from public, anon, authenticated;
grant execute on function public.account_email_start(uuid, text) to service_role;

-- The signed-in traveller confirms an address with the code from the email. 5 tries per code, 30 minutes.
create or replace function public.account_email_verify(p_email text, p_code text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  e text := lower(trim(p_email));
  rec account_emails;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into rec from account_emails a where a.user_id = me and a.email = e for update;
  if rec.id is null then raise exception 'Add the email first.'; end if;
  if rec.verified_at is not null then return true; end if;
  if rec.code_hash is null or rec.code_expires < now() or rec.attempts >= 5 then
    raise exception 'That code has expired. Send a new one.';
  end if;
  if rec.code_hash <> encode(sha256(convert_to(trim(coalesce(p_code, '')), 'UTF8')), 'hex') then
    update account_emails set attempts = attempts + 1 where id = rec.id;
    return false;
  end if;
  if exists (select 1 from account_emails a where a.email = e and a.verified_at is not null and a.id <> rec.id) then
    raise exception 'That email is already added to another account.';
  end if;
  update account_emails set verified_at = now(), code_hash = null, code_expires = null, attempts = 0 where id = rec.id;
  return true;
end $$;
revoke all on function public.account_email_verify(text, text) from public, anon;
grant execute on function public.account_email_verify(text, text) to authenticated;

-- Email import: the sender is someone's verified sign-in email, or one of their confirmed extra emails.
create or replace function public.email_import_sender(p_from text)
returns table (user_id uuid, plan text)
language sql stable security definer set search_path = public, auth as $$
  select id, plan from (
    select u.id, coalesce(p.plan::text, 'free') as plan, 0 as rank
      from auth.users u join public.profiles p on p.id = u.id
     where lower(u.email) = lower(trim(p_from)) and u.email_confirmed_at is not null
    union all
    select a.user_id, coalesce(p.plan::text, 'free'), 1
      from public.account_emails a join public.profiles p on p.id = a.user_id
     where a.email = lower(trim(p_from)) and a.verified_at is not null
  ) s
  order by rank
  limit 1
$$;
revoke all on function public.email_import_sender(text) from public, anon, authenticated;
grant execute on function public.email_import_sender(text) to service_role;

commit;
