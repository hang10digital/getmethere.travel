-- City community stats for city guides: "234 getmethere travellers have been", "101 members call San
-- Diego home", "#1 most visited city on getmethere".
--
-- Privacy: only totals leave the database, never who. Each number comes back null below 10 people,
-- so a small count can't point at anyone (and the app shows nothing for it). The rank is null unless
-- the city clears that floor too.
--
-- Counting:
-- * A trip counts for a city when the explore index says it slept or did something there (counted),
--   whether the trip is public or private (only the totals are shown). Hidden trips and suspended
--   owners don't count.
-- * People on a trip = its owner plus members who said they're going.
-- * visited = people on trips here that have ended; planning = people on trips here that haven't started.
-- * locals = members whose home city (the part before the first comma) is this city.
-- * visit_rank = the city's place among all cities by visited (1 = most).
--
-- The rank reads every city's counts, which is fine at today's size; if it gets slow, keep the
-- per-city counts in a table refreshed nightly.

create or replace function public.city_community_stats(p_city text)
returns table (visited integer, planning integer, locals integer, visit_rank integer)
language sql stable security definer set search_path = '' as $$
  with live as (
    select t.id, t.owner_id, t.start_date, coalesce(t.end_date, t.start_date) as end_date
    from public.trips t
    where t.hidden_at is null
      and t.start_date is not null
      and not exists (select 1 from public.user_suspensions s where s.user_id = t.owner_id)
  ),
  people as (
    select l.id as trip_id, l.owner_id as user_id, l.start_date, l.end_date from live l
    union
    select l.id, m.user_id, l.start_date, l.end_date
    from live l join public.trip_members m on m.trip_id = l.id and m.rsvp = 'going'
  ),
  per_city as (
    select c.city_key,
      count(distinct p.user_id) filter (where p.end_date < current_date)::int as visited,
      count(distinct p.user_id) filter (where p.start_date > current_date)::int as planning
    from public.explore_trip_cities c
    join people p on p.trip_id = c.trip_id
    where c.counted
    group by c.city_key
  ),
  ranked as (
    select city_key, visited, planning, rank() over (order by visited desc)::int as visit_rank from per_city
  ),
  here as (
    select * from ranked where city_key = lower(btrim(p_city))
  ),
  home as (
    select count(*)::int as n
    from public.profiles pr
    where lower(btrim(split_part(pr.home_city, ',', 1))) = lower(btrim(p_city))
      and not exists (select 1 from public.user_suspensions s where s.user_id = pr.id)
  )
  select
    case when coalesce((select visited from here), 0) >= 10 then (select visited from here) end,
    case when coalesce((select planning from here), 0) >= 10 then (select planning from here) end,
    case when (select n from home) >= 10 then (select n from home) end,
    case when coalesce((select visited from here), 0) >= 10 then (select visit_rank from here) end
$$;

revoke all on function public.city_community_stats(text) from public;
grant execute on function public.city_community_stats(text) to anon, authenticated;
