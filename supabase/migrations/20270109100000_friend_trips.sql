-- Friends' trips (2026-12-16): Travel → Friends shows your travel friends' trips, and Explore → Trips gets a
-- Friends filter (that one reuses search_trips' p_owners, so it needs nothing here).
--
-- Which trips you see is the same rule as can_view_trip, worked out in one pass instead of per row:
--   * public trips (not hidden by an admin, owner not suspended),
--   * link-only trips whose link you've opened (link_trip_ids, as everywhere else),
--   * any trip you're a member of, private ones too.
-- A friend who turned off "Show upcoming trips" doesn't show on trips that haven't started yet, unless you're on it.
-- Your own trips, archived trips and planner templates never show. Friends who said "Can't make it" or haven't
-- answered an invite aren't counted as going.
--
-- Scale: starts from your friendships (primary key / addressee index), then trips by owner (trips_owner_idx) and
-- memberships by user (trip_members_user_idx). Nothing scans the whole trips table, and every list is paged.
--
-- Safe to run more than once. Nothing else depends on it: before it runs, the app shows the Friends tab empty.

create or replace function public.friend_trip_rows(p_me uuid, p_today date)
returns table(trip_id uuid, friend_ids uuid[], start_date date, end_date date, created_at timestamptz, place text, photo text)
language sql stable security definer set search_path = '' as $$
  with friends as (
    select case when f.requester_id = p_me then f.addressee_id else f.requester_id end as id
    from public.friendships f
    where f.status = 'accepted' and (f.requester_id = p_me or f.addressee_id = p_me)
  ),
  edges as (
    select t.id as trip_id, t.owner_id as friend_id from public.trips t join friends fr on fr.id = t.owner_id
    union
    select m.trip_id, m.user_id from public.trip_members m join friends fr on fr.id = m.user_id
    where coalesce(m.rsvp, 'going') not in ('no', 'invited')
  ),
  links as (select unnest(public.link_trip_ids()) as id),
  shown as (
    select t.id, e.friend_id, t.start_date, t.end_date, t.created_at, t.destination, t.cover_url
    from edges e
    join public.trips t on t.id = e.trip_id
    left join public.profiles p on p.id = e.friend_id
    where t.owner_id <> p_me
      and t.archived_at is null
      and not t.is_template
      and not exists (select 1 from public.user_suspensions s where s.user_id = e.friend_id)
      and (
        -- You're on it: you see it whatever its setting.
        exists (select 1 from public.trip_members me where me.trip_id = t.id and me.user_id = p_me)
        or ((t.visibility = 'public' or (t.visibility = 'unlisted' and t.id in (select id from links)))
            and t.hidden_at is null
            and not exists (select 1 from public.user_suspensions u where u.user_id = t.owner_id)
            and (t.start_date is null or t.start_date <= p_today or coalesce(p.show_upcoming_trips, true)))
      )
  )
  select s.id, array_agg(distinct s.friend_id), s.start_date, s.end_date, s.created_at,
         coalesce(nullif(btrim(s.destination), ''),
                  (select c.name from public.explore_trip_cities c where c.trip_id = s.id and c.visible
                   order by c.nights desc nulls last, c.name limit 1)),
         s.cover_url
  from shown s
  group by s.id, s.start_date, s.end_date, s.created_at, s.destination, s.cover_url
$$;
revoke all on function public.friend_trip_rows(uuid, date) from public, anon, authenticated;

-- One section of Travel → Friends, a page at a time:
--   now     travelling today (soonest home first)
--   soon    starts after today (soonest first)
--   back    ended before today (most recent first)
--   undated no dates yet (newest first)
-- p_today is the viewer's own date (time zones), kept within a day of the server's.
-- p_place narrows to one destination from friend_places ("Lisbon").
create or replace function public.friend_trips(
  p_section text, p_today date default null, p_place text default null, p_limit integer default 12, p_offset integer default 0)
returns table(trip_id uuid, friend_ids uuid[], facts jsonb, total bigint)
language sql stable security definer set search_path = '' as $$
  with d as (
    select least(greatest(coalesce(p_today, current_date), current_date - 1), current_date + 1) as today
  ),
  r as (
    select x.* from d, public.friend_trip_rows(auth.uid(), d.today) x
    where auth.uid() is not null
      and (p_place is null or lower(x.place) = lower(btrim(p_place)))
      and case p_section
        when 'now' then x.start_date <= d.today and coalesce(x.end_date, x.start_date) >= d.today
        when 'soon' then x.start_date > d.today
        when 'back' then coalesce(x.end_date, x.start_date) < d.today
        when 'undated' then x.start_date is null
        else false
      end
  )
  select r.trip_id, r.friend_ids, case when e.visible then e.facts end, count(*) over ()
  from r
  left join public.explore_trips e on e.trip_id = r.trip_id
  order by
    case when p_section = 'now' then coalesce(r.end_date, r.start_date) end asc,
    case when p_section = 'soon' then r.start_date end asc,
    case when p_section = 'back' then coalesce(r.end_date, r.start_date) end desc,
    r.created_at desc, r.trip_id
  limit least(greatest(p_limit, 1), 60) offset greatest(p_offset, 0)
$$;
revoke all on function public.friend_trips(text, date, text, integer, integer) from public, anon;
grant execute on function public.friend_trips(text, date, text, integer, integer) to authenticated;

-- "Where your friends are going": places on friends' trips that are on now or coming up, most friends first.
create or replace function public.friend_places(p_today date default null, p_limit integer default 12)
returns table(place text, friend_ids uuid[], trips bigint, next_start date, photo text)
language sql stable security definer set search_path = '' as $$
  with d as (
    select least(greatest(coalesce(p_today, current_date), current_date - 1), current_date + 1) as today
  ),
  r as (
    select x.* from d, public.friend_trip_rows(auth.uid(), d.today) x
    where auth.uid() is not null and x.place is not null and coalesce(x.end_date, x.start_date) >= d.today
  ),
  g as (
    select lower(r.place) as k, min(r.place) as place, count(*) as trips, min(r.start_date) as next_start,
           (array_agg(r.photo order by r.start_date) filter (where r.photo is not null))[1] as photo
    from r group by lower(r.place)
  ),
  f as (
    select lower(r.place) as k, array_agg(distinct x) as ids from r, unnest(r.friend_ids) x group by lower(r.place)
  )
  select g.place, f.ids, g.trips, g.next_start, g.photo
  from g join f using (k)
  order by cardinality(f.ids) desc, g.next_start nulls last, g.k
  limit least(greatest(p_limit, 1), 40)
$$;
revoke all on function public.friend_places(date, integer) from public, anon;
grant execute on function public.friend_places(date, integer) to authenticated;
