-- Rewards quick looks: how many travellers have a card or program in their wallet, and votes on
-- cards and programs (Mark, 2026-12-17). Safe to run more than once.

-- 1. Votes and comments on credit cards ('card', key = card id) and rewards programs ('program',
--    key = program id), the same up/down votes as neighbourhoods and countries.
alter table public.content_votes drop constraint if exists content_votes_kind_check;
alter table public.content_votes add constraint content_votes_kind_check
  check (kind in ('area', 'city', 'experience', 'country', 'card', 'program'));

-- 2. Indexes so wallet counts stay fast with millions of wallets.
create index if not exists traveller_wallets_cards_gin on public.traveller_wallets using gin (cards);
create index if not exists traveller_wallets_programs_gin on public.traveller_wallets using gin (programs jsonb_path_ops);

-- 3. How many wallets hold a program (airline or hotel loyalty, by id) or any of some cards (one
--    card, or every card that earns a bank currency). A count only: never who.
create or replace function public.wallet_holders(p_cards text[], p_program text)
returns integer
language plpgsql stable security definer
set search_path = ''
as $$
declare
  n integer := 0;
begin
  if p_program is not null and p_program <> '' then
    select count(*)::integer into n from public.traveller_wallets w
    where w.programs @> jsonb_build_array(jsonb_build_object('id', p_program));
  elsif coalesce(cardinality(p_cards), 0) > 0 then
    select count(*)::integer into n from public.traveller_wallets w
    where w.cards && p_cards[1:40];
  end if;
  return n;
end;
$$;

revoke all on function public.wallet_holders(text[], text) from public;
grant execute on function public.wallet_holders(text[], text) to anon, authenticated;

notify pgrst, 'reload schema';

-- 4. The same numbers for a whole list at once (Rewards → Cards rows): per card or program id, how
--    many wallets hold it and its counted up/down votes.
create or replace function public.rewards_stats(p_kind text, p_ids text[])
returns table(id text, holders integer, ups integer, downs integer)
language sql stable security definer
set search_path = ''
as $$
  select x.id,
    (case when p_kind = 'card'
      then (select count(*) from public.traveller_wallets w where w.cards @> array[x.id])
      else (select count(*) from public.traveller_wallets w where w.programs @> jsonb_build_array(jsonb_build_object('id', x.id)))
    end)::integer,
    (select count(*) from public.content_votes v where v.kind = p_kind and v.key = x.id and v.vote = 1 and public.votes_count_for(v.user_id))::integer,
    (select count(*) from public.content_votes v where v.kind = p_kind and v.key = x.id and v.vote = -1 and public.votes_count_for(v.user_id))::integer
  from (select distinct unnest(p_ids[1:100]) as id) x
  where p_kind in ('card', 'program') and x.id is not null
$$;

revoke all on function public.rewards_stats(text, text[]) from public;
grant execute on function public.rewards_stats(text, text[]) to anon, authenticated;

notify pgrst, 'reload schema';
