-- Scheduled jobs call the site at an address kept in one setting (2026-12-17).
--
-- Supabase's scheduler (pg_cron + pg_net) called https://getmethere.travel/..., but that domain isn't connected yet
-- ("Could not resolve hostname"), so the Explore index job, flight-day alerts and the email queue never ran.
-- Now every job reads public.site_url(). Set to the live Vercel address for now. When getmethere.travel goes live:
--   update public.site_settings set base_url = 'https://getmethere.travel' where id = 1;
-- Safe to run more than once (keeps an address you already set).

create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  base_url text not null check (base_url ~ '^https://[^/]+$')
);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
insert into public.site_settings (id, base_url) values (1, 'https://getmetheretravel1.vercel.app') on conflict (id) do nothing;

create or replace function public.site_url() returns text
language sql stable security definer set search_path = '' as $$
  select base_url from public.site_settings where id = 1
$$;
revoke all on function public.site_url() from public, anon, authenticated;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
begin
  perform cron.unschedule('flight-watch') where exists (select 1 from cron.job where jobname = 'flight-watch');
  perform cron.schedule('flight-watch', '*/10 * * * *', $job$
    select net.http_get(
      url := public.site_url() || '/api/flight-watch',
      headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
      timeout_milliseconds := 60000
    );
  $job$);

  perform cron.unschedule('email-run') where exists (select 1 from cron.job where jobname = 'email-run');
  perform cron.schedule('email-run', '*/10 * * * *', $job$
    select net.http_get(
      url := public.site_url() || '/api/email?op=run',
      headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
      timeout_milliseconds := 60000
    );
  $job$);

  perform cron.unschedule('explore-index') where exists (select 1 from cron.job where jobname = 'explore-index');
  perform cron.schedule('explore-index', '*/2 * * * *', $job$
    select net.http_get(
      url := public.site_url() || '/api/explore-index',
      headers := jsonb_build_object('x-watch-key', (select key from public.flight_watch_key where id = 1)),
      timeout_milliseconds := 60000
    )
    where exists (select 1 from public.explore_index_queue where next_try_at <= now())
       or exists (select 1 from public.explore_trips where stale)
       or exists (select 1 from public.explore_trips where version < (select max(version) from public.explore_trips));
  $job$);
end;
$$;

notify pgrst, 'reload schema';
