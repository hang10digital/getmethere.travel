-- Getmethere.travel: add plans by forwarding booking emails. Paste into Supabase SQL Editor and click Run.
-- Safe to run more than once. Run after item-attachments.sql and ai-rollover.sql (trip-files.sql can run before or after).
--
-- Every trip gets its own private address (lisbon-3f9a1c2b7d4e@in.getmethere.travel), and everyone can
-- forward to plans@in.getmethere.travel, which files the booking into the trip whose dates fit (or a new one).
-- The webhook (api/email-in.ts) only accepts mail from the verified account email of someone who plans
-- the trip, reads it with AI (paid with AI credits) and keeps the plans as a pending import for the
-- planners to add with one tap. Attachments are saved to the trip's files straight away.
--
-- The webhook uses the service role key, so the helpers it calls are granted to service_role only.

begin;

-- 1. Each trip's secret address token. Only reached through trip_inbox_token().
create table if not exists public.trip_inboxes (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);
alter table public.trip_inboxes enable row level security;
revoke all on public.trip_inboxes from anon, authenticated;
grant select, insert, update, delete on public.trip_inboxes to service_role;

-- The trip's token, made the first time a planner asks. reset = a new address (the old one stops working).
create or replace function public.trip_inbox_token(p_trip uuid, p_reset boolean default false)
returns text
language plpgsql security definer set search_path = public as $$
declare
  fresh text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  t text;
begin
  if not coalesce(can_edit_trip(p_trip), false) then raise exception 'Only people planning this trip can see its email address.'; end if;
  if p_reset then
    update trip_inboxes set token = fresh, created_at = now() where trip_id = p_trip;
  end if;
  insert into trip_inboxes (trip_id, token) values (p_trip, fresh) on conflict (trip_id) do nothing;
  select token into t from trip_inboxes where trip_id = p_trip;
  return t;
end $$;
revoke all on function public.trip_inbox_token(uuid, boolean) from public, anon;
grant execute on function public.trip_inbox_token(uuid, boolean) to authenticated;

-- 2. Each email we received and what the AI found in it. Planners see a trip's imports; people always see their own.
create table if not exists public.email_imports (
  id uuid primary key default gen_random_uuid(),
  -- The email provider's id for the message, so a retried webhook never imports twice.
  email_id text not null unique,
  trip_id uuid references public.trips (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  from_email text not null default '',
  subject text not null default '',
  -- processing: being read. ready: plans waiting to be added. done: added or skipped. dismissed.
  -- not_travel: no bookings found. no_credits / needs_plan: not read (files still saved). failed: something broke.
  -- rejected: sent from an address that isn't a planner's verified email (nothing saved).
  status text not null default 'processing'
    check (status in ('processing', 'ready', 'done', 'dismissed', 'not_travel', 'no_credits', 'needs_plan', 'failed', 'rejected')),
  summary text not null default '',
  -- Plans in the AI's item shape (api/_ai.ts DraftItem plus booking fields), and the files saved from the email.
  items jsonb not null default '[]'::jsonb,
  files jsonb not null default '[]'::jsonb,
  -- Indexes of items already added (or skipped), so co-planners don't add them twice.
  handled int[] not null default '{}',
  credits int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists email_imports_trip_idx on public.email_imports (trip_id, created_at desc);
create index if not exists email_imports_user_idx on public.email_imports (user_id, created_at desc);

alter table public.email_imports enable row level security;
revoke all on public.email_imports from anon;
grant select, delete on public.email_imports to authenticated;
grant update (status, handled, updated_at) on public.email_imports to authenticated;
grant select, insert, update, delete on public.email_imports to service_role;

drop policy if exists "planners see email imports" on public.email_imports;
create policy "planners see email imports" on public.email_imports for select to authenticated
  using (user_id = auth.uid() or (trip_id is not null and public.can_edit_trip(trip_id)));

drop policy if exists "planners update email imports" on public.email_imports;
create policy "planners update email imports" on public.email_imports for update to authenticated
  using (trip_id is not null and public.can_edit_trip(trip_id))
  with check (trip_id is not null and public.can_edit_trip(trip_id));

drop policy if exists "planners delete email imports" on public.email_imports;
create policy "planners delete email imports" on public.email_imports for delete to authenticated
  using (user_id = auth.uid() or (trip_id is not null and public.can_edit_trip(trip_id)));

-- 3. Files from an email are saved to the trip first (item_id null, the trip's Files tab) and moved onto a
--    plan when it's added. Same rule as trip-files.sql: item_id may be empty. The insert policy is left as
--    trip-files.sql defines it; this adds moving a file onto a plan of the same trip.
alter table public.item_attachments alter column item_id drop not null;
grant update (item_id) on public.item_attachments to authenticated;
grant select, insert, update on public.item_attachments to service_role;

drop policy if exists "planners move attachments" on public.item_attachments;
create policy "planners move attachments" on public.item_attachments for update to authenticated
  using (public.can_edit_trip(trip_id))
  with check (
    public.can_edit_trip(trip_id)
    and (item_id is null or exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = item_attachments.trip_id))
  );

-- 4. Helpers for the webhook (service role only).

-- Runs the next statements as this traveller, so auth.uid() (AI credits, trip limits) means them.
create or replace function public.email_import_act_as(p_user uuid) returns void
language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', p_user::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
end $$;

-- The account whose verified email sent this, and its plan. Nothing for unknown or unconfirmed addresses.
create or replace function public.email_import_sender(p_from text)
returns table (user_id uuid, plan text)
language sql stable security definer set search_path = public, auth as $$
  select u.id, coalesce(p.plan::text, 'free')
    from auth.users u
    join public.profiles p on p.id = u.id
   where lower(u.email) = lower(trim(p_from))
     and u.email_confirmed_at is not null
   limit 1
$$;

-- The trip an address token belongs to.
create or replace function public.email_import_trip(p_token text)
returns uuid
language sql stable security definer set search_path = public as $$
  select trip_id from trip_inboxes where token = lower(trim(p_token))
$$;

-- Whether this traveller plans the trip (owner or a planner member).
create or replace function public.email_import_can_edit(p_trip uuid, p_user uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trips where id = p_trip and owner_id = p_user)
      or exists (select 1 from trip_members where trip_id = p_trip and user_id = p_user and role = 'planner')
$$;

-- AI credits the traveller has left (plan + rollover + extra).
create or replace function public.email_import_credits(p_user uuid)
returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform email_import_act_as(p_user);
  select coalesce(c.monthly_left, 0) + coalesce(c.extra, 0) into n from ai_credits_get() c;
  return coalesce(n, 0);
end $$;

-- Takes the credits an email cost. Returns what's left.
create or replace function public.email_import_spend(p_user uuid, p_amount int, p_note text)
returns int
language plpgsql security definer set search_path = public as $$
begin
  perform email_import_act_as(p_user);
  return ai_credits_spend(p_amount, p_note);
end $$;

-- For plans@: the traveller's trip whose dates best fit the booking (within 3 days either side), or null.
-- Trips with no dates yet count only when they were made in the last 30 days and there's nothing better.
create or replace function public.email_import_pick_trip(p_user uuid, p_start date, p_end date)
returns uuid
language sql stable security definer set search_path = public as $$
  with mine as (
    select t.id, t.start_date, t.end_date, t.created_at
      from trips t
     where t.owner_id = p_user
        or exists (select 1 from trip_members m where m.trip_id = t.id and m.user_id = p_user and m.role = 'planner')
  )
  select id from (
    select id, 0 as rank,
           -- Overlap in days (bigger is better), then the trip that starts closest.
           -(least(end_date, coalesce(p_end, p_start)) - greatest(start_date, p_start)) as score
      from mine
     where p_start is not null and start_date is not null
       and start_date - 3 <= coalesce(p_end, p_start) and coalesce(end_date, start_date) + 3 >= p_start
    union all
    select id, 1, -extract(epoch from created_at)::int
      from mine
     where start_date is null and created_at > now() - interval '30 days'
  ) x
  order by rank, score
  limit 1
$$;

-- Makes a new private trip for the traveller (plans@ with no trip that fits). Respects the trip limits.
create or replace function public.email_import_new_trip(p_user uuid, p_title text, p_destination text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  perform email_import_act_as(p_user);
  insert into trips (owner_id, title, destination, visibility, cover_emoji)
  values (p_user, left(coalesce(nullif(trim(p_title), ''), 'New trip'), 120), nullif(left(trim(coalesce(p_destination, '')), 120), ''), 'private', '✉️')
  returning id into t;
  return t;
end $$;

revoke all on function
  public.email_import_act_as(uuid),
  public.email_import_sender(text),
  public.email_import_trip(text),
  public.email_import_can_edit(uuid, uuid),
  public.email_import_credits(uuid),
  public.email_import_spend(uuid, int, text),
  public.email_import_pick_trip(uuid, date, date),
  public.email_import_new_trip(uuid, text, text)
from public, anon, authenticated;
grant execute on function
  public.email_import_act_as(uuid),
  public.email_import_sender(text),
  public.email_import_trip(text),
  public.email_import_can_edit(uuid, uuid),
  public.email_import_credits(uuid),
  public.email_import_spend(uuid, int, text),
  public.email_import_pick_trip(uuid, date, date),
  public.email_import_new_trip(uuid, text, text)
to service_role;

-- The webhook reads the AI model setting and links plans to catalog places as the service role.
grant select on public.site_content to service_role;

commit;
