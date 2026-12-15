-- Notifications: the 🔔 in the top bar, its feed at /notifications, and fare alert matches.
--
-- notifications        one row per thing to tell someone: a fare alert match, a trip invite, a reply to their
--                      chat message, a to-do given to them, a travel friend request (or its yes).
--                      Private: each person reads only their own and can only mark them read or delete them.
--                      Rows are written by the server's alert matcher (service role, api/alerts-check.ts) and
--                      by the triggers below, never by the app directly.
-- fare_alert_matches   which fares an alert has already told someone about, so the same fare isn't sent twice
--                      (it is sent again only if its price drops 10% or more). Server only.
-- fare_alerts          gains email (send an email as well as the 🔔), last_match_count and check_note (what the
--                      last check found, or why it couldn't check, e.g. "Points seats: waiting for live award data").
--
-- Triggers never block what they're attached to: if making a notification fails, the invite, reply, to-do or
-- friend request still saves.
-- Needs fare-alerts.sql, trip-todos.sql and comment-replies.sql first. Safe to run more than once.

-- 1. The feed ---------------------------------------------------------------------------------------------

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- fare_alert | points_alert | trip_invite | comment_reply | todo | friend_request | friend_accepted | test
  kind text not null check (char_length(kind) <= 30),
  title text not null check (char_length(title) <= 200),
  body text check (char_length(body) <= 600),
  -- Where a tap goes inside the app (/trips/<id>, /people, /alerts…).
  href text check (char_length(href) <= 300),
  -- Extra bits for the card: fares with their booking links, the alert id, a photo.
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 8000),
  actor_id uuid references public.profiles (id) on delete set null,
  -- One notification per thing: a repeat with the same key is ignored.
  dedupe_key text not null check (char_length(dedupe_key) <= 200),
  read_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dedupe_key)
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists "notifications own read" on public.notifications;
create policy "notifications own read" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "notifications own delete" on public.notifications;
create policy "notifications own delete" on public.notifications for delete to authenticated using (user_id = auth.uid());

grant select, delete on public.notifications to authenticated;
-- Reading them is the only change people make, through this function.
create or replace function public.mark_notifications_read(ids uuid[] default null) returns integer
language plpgsql security definer set search_path = public as $$
declare
  n integer;
begin
  update notifications set read_at = now()
   where user_id = auth.uid() and read_at is null and (ids is null or id = any(ids));
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

-- Keep the feed small: anything read and older than 90 days, or anything older than a year, goes.
create or replace function public.prune_notifications() returns integer
language plpgsql security definer set search_path = public as $$
declare
  n integer;
begin
  delete from notifications
   where (read_at is not null and created_at < now() - interval '90 days') or created_at < now() - interval '365 days';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.prune_notifications() from public, anon, authenticated;

-- Short name for a line: "Jess M." (first name and last initial), like the rest of the app.
create or replace function public.short_name(person uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    nullif(btrim(
      coalesce(nullif(btrim(p.first_name), ''), split_part(btrim(p.name), ' ', 1))
      || coalesce(' ' || left(nullif(btrim(coalesce(nullif(btrim(p.last_name), ''),
           nullif(regexp_replace(btrim(p.name), '^\S+\s*', ''), ''))), ''), 1) || '.', '')
    ), ''),
    'Someone')
  from profiles p where p.id = person;
$$;
revoke all on function public.short_name(uuid) from public, anon, authenticated;

create or replace function public.notify(
  p_user uuid, p_kind text, p_title text, p_body text, p_href text, p_key text, p_actor uuid default null, p_data jsonb default '{}'::jsonb
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user is null or p_user = p_actor then return; end if;
  insert into notifications (user_id, kind, title, body, href, dedupe_key, actor_id, data)
  values (p_user, p_kind, left(p_title, 200), left(p_body, 600), p_href, left(p_key, 200), p_actor, coalesce(p_data, '{}'::jsonb))
  on conflict (user_id, dedupe_key) do nothing;
exception when others then
  -- A notification must never stop the thing that caused it.
  null;
end;
$$;
revoke all on function public.notify(uuid, text, text, text, text, text, uuid, jsonb) from public, anon, authenticated;

-- 2. Trip invites -----------------------------------------------------------------------------------------

create or replace function public.notify_trip_invite() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t record;
begin
  if new.rsvp <> 'invited' then return new; end if;
  if tg_op = 'UPDATE' and old.rsvp = 'invited' then return new; end if;
  select id, title into t from trips where id = new.trip_id;
  perform notify(new.user_id, 'trip_invite',
    coalesce(short_name(new.invited_by), 'Someone') || ' invited you to ' || coalesce(t.title, 'a trip'),
    'Say if you''re going, maybe or can''t make it.', '/trips/' || new.trip_id, 'invite:' || new.trip_id, new.invited_by,
    jsonb_build_object('tripId', new.trip_id));
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_trip_invite on public.trip_members;
create trigger notify_trip_invite after insert or update of rsvp on public.trip_members
  for each row execute function public.notify_trip_invite();

-- 3. Replies in trip chat ---------------------------------------------------------------------------------

create or replace function public.notify_comment_reply() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  top record;
  t record;
begin
  if new.parent_id is null then return new; end if;
  select id, user_id into top from trip_comments where id = new.parent_id;
  select id, title into t from trips where id = new.trip_id;
  perform notify(top.user_id, 'comment_reply',
    short_name(new.user_id) || ' replied on ' || coalesce(t.title, 'your trip'),
    left(btrim(new.body), 160), '/trips/' || new.trip_id, 'reply:' || new.id, new.user_id,
    jsonb_build_object('tripId', new.trip_id, 'commentId', new.id));
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_comment_reply on public.trip_comments;
create trigger notify_comment_reply after insert on public.trip_comments
  for each row execute function public.notify_comment_reply();

-- 4. To-dos given to someone ------------------------------------------------------------------------------

create or replace function public.notify_todo() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t record;
  who uuid := coalesce(auth.uid(), new.created_by);
begin
  if new.assignee is null or new.done_at is not null then return new; end if;
  if tg_op = 'UPDATE' and old.assignee is not distinct from new.assignee then return new; end if;
  select id, title into t from trips where id = new.trip_id;
  perform notify(new.assignee, 'todo',
    short_name(who) || ' gave you a to-do on ' || coalesce(t.title, 'a trip'),
    new.title || coalesce(' · by ' || to_char(new.due, 'Mon FMDD'), ''),
    '/trips/' || new.trip_id, 'todo:' || new.id || ':' || new.assignee, who,
    jsonb_build_object('tripId', new.trip_id, 'todoId', new.id));
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_todo on public.trip_todos;
create trigger notify_todo after insert or update of assignee on public.trip_todos
  for each row execute function public.notify_todo();

-- 5. Travel friends ---------------------------------------------------------------------------------------

create or replace function public.notify_friendship() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    perform notify(new.addressee_id, 'friend_request', short_name(new.requester_id) || ' wants to be travel friends',
      'Travel friends can see each other''s trips and add each other to plans.', '/people',
      'friend:' || new.requester_id, new.requester_id, '{}'::jsonb);
  elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status = 'pending' then
    perform notify(new.requester_id, 'friend_accepted', short_name(new.addressee_id) || ' is now your travel friend',
      null, '/people/' || new.addressee_id, 'friend-yes:' || new.addressee_id, new.addressee_id, '{}'::jsonb);
  end if;
  return new;
exception when others then
  return new;
end;
$$;
drop trigger if exists notify_friendship on public.friendships;
create trigger notify_friendship after insert or update of status on public.friendships
  for each row execute function public.notify_friendship();

-- 6. Fare alerts: email switch, last check result, and what's been sent -----------------------------------

alter table public.fare_alerts add column if not exists email boolean not null default true;
alter table public.fare_alerts add column if not exists last_match_count integer;
alter table public.fare_alerts add column if not exists check_note text check (char_length(check_note) <= 200);

create table if not exists public.fare_alert_matches (
  alert_id uuid not null references public.fare_alerts (id) on delete cascade,
  -- "LIS-2027-03-04-2027-03-14": destination and dates.
  fare_key text not null check (char_length(fare_key) <= 80),
  price integer not null,
  sent_at timestamptz not null default now(),
  primary key (alert_id, fare_key)
);
alter table public.fare_alert_matches enable row level security;
-- No policies: only the server (service role) reads and writes this.

notify pgrst, 'reload schema';

-- Undo:
--   drop table public.fare_alert_matches; drop table public.notifications;
--   alter table public.fare_alerts drop column email, drop column last_match_count, drop column check_note;
--   drop trigger notify_trip_invite on public.trip_members; drop trigger notify_comment_reply on public.trip_comments;
--   drop trigger notify_todo on public.trip_todos; drop trigger notify_friendship on public.friendships;
