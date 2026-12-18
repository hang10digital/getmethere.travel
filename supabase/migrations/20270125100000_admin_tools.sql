-- Admin tools (thread "Let admin create user accounts", PR 610). Safe to run more than once.
--
-- 1. plan_grants        a plan given free until a date ("Explorer free until 1 March"). The day after, the
--                       account goes back to the plan it had, unless its plan changed in the meantime (paid).
--                       admin_grant_plan / admin_end_plan_grant / admin_plan_grant, expire_plan_grants() daily.
-- 2. site_settings      switches the site reads at start-up: pro_visible, clients_on_trips, banner, and the
--                       launch list's ticks. Everyone can read them (nothing private goes here); only
--                       admin_set_setting writes.
-- 3. broadcasts         "Message everyone": a 🔔 notification (kind 'news') for every account, and an email to
--                       the people who opted in to News and tips (sent by /api/email's 10-minute run, under
--                       the daily email cap). admin_broadcast / admin_broadcasts.

-- 1. Free plan until a date -------------------------------------------------------------------------------

create table if not exists public.plan_grants (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan public.plan_id not null,
  until date not null,
  revert_to public.plan_id not null,
  note text check (char_length(note) <= 200),
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.plan_grants enable row level security;
revoke all on public.plan_grants from public, anon, authenticated;

create or replace function public.admin_grant_plan(target uuid, new_plan public.plan_id, p_until date, p_note text default null)
returns void
language plpgsql security definer set search_path to 'public'
as $$
declare
  cur plan_id;
  prev plan_id;
begin
  perform require_admin();
  if p_until is null or p_until <= current_date then raise exception 'Pick a date after today'; end if;
  if p_until > current_date + 3660 then raise exception 'Pick a date within 10 years'; end if;
  select plan into cur from profiles where id = target;
  if not found then raise exception 'User not found'; end if;
  -- A second grant keeps the plan they had before the first one.
  select revert_to into prev from plan_grants where user_id = target;
  insert into plan_grants (user_id, plan, until, revert_to, note, granted_by)
  values (target, new_plan, p_until, coalesce(prev, cur), nullif(left(trim(coalesce(p_note, '')), 200), ''), auth.uid())
  on conflict (user_id) do update
    set plan = excluded.plan, until = excluded.until, note = excluded.note, granted_by = excluded.granted_by, created_at = now();
  update profiles set plan = new_plan where id = target;
  perform log_admin('grant_plan', target, null, new_plan || ' until ' || p_until::text);
end;
$$;
revoke all on function public.admin_grant_plan(uuid, public.plan_id, date, text) from public, anon;
grant execute on function public.admin_grant_plan(uuid, public.plan_id, date, text) to authenticated;

-- End it now: back to the plan they had (when they're still on the given one).
create or replace function public.admin_end_plan_grant(target uuid)
returns void
language plpgsql security definer set search_path to 'public'
as $$
declare
  g plan_grants;
begin
  perform require_admin();
  delete from plan_grants where user_id = target returning * into g;
  if g.user_id is null then return; end if;
  update profiles set plan = g.revert_to where id = target and plan = g.plan;
  perform log_admin('end_plan_grant', target, null, g.plan || ' → ' || g.revert_to);
end;
$$;
revoke all on function public.admin_end_plan_grant(uuid) from public, anon;
grant execute on function public.admin_end_plan_grant(uuid) to authenticated;

create or replace function public.admin_plan_grant(target uuid)
returns table (plan public.plan_id, until date, revert_to public.plan_id, note text, created_at timestamptz, granted_by_name text)
language plpgsql stable security definer set search_path to 'public'
as $$
begin
  perform require_admin();
  return query
    select g.plan, g.until, g.revert_to, g.note, g.created_at, p.name
    from plan_grants g left join profiles p on p.id = g.granted_by
    where g.user_id = target;
end;
$$;
revoke all on function public.admin_plan_grant(uuid) from public, anon;
grant execute on function public.admin_plan_grant(uuid) to authenticated;

-- Daily: grants whose last day has passed go back. If the plan changed since (they paid), it's left alone.
create or replace function public.expire_plan_grants()
returns int
language plpgsql security definer set search_path to 'public'
as $$
declare
  n int := 0;
  g plan_grants;
begin
  for g in delete from plan_grants where until < current_date returning * loop
    update profiles set plan = g.revert_to where id = g.user_id and plan = g.plan;
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke all on function public.expire_plan_grants() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('plan-grants') where exists (select 1 from cron.job where jobname = 'plan-grants');
    perform cron.schedule('plan-grants', '10 8 * * *', $job$select public.expire_plan_grants()$job$);
  end if;
end;
$$;

-- 2. Site switches ----------------------------------------------------------------------------------------

create table if not exists public.site_settings (
  key text primary key check (key in ('pro_visible', 'clients_on_trips', 'banner', 'launch_ticks')),
  value jsonb not null check (pg_column_size(value) < 4000),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from public, anon, authenticated;
grant select on public.site_settings to anon, authenticated;
drop policy if exists site_settings_read on public.site_settings;
create policy site_settings_read on public.site_settings for select using (true);

-- Null value = back to the code's default.
create or replace function public.admin_set_setting(p_key text, p_value jsonb)
returns void
language plpgsql security definer set search_path to 'public'
as $$
begin
  perform require_admin();
  if p_key not in ('pro_visible', 'clients_on_trips', 'banner', 'launch_ticks') then raise exception 'Unknown setting'; end if;
  if p_value is null or p_value = 'null'::jsonb then
    delete from site_settings where key = p_key;
  else
    insert into site_settings (key, value, updated_by) values (p_key, p_value, auth.uid())
    on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();
  end if;
  if p_key <> 'launch_ticks' then
    perform log_admin('setting_' || p_key, null, null, left(coalesce(p_value::text, 'default'), 200));
  end if;
end;
$$;
revoke all on function public.admin_set_setting(text, jsonb) from public, anon;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;

-- 3. Message everyone -------------------------------------------------------------------------------------

create table if not exists public.broadcasts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  body text check (char_length(body) <= 600),
  href text check (char_length(href) <= 300),
  to_bell boolean not null,
  to_email boolean not null,
  test boolean not null default false,
  people int not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.broadcasts enable row level security;
revoke all on public.broadcasts from public, anon, authenticated;

-- Sends now (bell) and queues the emails. Test = only to you, so you can see the bell card and the email.
-- The notifications_follow_prefs trigger drops it for people who turned News and tips off everywhere.
create or replace function public.admin_broadcast(p_title text, p_body text, p_href text, p_bell boolean, p_email boolean, p_test boolean)
returns int
language plpgsql security definer set search_path to 'public'
as $$
declare
  b broadcasts;
  n int;
begin
  perform require_admin();
  if char_length(trim(coalesce(p_title, ''))) = 0 then raise exception 'Write a title first'; end if;
  if not coalesce(p_bell, false) and not coalesce(p_email, false) then raise exception 'Pick the bell, email or both'; end if;
  if p_href is not null and p_href <> '' and p_href !~ '^/[^/]' and p_href !~ '^https://' then
    raise exception 'Links start with / (a page here) or https://';
  end if;
  insert into broadcasts (title, body, href, to_bell, to_email, test, created_by)
  values (left(trim(p_title), 120), nullif(left(trim(coalesce(p_body, '')), 600), ''), nullif(trim(coalesce(p_href, '')), ''),
          coalesce(p_bell, false), coalesce(p_email, false), coalesce(p_test, false), auth.uid())
  returning * into b;

  insert into notifications (user_id, kind, title, body, href, data, dedupe_key, emailed_at)
  select u.id, 'news', b.title, b.body, coalesce(b.href, '/notifications'),
         jsonb_build_object('broadcast', b.id, 'email', b.to_email, 'test', b.test),
         'broadcast:' || b.id::text,
         case when b.to_email then null else now() end
  from auth.users u
  where (not b.test or u.id = auth.uid())
    and not exists (select 1 from user_suspensions s where s.user_id = u.id)
  on conflict (user_id, dedupe_key) do nothing;
  get diagnostics n = row_count;

  -- Email only: keep it out of the bell.
  if not b.to_bell then
    update notifications set in_bell = false, read_at = now() where dedupe_key = 'broadcast:' || b.id::text;
  end if;
  update broadcasts set people = n where id = b.id;
  if not b.test then perform log_admin('broadcast', null, null, left(b.title, 200)); end if;
  return n;
end;
$$;
revoke all on function public.admin_broadcast(text, text, text, boolean, boolean, boolean) from public, anon;
grant execute on function public.admin_broadcast(text, text, text, boolean, boolean, boolean) to authenticated;

-- Past messages with how many got them (bell) and how many emails have gone so far.
create or replace function public.admin_broadcasts()
returns table (id uuid, title text, body text, href text, to_bell boolean, to_email boolean, test boolean, people int, emailed bigint, waiting bigint, created_at timestamptz, created_by_name text)
language plpgsql stable security definer set search_path to 'public'
as $$
begin
  perform require_admin();
  return query
    select b.id, b.title, b.body, b.href, b.to_bell, b.to_email, b.test, b.people,
      (select count(*) from notifications n where n.dedupe_key = 'broadcast:' || b.id::text and n.data ? 'emailed'),
      (select count(*) from notifications n where n.dedupe_key = 'broadcast:' || b.id::text and n.emailed_at is null),
      b.created_at, p.name
    from broadcasts b left join profiles p on p.id = b.created_by
    order by b.created_at desc
    limit 50;
end;
$$;
revoke all on function public.admin_broadcasts() from public, anon;
grant execute on function public.admin_broadcasts() to authenticated;

-- The email run marks what it actually sent (data.emailed) apart from what it skipped (opted out).
grant update (data) on public.notifications to service_role;

-- 4. GoHighLevel contact sync ------------------------------------------------------------------------------
-- Every real account is kept as a contact in GoHighLevel (when GHL_API_KEY + GHL_LOCATION_ID are set in Vercel),
-- tagged getmethere, plan-<plan>, news-email-on/off. /api/email's 10-minute run syncs what changed, and sends
-- "Message everyone" emails through GoHighLevel. A GoHighLevel unsubscribe turns News by email off here
-- (news_email_off, called by /api/email?op=ghl_unsub from a GoHighLevel workflow webhook).

create table if not exists public.ghl_contacts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  contact_id text not null check (char_length(contact_id) <= 100),
  email text,
  plan text,
  news_email boolean,
  synced_at timestamptz not null default now()
);
alter table public.ghl_contacts enable row level security;
revoke all on public.ghl_contacts from public, anon, authenticated;
grant select, insert, update, delete on public.ghl_contacts to service_role;

-- Accounts whose contact is missing or out of date. Sample and test accounts (@…getmethere.travel) are left out.
create or replace function public.ghl_pending(p_limit int default 50)
returns table (user_id uuid, email text, first_name text, last_name text, name text, plan text, news_email boolean, home_city text, created_at timestamptz, contact_id text, old_plan text)
language sql stable security definer set search_path to 'public'
as $$
  select u.id, u.email::text, p.first_name, p.last_name, p.name, p.plan::text, comm_wants(u.id, 'news', 'email'), p.home_city, u.created_at, g.contact_id, g.plan
  from auth.users u
  join profiles p on p.id = u.id
  left join ghl_contacts g on g.user_id = u.id
  where u.email is not null
    and u.email !~* '@(.+\.)?getmethere\.travel$'
    and (g.user_id is null
      or g.email is distinct from u.email::text
      or g.plan is distinct from p.plan::text
      or g.news_email is distinct from comm_wants(u.id, 'news', 'email'))
  order by u.created_at
  limit least(greatest(p_limit, 1), 200)
$$;
revoke all on function public.ghl_pending(int) from public, anon, authenticated;
grant execute on function public.ghl_pending(int) to service_role;

-- Someone unsubscribed in GoHighLevel: switch News and tips by email off for their account.
create or replace function public.news_email_off(p_email text)
returns boolean
language plpgsql security definer set search_path to 'public'
as $$
declare
  uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(trim(coalesce(p_email, ''))) limit 1;
  if uid is null then return false; end if;
  insert into notification_prefs (user_id, prefs)
  values (uid, jsonb_build_object('news', jsonb_build_object('email', false)))
  on conflict (user_id) do update
    set prefs = jsonb_set(notification_prefs.prefs, '{news}', coalesce(notification_prefs.prefs -> 'news', '{}'::jsonb) || '{"email": false}'::jsonb),
        updated_at = now();
  return true;
end;
$$;
revoke all on function public.news_email_off(text) from public, anon, authenticated;
grant execute on function public.news_email_off(text) to service_role;

-- 5. All payments, for Admin → Payments and its CSV ---------------------------------------------------------
create or replace function public.admin_all_payments(p_limit int default 500, p_before timestamptz default null)
returns table (id uuid, receipt_no bigint, user_id uuid, user_name text, user_email text, kind text, description text, amount_cents int, tax_cents int,
               currency text, status text, refunded_cents int, provider text, provider_ref text, plan text, credits int, created_at timestamptz)
language plpgsql stable security definer set search_path to 'public'
as $$
begin
  perform require_admin();
  return query
    select p.id, p.receipt_no, p.user_id, pr.name, u.email::text, p.kind, p.description, p.amount_cents, p.tax_cents,
           p.currency, p.status, p.refunded_cents, p.provider, p.provider_ref, p.plan, p.credits, p.created_at
    from payments p
    left join profiles pr on pr.id = p.user_id
    left join auth.users u on u.id = p.user_id
    where p_before is null or p.created_at < p_before
    order by p.created_at desc
    limit least(greatest(coalesce(p_limit, 500), 1), 5000);
end;
$$;
revoke all on function public.admin_all_payments(int, timestamptz) from public, anon;
grant execute on function public.admin_all_payments(int, timestamptz) to authenticated;
