-- One account per inbox: mark+1@example.com and mark+5@example.com can't make extra accounts (2026-12-15).
--
-- Rather than refusing every "+" (some people really do sign up with mark+travel@...), each account's email
-- is boiled down to a key, and only one account may hold each key:
--   * lowercased and trimmed;
--   * everything from the first "+" to the "@" dropped (mark+5@x.com → mark@x.com);
--   * Gmail only: dots in the name dropped and googlemail.com counted as gmail.com, because Gmail delivers
--     m.a.r.k@gmail.com and mark@googlemail.com to the same inbox. Other providers treat dots as real.
--
-- * email_key(email): the key. Used by the sign-up form check and the triggers.
-- * account_email_keys: one row per account with its key. A unique index enforces one live account per key.
-- * email_alias_guard: triggers on auth.users that refuse a new account (or an email change) whose key is
--   already taken, with the message EMAIL_ALIAS_TAKEN, and keep the key row up to date.
-- * email_in_use(email): the sign-up form asks first, so people see "you already have an account, sign in".
-- * admin_duplicate_emails(): Admin → Safety lists accounts that already shared a key when this was run.
--
-- Accounts that already share a key are NOT touched: the oldest keeps the key, the others are marked
-- grandfathered (left out of the unique index) and listed in Admin → Safety. They still sign in as before.
--
-- Needs admin.sql (require_admin) first. Safe to run more than once.

-- The key -----------------------------------------------------------------------------------------

create or replace function public.email_key(p_email text)
returns text
language sql immutable parallel safe
set search_path to ''
as $$
  with e as (select lower(trim(p_email)) as v),
       p as (
         select split_part(e.v, '@', 1) as local_part,
                case when split_part(e.v, '@', 2) = 'googlemail.com' then 'gmail.com' else split_part(e.v, '@', 2) end as host
         from e
         where e.v like '%_@_%'
       ),
       k as (select split_part(p.local_part, '+', 1) as local_part, p.host from p)
  select case
           when k.host = 'gmail.com' then replace(k.local_part, '.', '') || '@' || k.host
           else k.local_part || '@' || k.host
         end
  from k
$$;
revoke all on function public.email_key(text) from public;
grant execute on function public.email_key(text) to anon, authenticated;

-- Keys for every account ------------------------------------------------------------------------

create table if not exists public.account_email_keys (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email_key text not null check (char_length(email_key) between 3 and 320),
  -- true for an account that already shared its key with an older one when this file was first run.
  grandfathered boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.account_email_keys enable row level security;
revoke all on public.account_email_keys from public, anon, authenticated;

create unique index if not exists account_email_keys_one_per_key
  on public.account_email_keys (email_key) where not grandfathered;
create index if not exists account_email_keys_key on public.account_email_keys (email_key);

-- Backfill: the oldest account with each key keeps it; any others are grandfathered, never blocked.
insert into public.account_email_keys (user_id, email_key, grandfathered)
select u.id, public.email_key(u.email),
       row_number() over (partition by public.email_key(u.email) order by u.created_at, u.id) > 1
from auth.users u
where u.email is not null and public.email_key(u.email) is not null
on conflict (user_id) do nothing;

-- The guard ---------------------------------------------------------------------------------------

/** Whether another account already uses this inbox (same key). The sign-up form asks before creating. */
create or replace function public.email_in_use(p_email text)
returns boolean
language sql stable security definer
set search_path to ''
as $$
  select exists (select 1 from public.account_email_keys k where k.email_key = public.email_key(p_email))
$$;
revoke all on function public.email_in_use(text) from public;
grant execute on function public.email_in_use(text) to anon, authenticated;

create or replace function public.email_alias_guard()
returns trigger
language plpgsql security definer
set search_path to ''
as $$
declare
  v_key text := public.email_key(new.email);
begin
  if v_key is null then
    -- No email (phone sign-up, or an email removed): nothing to guard.
    delete from public.account_email_keys where user_id = new.id;
    return new;
  end if;
  if tg_op = 'UPDATE' and exists (select 1 from public.account_email_keys k where k.user_id = new.id and k.email_key = v_key) then
    return new;
  end if;
  if exists (select 1 from public.account_email_keys k where k.email_key = v_key and k.user_id <> new.id) then
    raise exception 'EMAIL_ALIAS_TAKEN: You already have an account with this email. Sign in instead.';
  end if;
  -- The unique index also catches two sign-ups racing for the same key.
  insert into public.account_email_keys (user_id, email_key, grandfathered, updated_at)
  values (new.id, v_key, false, now())
  on conflict (user_id) do update set email_key = excluded.email_key, grandfathered = false, updated_at = now();
  return new;
end;
$$;
revoke all on function public.email_alias_guard() from public, anon, authenticated;

drop trigger if exists email_alias_guard on auth.users;
create trigger email_alias_guard after insert on auth.users for each row execute function public.email_alias_guard();
drop trigger if exists email_alias_guard_update on auth.users;
create trigger email_alias_guard_update after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function public.email_alias_guard();

-- Admin report ------------------------------------------------------------------------------------

/** Accounts that share an inbox with another account (made before this guard existed). Nothing is changed. */
create or replace function public.admin_duplicate_emails()
returns table(email_key text, user_id uuid, name text, email text, created_at timestamptz, last_sign_in_at timestamptz, grandfathered boolean)
language plpgsql stable security definer
set search_path to ''
as $$
#variable_conflict use_column
begin
  perform public.require_admin();
  return query
  select k.email_key, u.id, p.name, u.email::text, u.created_at, u.last_sign_in_at, k.grandfathered
  from public.account_email_keys k
  join auth.users u on u.id = k.user_id
  left join public.profiles p on p.id = u.id
  where k.email_key in (select k2.email_key from public.account_email_keys k2 group by k2.email_key having count(*) > 1)
  order by k.email_key, u.created_at;
end;
$$;
revoke all on function public.admin_duplicate_emails() from public, anon;
grant execute on function public.admin_duplicate_emails() to authenticated;

-- How many accounts share an inbox right now (0 is normal). Shown in the SQL Editor's result.
select count(*) as accounts_sharing_an_inbox
from public.account_email_keys k
where k.email_key in (select email_key from public.account_email_keys group by email_key having count(*) > 1);

notify pgrst, 'reload schema';
