-- Site switches move to their own table, plus tracking codes (thread "Add tracking code settings to admin").
-- Safe to run more than once.
--
-- Why: admin-tools.sql made "site_settings (key, value)", but site_url_setting.sql had already made a
-- site_settings table (id, base_url) for scheduled jobs. "create table if not exists" kept the old one, so
-- every admin switch save (Admin → Status switches, launch ticks, the site banner) failed with
-- "column key does not exist". The switches now live in site_switches; site_settings stays as it was for
-- site_url(), and its read grant for everyone (added by admin-tools.sql by mistake) is taken back.
--
-- New key 'tracking' (Admin → Tracking): Google Analytics 4, Google Tag Manager, Meta Pixel, Search Console
-- verification and code pasted for <head> / <body>. Everyone can read it, because the codes end up in every
-- page anyway. Only admins can write it (admin_set_setting).

create table if not exists public.site_switches (
  key text primary key check (key in ('pro_visible', 'clients_on_trips', 'banner', 'launch_ticks', 'tracking')),
  value jsonb not null check (pg_column_size(value) < 60000),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
-- If an earlier copy of this file made the table with fewer keys, widen the check.
alter table public.site_switches drop constraint if exists site_switches_key_check;
alter table public.site_switches add constraint site_switches_key_check
  check (key in ('pro_visible', 'clients_on_trips', 'banner', 'launch_ticks', 'tracking'));
alter table public.site_switches drop constraint if exists site_switches_value_check;
alter table public.site_switches add constraint site_switches_value_check
  check (pg_column_size(value) < case when key = 'tracking' then 60000 else 4000 end);

alter table public.site_switches enable row level security;
revoke all on public.site_switches from public, anon, authenticated;
grant select on public.site_switches to anon, authenticated;
drop policy if exists site_switches_read on public.site_switches;
create policy site_switches_read on public.site_switches for select using (true);

-- Put site_settings back the way site_url_setting.sql meant it: server only.
drop policy if exists site_settings_read on public.site_settings;
revoke all on public.site_settings from public, anon, authenticated;

-- Null value = back to the code's default.
create or replace function public.admin_set_setting(p_key text, p_value jsonb)
returns void
language plpgsql security definer set search_path to 'public'
as $$
begin
  perform require_admin();
  if p_key not in ('pro_visible', 'clients_on_trips', 'banner', 'launch_ticks', 'tracking') then raise exception 'Unknown setting'; end if;
  if p_value is null or p_value = 'null'::jsonb then
    delete from site_switches where key = p_key;
  else
    insert into site_switches (key, value, updated_by) values (p_key, p_value, auth.uid())
    on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();
  end if;
  if p_key = 'tracking' then
    perform log_admin('setting_tracking', null, null, 'tracking codes changed');
  elsif p_key <> 'launch_ticks' then
    perform log_admin('setting_' || p_key, null, null, left(coalesce(p_value::text, 'default'), 200));
  end if;
end;
$$;
revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;
