-- Scale step 3 (2026-12-16): pages ask for what they show instead of downloading whole tables.
--
--   follow_counts            People page: follower / following numbers for the travellers on screen
--                            (it used to download every follow on the site, up to 20,000 of them).
--   followed_by_my_follows   People page: "followed by" lines, from the people you follow only.
--   place_photos_for         Place cards: stored photos for the places on screen (the app used to download
--                            every stored photo, and stopped at 20,000).
--   sitemap_cities           Sitemap: each city with its number of places, in one answer (it used to page
--                            through every place).
--
-- Safe to run more than once.

create or replace function public.follow_counts(p_ids uuid[])
returns table(user_id uuid, followers integer, following integer)
language sql stable security definer set search_path = '' as $$
  select u,
         (select count(*) from public.follows f where f.followee_id = u)::int,
         (select count(*) from public.follows f where f.follower_id = u)::int
  from (select distinct u from unnest(p_ids[1:500]) u) x
$$;
revoke all on function public.follow_counts(uuid[]) from public;
grant execute on function public.follow_counts(uuid[]) to anon, authenticated;

create or replace function public.followed_by_my_follows(p_ids uuid[])
returns table(follower_id uuid, followee_id uuid)
language sql stable security definer set search_path = '' as $$
  select f.follower_id, f.followee_id
  from public.follows mine
  join public.follows f on f.follower_id = mine.followee_id
  where mine.follower_id = auth.uid() and f.followee_id = any (p_ids[1:500])
  limit 5000
$$;
revoke all on function public.followed_by_my_follows(uuid[]) from public, anon;
grant execute on function public.followed_by_my_follows(uuid[]) to authenticated;

create or replace function public.place_photos_for(p_keys text[])
returns table(city_key text, slug text, photo_url text, photo_credit text, photo_link text)
language sql stable security definer set search_path = '' as $$
  select p.city_key, p.slug, p.photo_url, p.photo_credit, p.photo_link
  -- "<city key>/<slug>": slugs never hold a "/", town names might.
  from (select distinct k, regexp_replace(k, '^.*/', '') as slug from unnest(p_keys[1:300]) k where k like '%/%') w
  join public.places p on p.slug = w.slug and p.city_key = left(w.k, length(w.k) - length(w.slug) - 1)
  where p.photo_url is not null
$$;
revoke all on function public.place_photos_for(text[]) from public;
grant execute on function public.place_photos_for(text[]) to anon, authenticated;

create or replace function public.sitemap_cities()
returns table(city_key text, places integer)
language sql stable security definer set search_path = '' as $$
  select p.city_key, count(*)::int from public.places p where p.city_key <> 'anywhere' group by 1 order by 1
$$;
revoke all on function public.sitemap_cities() from public;
grant execute on function public.sitemap_cities() to anon, authenticated;

notify pgrst, 'reload schema';
