-- Getmethere.travel: one way to keep a trip. Hearting a trip now also saves it to My trips → Liked,
-- so the separate Save button is gone. This copies everyone's existing saves into likes (which also
-- bumps each trip's like count). Paste into Supabase SQL Editor and click Run. Safe to run more than once.
--
-- The trip_saves table is left in place, unused, in case you want to look at it. Drop it later with:
--   drop table if exists public.trip_saves;

do $$
begin
  if to_regclass('public.trip_saves') is not null then
    insert into public.trip_likes (trip_id, user_id, created_at)
    select s.trip_id, s.user_id, s.created_at
    from public.trip_saves s
    join public.trips t on t.id = s.trip_id
    where t.owner_id <> s.user_id
    on conflict (trip_id, user_id) do nothing;
  end if;
end $$;
