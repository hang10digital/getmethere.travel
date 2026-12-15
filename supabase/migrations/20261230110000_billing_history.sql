-- Billing history and receipts, ready before payments are connected (Mark, 2026-12-15).
--
-- * payments: one row per charge (a plan, a credit pack, a business listing), whoever took the money:
--   Stripe on the web, Apple or Google in the apps, or an admin by hand. Stripe/Apple webhooks will insert rows
--   with the service role later; until then admins can record manual or test rows from Admin → Users.
--   People read their own rows (Plan & billing → Billing history, receipts at /account/receipt/<id>); nobody
--   writes them from the app.
-- * my_credit_history: your own Travel credit log (welcome credits, packs, grants, and what used credits).
-- * admin_record_payment / admin_payments / admin_delete_test_payment: admin tools. Recording a payment never changes a plan or credits.
-- Safe to run twice.

begin;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no bigint generated always as identity,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('plan', 'credits', 'business')),
  description text not null check (char_length(description) <= 200),
  amount_cents int not null check (amount_cents >= 0),
  tax_cents int not null default 0 check (tax_cents >= 0),
  currency text not null default 'usd',
  status text not null default 'paid' check (status in ('paid', 'refunded', 'partly_refunded', 'failed')),
  refunded_cents int not null default 0 check (refunded_cents >= 0),
  -- test = made by an admin to try things out, never a real charge. manual = a real payment recorded by hand.
  provider text not null check (provider in ('stripe', 'apple', 'google', 'manual', 'test')),
  provider_ref text,
  plan text,
  period_start date,
  period_end date,
  credits int,
  business_id uuid,
  card_brand text,
  card_last4 text check (card_last4 is null or card_last4 ~ '^[0-9]{4}$'),
  created_by uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists payments_provider_ref on public.payments (provider, provider_ref) where provider_ref is not null;
create index if not exists payments_user_at on public.payments (user_id, created_at desc);

alter table public.payments enable row level security;
revoke all on public.payments from anon, authenticated;
grant select on public.payments to authenticated;
drop policy if exists payments_own on public.payments;
create policy payments_own on public.payments for select to authenticated using (user_id = auth.uid());

-- Your Travel credit log, newest first. p_before pages back.
create or replace function public.my_credit_history(p_limit int default 50, p_before timestamptz default null)
returns table (id bigint, delta int, reason text, note text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.delta, l.reason, l.note, l.created_at
    from ai_credit_log l
   where l.user_id = auth.uid() and (p_before is null or l.created_at < p_before)
   order by l.created_at desc, l.id desc
   limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;
revoke all on function public.my_credit_history(int, timestamptz) from public, anon;
grant execute on function public.my_credit_history(int, timestamptz) to authenticated;

-- Admins: record a manual or test payment for someone. Never changes their plan or credits.
create or replace function public.admin_record_payment(
  target uuid, p_kind text, p_description text, p_amount_cents int, p_test boolean default true,
  p_credits int default null, p_plan text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  new_id uuid;
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  insert into payments (user_id, kind, description, amount_cents, provider, credits, plan, period_start, period_end, created_by)
  values (
    target, p_kind, left(trim(p_description), 200), p_amount_cents, case when p_test then 'test' else 'manual' end,
    nullif(p_credits, 0), nullif(p_plan, ''),
    case when p_kind = 'plan' then current_date end,
    case when p_kind = 'plan' then (current_date + interval '1 year')::date end,
    auth.uid()
  )
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.admin_record_payment(uuid, text, text, int, boolean, int, text) from public, anon;
grant execute on function public.admin_record_payment(uuid, text, text, int, boolean, int, text) to authenticated;

-- Admins: someone's payments, newest first.
create or replace function public.admin_payments(target uuid)
returns setof public.payments
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  return query select * from payments where user_id = target order by created_at desc limit 200;
end $$;
revoke all on function public.admin_payments(uuid) from public, anon;
grant execute on function public.admin_payments(uuid) to authenticated;

-- Admins: remove a test payment (real ones stay; refunds change their status instead).
create or replace function public.admin_delete_test_payment(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  delete from payments where id = p_id and provider = 'test';
end $$;
revoke all on function public.admin_delete_test_payment(uuid) from public, anon;
grant execute on function public.admin_delete_test_payment(uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
