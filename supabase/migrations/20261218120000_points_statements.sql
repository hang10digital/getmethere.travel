-- Getmethere.travel: Wallet balances from forwarded loyalty statements, and a small AI credit overdraft
-- for reading forwarded emails. Paste into Supabase SQL Editor and click Run. Safe to run more than once.
-- Needs email-import.sql, sender-emails.sql, ai-rollover.sql and wallet-points.sql first.
--
-- 1. Each traveller gets a private Wallet address (points-3f9a1c2b7d4e@in.getmethere.travel). A mail filter
--    forwards statements there; api/email-in.ts reads only the program, balance, status and expiry and
--    updates the Wallet. The email itself is not kept (only a one-line note in email_imports).
-- 2. Reading a forwarded email (booking or statement) may take AI credits a little below zero
--    (the floor is in code, EMAIL_OVERDRAFT). What's owed is kept in ai_credits.debt and comes off the
--    next credits that arrive: the monthly refill, a pack, or an admin grant.

begin;

-- 1. Wallet addresses. Only reached through the functions below.
create table if not exists public.wallet_inboxes (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);
alter table public.wallet_inboxes enable row level security;
revoke all on public.wallet_inboxes from anon, authenticated;
grant select, insert, update, delete on public.wallet_inboxes to service_role;

-- Your Wallet address token, made the first time you ask. reset = a new address (the old one stops working).
create or replace function public.wallet_inbox_token(p_reset boolean default false)
returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  fresh text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  t text;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if p_reset then
    update wallet_inboxes set token = fresh, created_at = now() where user_id = me;
  end if;
  insert into wallet_inboxes (user_id, token) values (me, fresh) on conflict (user_id) do nothing;
  select token into t from wallet_inboxes where user_id = me;
  return t;
end $$;
revoke all on function public.wallet_inbox_token(boolean) from public, anon;
grant execute on function public.wallet_inbox_token(boolean) to authenticated;

-- Whose Wallet address this is, and their plan (webhook only).
create or replace function public.wallet_inbox_user(p_token text)
returns table (user_id uuid, plan text)
language sql stable security definer set search_path = public as $$
  select w.user_id, coalesce(p.plan::text, 'free')
    from wallet_inboxes w join profiles p on p.id = w.user_id
   where w.token = lower(trim(p_token))
$$;

-- Puts a statement's balance (and status) in the traveller's Wallet. Ids come from the app's lists
-- (checked by the webhook). An older statement never replaces a newer one. Webhook only.
--   points entry: {"id": "united", "balance": 182400, "expires": "2027-06", "from": "email", "asOf": "2026-12-01"}
create or replace function public.wallet_statement_apply(
  p_user uuid, p_id text, p_balance bigint, p_expires text, p_tier text, p_is_program boolean, p_as_of date
) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  w traveller_wallets;
  old jsonb;
  entry jsonb;
begin
  if p_id !~ '^[a-z][a-z0-9-]{1,40}$' then return false; end if;
  insert into traveller_wallets (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into w from traveller_wallets where user_id = p_user for update;

  select e into old from jsonb_array_elements(w.points) e where e->>'id' = p_id limit 1;
  if old ? 'asOf' and (old->>'asOf') > p_as_of::text then return false; end if;

  if p_balance is not null and p_balance >= 0 then
    entry := jsonb_build_object('id', p_id, 'balance', least(p_balance, 99999999), 'from', 'email', 'asOf', p_as_of::text);
    if p_expires ~ '^\d{4}-\d{2}$' then
      entry := entry || jsonb_build_object('expires', p_expires);
    elsif old ? 'expires' then
      entry := entry || jsonb_build_object('expires', old->'expires');
    end if;
    w.points := coalesce((select jsonb_agg(e) from jsonb_array_elements(w.points) e where e->>'id' <> p_id), '[]'::jsonb) || jsonb_build_array(entry);
  end if;

  if p_is_program then
    if exists (select 1 from jsonb_array_elements(w.programs) e where e->>'id' = p_id) then
      if coalesce(p_tier, '') <> '' then
        w.programs := (select jsonb_agg(case when e->>'id' = p_id then jsonb_build_object('id', p_id, 'tier', p_tier) else e end)
                         from jsonb_array_elements(w.programs) e);
      end if;
    elsif jsonb_array_length(w.programs) < 40 then
      w.programs := w.programs || jsonb_build_array(
        case when coalesce(p_tier, '') <> '' then jsonb_build_object('id', p_id, 'tier', p_tier) else jsonb_build_object('id', p_id) end);
    end if;
  end if;

  update traveller_wallets set points = w.points, programs = w.programs, updated_at = now() where user_id = p_user;
  return true;
end $$;

revoke all on function public.wallet_inbox_user(text), public.wallet_statement_apply(uuid, text, bigint, text, text, boolean, date)
  from public, anon, authenticated;
grant execute on function public.wallet_inbox_user(text), public.wallet_statement_apply(uuid, text, bigint, text, text, boolean, date)
  to service_role;

-- 2. Overdraft for email reads. debt = credits owed; paid back automatically as soon as credits arrive.
alter table public.ai_credits add column if not exists debt int not null default 0;
do $$ begin
  alter table public.ai_credits add constraint ai_credits_debt_ok check (debt between 0 and 5000);
exception when duplicate_object then null; end $$;

create or replace function public.ai_credits_pay_debt() returns trigger
language plpgsql as $$
declare pay int;
begin
  if new.debt > 0 then
    pay := least(new.debt, new.rollover_left); new.rollover_left := new.rollover_left - pay; new.debt := new.debt - pay;
    pay := least(new.debt, new.monthly_left);  new.monthly_left := new.monthly_left - pay;   new.debt := new.debt - pay;
    pay := least(new.debt, new.extra);         new.extra := new.extra - pay;                 new.debt := new.debt - pay;
  end if;
  return new;
end $$;
drop trigger if exists ai_credits_pay_debt on public.ai_credits;
create trigger ai_credits_pay_debt before insert or update on public.ai_credits
  for each row execute function public.ai_credits_pay_debt();

-- Credits left for reading an email: plan + rollover + extra, minus anything owed (can be below zero).
create or replace function public.email_import_balance(p_user uuid)
returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform email_import_act_as(p_user);
  perform ai_credits_get();
  select c.rollover_left + c.monthly_left + c.extra - c.debt into n from ai_credits c where c.user_id = p_user;
  return coalesce(n, 0);
end $$;

-- Takes what an email cost. Whatever is more than they have becomes debt. Returns the balance after (can be below zero).
create or replace function public.email_import_spend(p_user uuid, p_amount int, p_note text)
returns int
language plpgsql security definer set search_path = public as $$
declare
  have int;
  owed int;
begin
  perform email_import_act_as(p_user);
  perform ai_credits_get();
  select c.rollover_left + c.monthly_left + c.extra into have from ai_credits c where c.user_id = p_user;
  perform ai_credits_spend(p_amount, p_note);
  if coalesce(p_amount, 0) > coalesce(have, 0) then
    update ai_credits set debt = least(debt + (p_amount - coalesce(have, 0)), 5000), updated_at = now() where user_id = p_user;
  end if;
  select c.rollover_left + c.monthly_left + c.extra - c.debt into owed from ai_credits c where c.user_id = p_user;
  return coalesce(owed, 0);
end $$;

revoke all on function public.email_import_balance(uuid), public.email_import_spend(uuid, int, text) from public, anon, authenticated;
grant execute on function public.email_import_balance(uuid), public.email_import_spend(uuid, int, text) to service_role;

-- What you owe from email reads (0 when nothing), for the Wallet and the credits note.
create or replace function public.ai_credits_owed()
returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select debt from ai_credits where user_id = auth.uid()), 0)
$$;
revoke all on function public.ai_credits_owed() from public, anon;
grant execute on function public.ai_credits_owed() to authenticated;

commit;

notify pgrst, 'reload schema';
