-- Hotels → Browse, round two:
--   1. Hotel class for every catalog stay. places.stars is filled by /api/hotel-stars from OpenStreetMap's
--      "stars" tag (the hotel's official rating where mappers recorded it), a few dozen hotels every 15 minutes
--      (OpenStreetMap asks for no more than one lookup a second). stars_checked_at says when we asked, so each
--      hotel is asked once; null stars after a check = OpenStreetMap has no rating for it.
--   2. browse_stays also returns how popular each stay is (saves, trips, votes from content_signal_totals),
--      so the page can lead with the hotels travellers actually pick.
--
-- Safe to run more than once. Run after browse-stays.sql (it replaces browse_stays).

alter table public.places
  add column if not exists stars smallint check (stars between 1 and 5),
  add column if not exists stars_checked_at timestamptz;

comment on column public.places.stars is 'Hotel class 1-5 from OpenStreetMap''s stars tag (api/hotel-stars.ts).';
comment on column public.places.stars_checked_at is 'When OpenStreetMap was asked for this stay''s class (null = not yet).';

create index if not exists places_stars_due_idx
  on public.places (fame desc nulls last, name)
  where category = 'stay' and stars_checked_at is null;

drop function if exists public.browse_stays(integer, integer);
create function public.browse_stays(p_offset integer default 0, p_limit integer default 1000)
  returns table(city_key text, slug text, name text, subtype text, location text, photo_url text,
                stars integer, fame integer, score integer)
  language sql stable security definer set search_path to ''
  as $$
  select p.city_key, p.slug, p.name, p.subtype, p.location, p.photo_url,
         coalesce(p.stars::integer,
                  case when (p.info -> 'osm' ->> 'stars') ~ '^[1-5]$' then (p.info -> 'osm' ->> 'stars')::integer end),
         p.fame,
         coalesce(s.score, 0)
  from public.places p
  left join public.content_signal_totals s on s.kind = 'place' and s.key = p.city_key || '/' || p.slug
  where p.category = 'stay'
    and not exists (
      select 1 from public.site_content c
      where c.kind = 'place' and c.key = p.city_key || '/' || p.slug and (c.data ->> 'hidden') = 'true'
    )
  order by coalesce(s.score, 0) desc, p.fame desc nulls last, p.name, p.city_key
  offset greatest(coalesce(p_offset, 0), 0)
  limit least(greatest(coalesce(p_limit, 1000), 1), 1000)
$$;
revoke all on function public.browse_stays(integer, integer) from public;
grant execute on function public.browse_stays(integer, integer) to anon, authenticated;

-- Every 15 minutes, while stays are waiting for a check, ask the site to look up the next few.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule('hotel-stars') where exists (select 1 from cron.job where jobname = 'hotel-stars');
    perform cron.schedule('hotel-stars', '*/15 * * * *', $job$
      select net.http_get(
        url := public.site_url() || '/api/hotel-stars',
        headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
        timeout_milliseconds := 60000
      )
      where exists (select 1 from public.places where category = 'stay' and stars_checked_at is null);
    $job$);
  end if;
end;
$$;

notify pgrst, 'reload schema';
