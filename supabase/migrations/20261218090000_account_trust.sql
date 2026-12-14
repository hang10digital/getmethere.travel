-- Fake accounts and fake votes (2026-12-14).
--
-- Cheap defences that real people never notice:
--
-- * account_trust: whether an account's votes count toward public scores. Every account that exists when
--   this runs is 'trusted'. A newer account counts on its own once it looks real: email confirmed, at
--   least 7 days old, and some activity of its own (a trip, a list, joined a trip, or 3+ saves). Until
--   then its votes are kept but left out of every public score (thing_stats, content_signals, and the
--   vote line on place, lounge, city, neighbourhood and experience pages via held_voters()).
--   Admins can trust or hold an account by hand (Admin → Safety); suspended accounts never count.
-- * guard_interaction(): saving, voting, commenting and inviting need a confirmed email and an account
--   that isn't suspended. Votes are capped per network (IP address, stored only as a hash) per day.
-- * account_ips: the first network each account was seen on. More than 5 new accounts from one network
--   in a day are held (their votes don't count) and flagged for admins.
-- * admin_flagged_accounts(), admin_trust_accounts(), admin_remove_votes(): Admin → Safety lists vote
--   bursts from new accounts and busy networks, and removes their votes (and suspends them) in bulk.
-- * my_votes(): everything you've voted on, for My travel → Your votes.
--
-- Needs votes.sql, content-votes.sql, city-votes.sql, experience-votes.sql, lists.sql and
-- city-events.sql first. Safe to run more than once.

-- Trust --------------------------------------------------------------------------------------------

create table if not exists public.account_trust (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null check (status in ('trusted', 'held')),
  reason text check (char_length(reason) <= 500),
  -- The admin who set it, or null when the rules did.
  set_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.account_trust enable row level security;
revoke all on public.account_trust from public, anon, authenticated;

-- Everyone who already has an account counts as before.
insert into public.account_trust (user_id, status, reason)
select u.id, 'trusted', 'Joined before the trust rules' from auth.users u
on conflict (user_id) do nothing;

/** Whether this account's votes count toward public scores (see the top of this file). */
create or replace function public.votes_count_for(uid uuid)
returns boolean
language sql stable security definer
set search_path to ''
as $$
  select case
    when uid is null then false
    when exists (select 1 from public.user_suspensions s where s.user_id = uid) then false
    when exists (select 1 from public.account_trust t where t.user_id = uid) then
      exists (select 1 from public.account_trust t where t.user_id = uid and t.status = 'trusted')
    else
      coalesce((select u.email_confirmed_at is not null and u.created_at <= now() - interval '7 days'
                from auth.users u where u.id = uid), false)
      and (exists (select 1 from public.trips t where t.owner_id = uid)
           or exists (select 1 from public.trip_members m where m.user_id = uid)
           or exists (select 1 from public.lists l where l.owner_id = uid)
           or (select count(*) from (select 1 from public.hearts h where h.user_id = uid limit 3) x) >= 3)
  end
$$;
revoke all on function public.votes_count_for(uuid) from public, anon, authenticated;

/** Of these accounts, the ones whose votes don't count yet (pages leave them out of the vote line). */
create or replace function public.held_voters(p_ids uuid[])
returns table(user_id uuid)
language sql stable security definer
set search_path to ''
as $$
  select x from unnest(p_ids[1:500]) as x where x is not null and not public.votes_count_for(x)
$$;
revoke all on function public.held_voters(uuid[]) from public;
grant execute on function public.held_voters(uuid[]) to anon, authenticated;

-- Networks -----------------------------------------------------------------------------------------

/** The caller's network as a salted hash (never the address itself), or null outside a web request. */
create or replace function public.client_ip_hash()
returns text
language plpgsql stable
set search_path to ''
as $$
declare
  h json;
  ip text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    return null;
  end;
  if h is null then return null; end if;
  ip := coalesce(nullif(trim(h ->> 'cf-connecting-ip'), ''), nullif(trim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''), nullif(trim(h ->> 'x-real-ip'), ''));
  if ip is null then return null; end if;
  return md5('getmethere-net:' || ip);
end;
$$;
revoke all on function public.client_ip_hash() from public, anon, authenticated;

create table if not exists public.account_ips (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ip_hash text not null,
  first_seen timestamptz not null default now()
);
create index if not exists account_ips_ip_idx on public.account_ips (ip_hash, first_seen);
alter table public.account_ips enable row level security;
revoke all on public.account_ips from public, anon, authenticated;

-- Per network, per day, per action: how many times. Old days can be cleared any time.
create table if not exists public.network_counts (
  ip_hash text not null,
  day date not null default current_date,
  action text not null,
  n integer not null default 0,
  primary key (ip_hash, day, action)
);
alter table public.network_counts enable row level security;
revoke all on public.network_counts from public, anon, authenticated;

/**
 * Notes the network an account was first seen on. A new account (under a day old) from a network that
 * already made more than 5 accounts today is held: its votes won't count until an admin trusts it.
 * Also remembers an account as trusted once it passes the rules, so later checks are one lookup.
 */
create or replace function public.note_account()
returns void
language plpgsql volatile security definer
set search_path to ''
as $$
declare
  me uuid := auth.uid();
  net text := public.client_ip_hash();
  created timestamptz;
  same_net integer;
begin
  if me is null then return; end if;
  if net is not null then
    insert into public.account_ips (user_id, ip_hash) values (me, net) on conflict (user_id) do nothing;
  end if;
  if exists (select 1 from public.account_trust t where t.user_id = me) then return; end if;
  select u.created_at into created from auth.users u where u.id = me;
  select a.ip_hash into net from public.account_ips a where a.user_id = me;
  if net is not null and created > now() - interval '1 day' then
    select count(*) into same_net
    from public.account_ips a join auth.users u on u.id = a.user_id
    where a.ip_hash = net and u.created_at > now() - interval '1 day';
    if same_net > 5 then
      insert into public.account_trust (user_id, status, reason)
      values (me, 'held', 'One of ' || same_net || ' new accounts from the same network in a day')
      on conflict (user_id) do nothing;
      return;
    end if;
  end if;
  if public.votes_count_for(me) then
    insert into public.account_trust (user_id, status, reason) values (me, 'trusted', 'Passed the new-account rules')
    on conflict (user_id) do nothing;
  end if;
end;
$$;
revoke all on function public.note_account() from public, anon;
grant execute on function public.note_account() to authenticated;

-- Guard on saves, votes, comments and invites ------------------------------------------------------

/**
 * Runs before a save, vote, comment or invite. Needs a confirmed email and an account that isn't
 * suspended; caps votes per network per day. Skipped outside a signed-in request (SQL editor, server).
 */
create or replace function public.guard_interaction()
returns trigger
language plpgsql volatile security definer
set search_path to ''
as $$
declare
  me uuid := auth.uid();
  confirmed timestamptz;
  net text;
  used integer;
  is_vote boolean := tg_table_name in ('place_reviews', 'lounge_reviews', 'content_votes');
begin
  if me is null then return new; end if;
  select u.email_confirmed_at into confirmed from auth.users u where u.id = me;
  if confirmed is null then
    raise exception 'Confirm your email first: open the link we sent when you signed up, then try again.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.user_suspensions s where s.user_id = me) then
    raise exception 'This account is suspended. Contact support if you think that''s a mistake.' using errcode = 'P0001';
  end if;
  perform public.note_account();
  -- A new or changed up/down vote counts toward the network's daily cap.
  if is_vote and (to_jsonb(new) ->> 'vote') is not null
     and (tg_op = 'INSERT' or (to_jsonb(new) ->> 'vote') is distinct from (to_jsonb(old) ->> 'vote')) then
    net := public.client_ip_hash();
    if net is not null then
      insert into public.network_counts (ip_hash, day, action, n) values (net, current_date, 'vote', 1)
      on conflict (ip_hash, day, action) do update set n = public.network_counts.n + 1
      returning n into used;
      if used > 1000 then
        raise exception 'Slow down: a lot of votes have come from your network today. Try again tomorrow.' using errcode = 'P0001';
      end if;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.guard_interaction() from public, anon, authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['place_reviews', 'lounge_reviews', 'content_votes', 'hearts', 'trip_likes', 'trip_comments', 'friend_invites', 'trip_invites', 'lists', 'list_items']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists guard_interaction on public.%I', t);
      execute format('create trigger guard_interaction before insert or update on public.%I for each row execute function public.guard_interaction()', t);
    end if;
  end loop;
end $$;

-- Scores leave out votes that don't count yet ------------------------------------------------------

drop function if exists public.thing_stats(text, text[]);

create function public.thing_stats(p_kind text, p_keys text[])
returns table(key text, hearts integer, trips integer, rating numeric, ratings integer, ups integer, downs integer)
language plpgsql stable security definer
set search_path to ''
as $_$
declare
  keys text[] := p_keys[1:300];
  trips_q text := 'select null::text as key, 0 as n where false';
  reviews_q text := 'select null::text as key, null::numeric as avg, 0 as n, 0 as up, 0 as down where false';
  -- Hearts: one per person. For places, putting it on one of your lists counts as a heart too.
  hearts_q text := $q$select h.key, count(*)::integer as n from public.hearts h where h.kind = $2 and h.key = any($1) group by h.key$q$;
begin
  if p_kind not in ('place', 'lounge', 'city', 'area', 'list', 'day', 'experience', 'guide', 'event') or keys is null then
    return;
  end if;

  if p_kind = 'place' then
    hearts_q := $q$
      select u.key, count(distinct u.user_id)::integer as n
      from (
        select h.key, h.user_id from public.hearts h where h.kind = 'place' and h.key = any($1)
        union
        select i.place_key, l.owner_id from public.list_items i join public.lists l on l.id = i.list_id where i.place_key = any($1)
      ) u
      group by u.key $q$;
    trips_q := $q$
      select p.key, count(distinct p.trip_id)::integer as n
      from (
        select i.trip_id,
               coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
                 public.place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) as key
        from public.itinerary_items i
        where i.category in ('stay', 'activity')
          and coalesce(i.details ->> 'idea', 'false') <> 'true'
      ) p
      where p.key = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.city_key || '/' || r.slug as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.place_reviews r
      where (r.city_key || '/' || r.slug) = any($1) and (r.vote is null or public.votes_count_for(r.user_id))
      group by 1 $q$;
  elsif p_kind in ('area', 'city', 'experience') then
    reviews_q := $q$
      select v.key, null::numeric as avg, 0 as n,
             count(*) filter (where v.vote = 1)::integer as up, count(*) filter (where v.vote = -1)::integer as down
      from public.content_votes v
      where v.kind = $2 and v.key = any($1) and v.vote is not null and public.votes_count_for(v.user_id)
      group by 1 $q$;
  elsif p_kind = 'lounge' then
    trips_q := $q$
      select i.details ->> 'loungeId' as key, count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.details ? 'loungeId' and (i.details ->> 'loungeId') = any($1)
      group by 1 $q$;
    reviews_q := $q$
      select r.lounge_id as key, round(avg(r.rating), 1) as avg, count(r.rating)::integer as n,
             count(*) filter (where r.vote = 1)::integer as up, count(*) filter (where r.vote = -1)::integer as down
      from public.lounge_reviews r
      where r.lounge_id = any($1) and (r.vote is null or public.votes_count_for(r.user_id))
      group by 1 $q$;
  end if;

  return query execute format($q$
    with k as (select distinct x as key from unnest($1) as x where x is not null),
         h as (%s),
         t as (%s),
         r as (%s)
    select k.key, coalesce(h.n, 0), coalesce(t.n, 0), r.avg, coalesce(r.n, 0), coalesce(r.up, 0), coalesce(r.down, 0)
    from k left join h on h.key = k.key left join t on t.key = k.key left join r on r.key = k.key
  $q$, hearts_q, trips_q, reviews_q) using keys, p_kind;
end;
$_$;

revoke all on function public.thing_stats(text, text[]) from public;
grant execute on function public.thing_stats(text, text[]) to anon, authenticated;

create or replace view public.content_signals as
with
  -- Who hearted what. A place on someone's list counts as their heart on it.
  heart_rows as (
    select h.kind, h.key, h.user_id, h.name as public_name from public.hearts h
    union all
    select 'place', i.place_key, l.owner_id, case when l.visibility = 'public' then i.name end
    from public.list_items i join public.lists l on l.id = i.list_id
  ),
  hearts as (
    select kind, key, count(distinct user_id)::integer as hearts, max(public_name) as name
    from heart_rows group by kind, key
  ),
  -- Trips that include each place, lounge and city (private trips counted, never named).
  place_trips as (
    select 'place'::text as kind,
           coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
             public.place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) as key,
           i.trip_id
    from public.itinerary_items i
    where i.category in ('stay', 'activity') and coalesce(i.details ->> 'idea', 'false') <> 'true'
    union
    select 'lounge', i.details ->> 'loungeId', i.trip_id
    from public.itinerary_items i where i.details ? 'loungeId'
    union
    select 'city', public.place_city_key(i.details ->> 'location'), i.trip_id
    from public.itinerary_items i where public.place_city_key(i.details ->> 'location') is not null
  ),
  trips_in as (select kind, key, count(distinct trip_id)::integer as trips from place_trips group by kind, key),
  -- Votes, leaving out accounts whose votes don't count yet.
  votes as (
    select 'place'::text as kind, r.city_key || '/' || r.slug as key,
           count(*) filter (where r.vote = 1)::integer as ups, count(*) filter (where r.vote = -1)::integer as downs
    from public.place_reviews r where r.vote is not null and public.votes_count_for(r.user_id) group by 2
    union all
    select 'lounge', r.lounge_id,
           count(*) filter (where r.vote = 1)::integer, count(*) filter (where r.vote = -1)::integer
    from public.lounge_reviews r where r.vote is not null and public.votes_count_for(r.user_id) group by 2
    union all
    select v.kind, v.key,
           count(*) filter (where v.vote = 1)::integer, count(*) filter (where v.vote = -1)::integer
    from public.content_votes v where v.vote is not null and public.votes_count_for(v.user_id) group by 1, 2
  ),
  -- Trips themselves: hearts live in trip_likes, copies in copied_from_id.
  trip_rows as (
    select 'trip'::text as kind, t.id::text as key, t.title as name,
           (select count(*) from public.trip_likes l where l.trip_id = t.id)::integer as hearts,
           (select count(*) from public.trips c where c.copied_from_id = t.id)::integer as copies
    from public.trips t
  ),
  things as (
    select kind, key from hearts
    union select kind, key from trips_in
    union select kind, key from votes
  )
select x.kind, x.key, h.name,
       coalesce(h.hearts, 0) as hearts, coalesce(t.trips, 0) as trips,
       coalesce(v.ups, 0) as ups, coalesce(v.downs, 0) as downs, 0 as copies,
       3 * coalesce(h.hearts, 0) + 4 * coalesce(t.trips, 0) + 2 * coalesce(v.ups, 0) - 2 * coalesce(v.downs, 0) as score
from things x
left join hearts h on h.kind = x.kind and h.key = x.key
left join trips_in t on t.kind = x.kind and t.key = x.key
left join votes v on v.kind = x.kind and v.key = x.key
union all
select kind, key, name, hearts, 0, 0, 0, copies, 3 * hearts + 4 * copies
from trip_rows where hearts + copies > 0;

revoke all on public.content_signals from public, anon, authenticated;

-- Your votes (My travel) ---------------------------------------------------------------------------

/**
 * Everything you've voted up or down: places, lounges, cities, neighbourhoods and experiences, newest
 * first, with a name and photo when we have one (the place row, or anyone's save of it).
 */
create or replace function public.my_votes()
returns table(kind text, key text, vote smallint, has_comment boolean, voted_at timestamptz, name text, category text, subtype text, location text, photo_url text, counted boolean)
language sql stable security definer
set search_path to ''
as $$
  with mine as (
    select 'place'::text as kind, r.city_key || '/' || r.slug as key, r.vote::smallint as vote, r.note is not null as has_comment, r.updated_at as voted_at
    from public.place_reviews r where r.user_id = auth.uid() and r.vote is not null
    union all
    select 'lounge', r.lounge_id, r.vote::smallint, r.note is not null, r.updated_at
    from public.lounge_reviews r where r.user_id = auth.uid() and r.vote is not null
    union all
    select v.kind, v.key, v.vote, v.note is not null, v.updated_at
    from public.content_votes v where v.user_id = auth.uid() and v.vote is not null
  )
  select m.kind, m.key, m.vote, m.has_comment, m.voted_at,
         coalesce(p.name, s.name), coalesce(p.category, s.category), coalesce(p.subtype, s.subtype), coalesce(p.location, s.location), s.photo_url,
         public.votes_count_for(auth.uid())
  from mine m
  left join public.places p on m.kind = 'place' and p.city_key || '/' || p.slug = m.key
  left join lateral (
    select h.name, h.category, h.subtype, h.location, h.photo_url from public.hearts h
    where h.kind = m.kind and h.key = m.key order by (h.user_id = auth.uid()) desc, (h.photo_url is not null) desc limit 1
  ) s on true
  order by m.voted_at desc
  limit 2000
$$;
revoke all on function public.my_votes() from public, anon;
grant execute on function public.my_votes() to authenticated;

-- Admin → Safety -----------------------------------------------------------------------------------

/**
 * Accounts worth a look, newest first, with why:
 * - burst: one of 5+ accounts under 30 days old that voted on the same thing on the same day;
 * - fast: 100+ votes in one day while under 7 days old;
 * - network: its network made 4+ accounts in the last 7 days;
 * - held: the rules or an admin are holding back its votes.
 * Leaves out suspended accounts and ones an admin has trusted.
 */
create or replace function public.admin_flagged_accounts()
returns table(user_id uuid, name text, email text, created_at timestamptz, status text, counted boolean, votes_7d integer, votes_all integer, network_accounts integer, reasons text[])
language plpgsql stable security definer
set search_path to ''
as $$
#variable_conflict use_column
begin
  perform public.require_admin();
  return query
  with
  votes as (
    select r.user_id, 'place'::text as kind, r.city_key || '/' || r.slug as key, r.updated_at as at from public.place_reviews r where r.vote is not null
    union all
    select r.user_id, 'lounge', r.lounge_id, r.updated_at from public.lounge_reviews r where r.vote is not null
    union all
    select v.user_id, v.kind, v.key, v.updated_at from public.content_votes v where v.vote is not null
  ),
  young as (select u.id, u.created_at from auth.users u where u.created_at > now() - interval '30 days'),
  recent as (select v.* from votes v join young y on y.id = v.user_id where v.at > now() - interval '7 days'),
  burst_things as (
    select r.kind, r.key, date_trunc('day', r.at) as d from recent r
    group by 1, 2, 3 having count(distinct r.user_id) >= 5
  ),
  burst as (
    select distinct r.user_id from recent r join burst_things b on b.kind = r.kind and b.key = r.key and b.d = date_trunc('day', r.at)
  ),
  fast as (
    select r.user_id from recent r join young y on y.id = r.user_id
    where r.at < y.created_at + interval '7 days'
    group by r.user_id, date_trunc('day', r.at) having count(*) >= 100
  ),
  nets as (
    select a.ip_hash, count(*)::integer as n from public.account_ips a join auth.users u on u.id = a.user_id
    where u.created_at > now() - interval '7 days' group by 1 having count(*) >= 4
  ),
  network as (
    select a.user_id, n.n from public.account_ips a join nets n on n.ip_hash = a.ip_hash
    join auth.users u on u.id = a.user_id where u.created_at > now() - interval '7 days'
  ),
  held as (select t.user_id from public.account_trust t where t.status = 'held'),
  flagged as (
    select x.user_id, array_agg(distinct x.why) as why from (
      select b.user_id, 'burst'::text as why from burst b
      union all select f.user_id, 'fast' from fast f
      union all select n.user_id, 'network' from network n
      union all select h.user_id, 'held' from held h
    ) x group by 1
  )
  select f.user_id, p.name, u.email::text, u.created_at, coalesce(t.status, 'new'), public.votes_count_for(f.user_id),
         (select count(*)::integer from votes v where v.user_id = f.user_id and v.at > now() - interval '7 days'),
         (select count(*)::integer from votes v where v.user_id = f.user_id),
         coalesce((select n.n from network n where n.user_id = f.user_id limit 1), 0),
         f.why
  from flagged f
  join auth.users u on u.id = f.user_id
  left join public.profiles p on p.id = f.user_id
  left join public.account_trust t on t.user_id = f.user_id
  where not exists (select 1 from public.user_suspensions s where s.user_id = f.user_id)
    and not coalesce(t.status = 'trusted' and t.set_by is not null, false)
  order by u.created_at desc
  limit 500;
end;
$$;
revoke all on function public.admin_flagged_accounts() from public, anon;
grant execute on function public.admin_flagged_accounts() to authenticated;

/** Trusts these accounts (their votes count from now on) or holds them (their votes stop counting). */
create or replace function public.admin_trust_accounts(p_users uuid[], p_trusted boolean)
returns void
language plpgsql volatile security definer
set search_path to ''
as $$
declare
  u uuid;
begin
  perform public.require_admin();
  foreach u in array coalesce(p_users[1:500], '{}') loop
    insert into public.account_trust (user_id, status, reason, set_by, updated_at)
    values (u, case when p_trusted then 'trusted' else 'held' end, case when p_trusted then 'Trusted by an admin' else 'Held by an admin' end, auth.uid(), now())
    on conflict (user_id) do update set status = excluded.status, reason = excluded.reason, set_by = excluded.set_by, updated_at = now();
    perform public.log_admin(case when p_trusted then 'trust_account' else 'hold_account' end, u, null, null);
  end loop;
end;
$$;
revoke all on function public.admin_trust_accounts(uuid[], boolean) from public, anon;
grant execute on function public.admin_trust_accounts(uuid[], boolean) to authenticated;

/** Deletes every vote and vote comment from these accounts and, by default, suspends them. Returns votes removed. */
create or replace function public.admin_remove_votes(p_users uuid[], p_suspend boolean default true)
returns integer
language plpgsql volatile security definer
set search_path to ''
as $$
declare
  ids uuid[] := array(select x from unnest(coalesce(p_users[1:500], '{}')) x where x <> auth.uid() and x not in (select a.user_id from public.admins a));
  removed integer := 0;
  n integer;
  u uuid;
begin
  perform public.require_admin();
  delete from public.place_reviews r where r.user_id = any(ids);
  get diagnostics n = row_count; removed := removed + n;
  delete from public.lounge_reviews r where r.user_id = any(ids);
  get diagnostics n = row_count; removed := removed + n;
  delete from public.content_votes v where v.user_id = any(ids);
  get diagnostics n = row_count; removed := removed + n;
  foreach u in array ids loop
    if p_suspend then
      insert into public.user_suspensions (user_id, reason, suspended_by) values (u, 'Fake votes', auth.uid())
      on conflict (user_id) do update set reason = excluded.reason, suspended_by = excluded.suspended_by, suspended_at = now();
      update auth.users set banned_until = now() + interval '100 years' where id = u;
      delete from auth.sessions where user_id = u;
    end if;
    perform public.log_admin(case when p_suspend then 'remove_votes_suspend' else 'remove_votes' end, u, null, null);
  end loop;
  return removed;
end;
$$;
revoke all on function public.admin_remove_votes(uuid[], boolean) from public, anon;
grant execute on function public.admin_remove_votes(uuid[], boolean) to authenticated;

notify pgrst, 'reload schema';
