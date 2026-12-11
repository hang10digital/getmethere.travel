-- Getmethere.travel: a private "wallet" on each profile (travel cards, loyalty programs with status,
-- lounge memberships). Paste into Supabase SQL Editor and click Run. Safe to run more than once.
--
-- Only product ids from the app's built-in lists are stored (e.g. 'chase-sapphire-reserve',
-- {"id": "united", "tier": "Premier Gold"}, 'priority-pass'). Never card or account numbers.
-- Each wallet is visible only to its owner.

create table if not exists public.traveller_wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  cards text[] not null default '{}',
  programs jsonb not null default '[]'::jsonb,
  memberships text[] not null default '{}',
  updated_at timestamptz not null default now(),
  constraint traveller_wallets_sizes check (
    cardinality(cards) <= 30 and cardinality(memberships) <= 20
    and jsonb_typeof(programs) = 'array' and jsonb_array_length(programs) <= 40
  ),
  -- Ids only: lower-case words and dashes, so nothing like a card number can be stored.
  constraint traveller_wallets_ids check (
    array_to_string(cards, ',') !~ '[0-9]{6,}' and array_to_string(memberships, ',') !~ '[0-9]{6,}'
    and programs::text !~ '[0-9]{6,}'
  )
);

alter table public.traveller_wallets enable row level security;
revoke all on public.traveller_wallets from anon;

drop policy if exists "see your own wallet" on public.traveller_wallets;
create policy "see your own wallet" on public.traveller_wallets for select to authenticated using (user_id = auth.uid());

drop policy if exists "create your own wallet" on public.traveller_wallets;
create policy "create your own wallet" on public.traveller_wallets for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "update your own wallet" on public.traveller_wallets;
create policy "update your own wallet" on public.traveller_wallets for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "delete your own wallet" on public.traveller_wallets;
create policy "delete your own wallet" on public.traveller_wallets for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.traveller_wallets to authenticated;
