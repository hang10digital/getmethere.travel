-- Getmethere.travel: point and mile balances in the private wallet.
-- Paste into Supabase SQL Editor and click Run. Safe to run more than once. Needs wallets.sql first.
--
-- Stores what the traveller types in, e.g. [{"id": "united", "balance": 182400, "expires": "2027-06"}].
-- Ids are programs or bank currencies from the app's lists. Never account numbers.
-- The wallet stays visible only to its owner (the existing policies on traveller_wallets).

alter table public.traveller_wallets add column if not exists points jsonb not null default '[]'::jsonb;

alter table public.traveller_wallets drop constraint if exists traveller_wallets_points;
alter table public.traveller_wallets add constraint traveller_wallets_points check (
  jsonb_typeof(points) = 'array' and jsonb_array_length(points) <= 60 and length(points::text) <= 6000
);

grant select, insert, update, delete on public.traveller_wallets to authenticated;
notify pgrst, 'reload schema';
