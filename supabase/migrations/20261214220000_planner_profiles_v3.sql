-- Planner profile page, round 3 (builds on planner-profiles-v2.sql):
--   planner_profiles.credentials  "IATA accredited · Virtuoso member", shown under the name
--   planner_page()                adds where their public trips go (countries, cities), per-trip cities and
--                                 days for the featured trip, trips planned, reviews and how fast they open requests
-- Phone numbers are now saved as +<country code><number> by the app; nothing to change in the table.
-- Safe to run more than once.

alter table public.planner_profiles add column if not exists credentials text check (char_length(credentials) <= 160);

create or replace function public.planner_page(planner uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with pub as (
    select t.* from trips t
    where t.owner_id = planner and t.visibility = 'public' and t.hidden_at is null
  ),
  places as (
    select c.trip_id, c.name, c.country, c.counted from explore_trip_cities c join pub on pub.id = c.trip_id
  )
  select jsonb_build_object(
    'profile', to_jsonb(pp) - 'listed',
    'name', p.name, 'avatar_url', p.avatar_url, 'username', p.username,
    -- Public trips, templates first, newest first, with the cities each one goes to.
    'samples', coalesce((select jsonb_agg(s order by s.tpl desc, s.created_at desc)
                         from (select t.id, t.title, t.cover_url, t.cover_emoji, t.start_date, t.end_date, t.destination,
                                      t.is_template as tpl, t.created_at,
                                      coalesce((select jsonb_agg(distinct pl.name) from places pl where pl.trip_id = t.id and pl.counted), '[]'::jsonb) as cities
                               from pub t
                               order by t.is_template desc, t.created_at desc limit 9) s), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'comment', f.comment, 'author_name', f.author_name,
                                                             'trip_title', t.title, 'destination', t.destination,
                                                             'created_at', f.created_at) order by f.created_at desc)
                         from client_feedback f join trips t on t.id = f.trip_id
                         where t.owner_id = pp.user_id and f.featured and f.share_ok and f.comment is not null), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(distinct pl.country) from places pl where pl.country is not null and pl.counted), '[]'::jsonb),
    'stats', jsonb_build_object(
      'client_trips', (select count(distinct l.trip_id) from client_links l join trips t on t.id = l.trip_id where t.owner_id = pp.user_id),
      'trips', (select count(*) from trips t where t.owner_id = pp.user_id),
      'public_trips', (select count(*) from pub),
      'cities', (select count(distinct pl.name) from places pl where pl.counted),
      'loves', (select count(*) from client_feedback f join trips t on t.id = f.trip_id where t.owner_id = pp.user_id and f.vote = 1),
      'reviews', (select count(*) from client_feedback f join trips t on t.id = f.trip_id
                  where t.owner_id = pp.user_id and f.featured and f.share_ok and f.comment is not null),
      -- Median hours from a trip request arriving to the planner opening it, over their last 20 (needs 3+).
      'reply_hours', (select case when count(*) >= 3
                                  then round((percentile_cont(0.5) within group (order by extract(epoch from (seen_at - created_at)) / 3600))::numeric, 1)
                             end
                      from (select i.seen_at, i.created_at from planner_inquiries i
                            where i.planner_id = pp.user_id and i.seen_at is not null
                            order by i.created_at desc limit 20) r)
    ))
  from planner_profiles pp join profiles p on p.id = pp.user_id
  where pp.user_id = planner and pp.listed and p.plan = 'planner';
$$;
revoke all on function public.planner_page(uuid) from public;
grant execute on function public.planner_page(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
