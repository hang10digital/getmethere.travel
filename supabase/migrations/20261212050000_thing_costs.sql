-- What things to do cost, from what travellers paid (src/lib/thing-filters.ts).
--
-- Things to do filters by cost: Free, $, $$, $$$ per person. thing_costs() works that out from the prices
-- travellers put on their plans (item_costs, budget.sql), private trips included, and sends back only the
-- band and how many prices it's based on. Prices stay private: no amount, trip or person ever leaves the
-- database. A price for the whole group is split by the trip's travellers (its budget setting, else the
-- people going). Currencies are turned into US dollars at rough fixed rates: the bands are wide, so that's
-- plenty. Safe to run more than once; Things to do falls back to guesses from a place's type until it runs.

create or replace function public.thing_costs(p_keys text[])
returns table(key text, band smallint, prices integer)
language sql stable security definer
set search_path to ''
as $$
  with rates(currency, usd) as (
    values ('USD', 1.0), ('EUR', 1.08), ('GBP', 1.27), ('CAD', 0.73), ('AUD', 0.66), ('NZD', 0.60),
           ('MXN', 0.055), ('JPY', 0.0067), ('CHF', 1.12), ('SEK', 0.095), ('NOK', 0.093), ('DKK', 0.145),
           ('ISK', 0.0072), ('CZK', 0.044), ('PLN', 0.25), ('HUF', 0.0028), ('TRY', 0.03), ('AED', 0.27),
           ('SGD', 0.75), ('HKD', 0.128), ('THB', 0.029), ('IDR', 0.000063), ('INR', 0.012), ('KRW', 0.00073),
           ('CNY', 0.14), ('VND', 0.00004), ('PHP', 0.017), ('MYR', 0.22), ('ZAR', 0.055), ('BRL', 0.18),
           ('ILS', 0.27), ('COP', 0.00025), ('PEN', 0.27), ('CLP', 0.0011), ('CRC', 0.002), ('EGP', 0.02),
           ('MAD', 0.1), ('TWD', 0.031), ('FJD', 0.44), ('XPF', 0.009)
  ),
  keys as (select distinct x as key from unnest(p_keys[1:300]) as x where x is not null),
  priced as (
    select coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
             public.place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) as key,
           c.amount * r.usd / case when c.per_person then 1 else greatest(1, coalesce(
             (select b.travellers from public.trip_budgets b where b.trip_id = c.trip_id),
             1 + (select count(*) from public.trip_members m where m.trip_id = c.trip_id and m.rsvp in ('going', 'maybe'))
           )) end as usd
    from public.item_costs c
    join public.itinerary_items i on i.id = c.item_id
    join rates r on r.currency = c.currency
    where i.category = 'activity' and coalesce(i.details ->> 'idea', 'false') <> 'true'
  ),
  medians as (
    select p.key, percentile_cont(0.5) within group (order by p.usd) as usd, count(*)::integer as n
    from priced p join keys k on k.key = p.key
    group by p.key
  )
  select m.key,
         (case when m.usd < 1 then 0 when m.usd < 25 then 1 when m.usd < 75 then 2 else 3 end)::smallint,
         m.n
  from medians m
$$;

revoke all on function public.thing_costs(text[]) from public;
grant execute on function public.thing_costs(text[]) to anon, authenticated;
