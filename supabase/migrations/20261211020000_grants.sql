-- Newer Supabase projects don't grant table access to the API roles automatically.
-- Row-level security policies still decide which rows each person can see or change.

grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.trips, public.trip_members, public.itinerary_items, public.trip_likes
  to anon, authenticated;

grant update on public.profiles to authenticated;
grant insert, update, delete on public.trips, public.trip_members, public.itinerary_items to authenticated;
grant insert, delete on public.trip_likes to authenticated;

grant execute on function public.can_view_trip(uuid), public.can_edit_trip(uuid) to anon, authenticated;
grant execute on function public.copy_trip(uuid), public.invite_member(uuid, text) to authenticated;
