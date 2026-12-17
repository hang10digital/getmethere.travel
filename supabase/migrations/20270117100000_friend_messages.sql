-- Messages between travel friends (Mark, 2026-12-17). Also saved as friend-messages.sql.
--
-- Direct messages, one to one, only between travel friends (an accepted friendship, see travel-friends.sql).
-- Free on every plan. Nobody can message a stranger, so there's nothing to moderate day to day; the rest is
-- self-moderation that needs no one watching:
--
--   user_blocks       who blocked whom. Blocking ends the travel friendship (and follows), hides your
--                     conversation with them and stops messages both ways. Reusable for anything social later.
--   content_reports   "Report" on a message or a person. Keeps a copy of the reported words (admins can't read
--                     private messages, only what was reported). Reusable: kind is free text so city Q&A, answers
--                     and trip comments can add their own kinds later.
--                     3+ different people reporting the same account in 30 days pauses its messaging on its own
--                     until an admin looks (Admin → Safety → Reports: Dismiss or Suspend).
--   dm_threads        one conversation per pair of people (user_a < user_b), with the latest message's preview.
--   dm_members        each person's side of it: unread count, when they last read it, muted, cleared.
--   dm_messages       the messages. Only the two people can read them. Text only, up to 2,000 characters.
--
-- Limits (keep in step with DM_LIMITS in src/lib/limits.ts): 20 messages a minute; 300 a day on Free and
-- 1,000 a day on paid plans; 20 reports a day. Sending needs a confirmed email and an account that isn't
-- suspended (guard_interaction from account-trust.sql).
--
-- The 🔔: one "Jess M. sent you a message" per conversation until you read it (more messages update it to
-- "sent you 3 messages"); muted conversations stay quiet. Emails and phone pushes go through the 10-minute
-- email run under a new "Messages" switch in Settings → Notifications (email only if still unread after 15 min).
--
-- Needs travel-friends.sql, notifications.sql, account-trust.sql and email-templates.sql first.
-- Safe to run more than once.

-- 1. Blocks -------------------------------------------------------------------------------------------------

create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks (blocked_id);
alter table public.user_blocks enable row level security;
drop policy if exists "blocks own read" on public.user_blocks;
create policy "blocks own read" on public.user_blocks for select to authenticated using (blocker_id = auth.uid());
revoke all on public.user_blocks from anon, authenticated;
grant select on public.user_blocks to authenticated;
grant select on public.user_blocks to service_role;

-- Either of the two has blocked the other. Internal: not callable from the app (it would tell you who blocked you).
create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from user_blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a));
$$;
revoke all on function public.is_blocked(uuid, uuid) from public, anon, authenticated;

create or replace function public.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from friendships f
    where f.status = 'accepted' and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;
revoke all on function public.are_friends(uuid, uuid) from public, anon, authenticated;

/** Blocks (or unblocks) someone. Blocking also ends the travel friendship and follows both ways. */
create or replace function public.block_user(p_user uuid, p_block boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if p_user is null or p_user = me then raise exception 'You can''t block yourself.' using errcode = 'P0001'; end if;
  if p_block then
    insert into user_blocks (blocker_id, blocked_id) values (me, p_user) on conflict do nothing;
    delete from friendships where (requester_id = me and addressee_id = p_user) or (requester_id = p_user and addressee_id = me);
    delete from follows where (follower_id = me and followee_id = p_user) or (follower_id = p_user and followee_id = me);
    if to_regclass('public.dm_members') is not null then
      update dm_members set unread = 0, read_at = now() where user_id = me and other_id = p_user;
      update notifications set read_at = now()
       where user_id = me and kind = 'message' and read_at is null and actor_id = p_user;
    end if;
  else
    delete from user_blocks where blocker_id = me and blocked_id = p_user;
  end if;
end;
$$;
revoke all on function public.block_user(uuid, boolean) from public, anon;
grant execute on function public.block_user(uuid, boolean) to authenticated;

-- People you've blocked, for Settings → Privacy and profiles.
create or replace function public.my_blocks() returns table (user_id uuid, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select blocked_id, created_at from user_blocks where blocker_id = auth.uid() order by created_at desc;
$$;
revoke all on function public.my_blocks() from public, anon;
grant execute on function public.my_blocks() to authenticated;

-- 2. Reports ------------------------------------------------------------------------------------------------

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  -- message | person (later: question, answer, trip_comment…)
  kind text not null check (char_length(kind) between 1 and 30),
  target_id text not null check (char_length(target_id) between 1 and 100),
  -- Whose content it is (the account the report is about).
  target_user uuid references auth.users (id) on delete cascade,
  reason text not null check (reason in ('spam', 'harassment', 'scam', 'inappropriate', 'other')),
  note text check (char_length(note) <= 500),
  -- A copy of the reported words, so the report still makes sense if they delete it.
  excerpt text check (char_length(excerpt) <= 2000),
  status text not null default 'open' check (status in ('open', 'dismissed', 'actioned')),
  handled_by uuid references auth.users (id) on delete set null,
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (reporter_id, kind, target_id)
);
create index if not exists content_reports_open_idx on public.content_reports (target_user, created_at desc) where status = 'open';
create index if not exists content_reports_reporter_idx on public.content_reports (reporter_id, created_at desc);
alter table public.content_reports enable row level security;
drop policy if exists "reports own read" on public.content_reports;
create policy "reports own read" on public.content_reports for select to authenticated using (reporter_id = auth.uid());
revoke all on public.content_reports from anon, authenticated;
grant select on public.content_reports to authenticated;
grant select, update on public.content_reports to service_role;

-- Different people with open reports about this account in the last 30 days.
create or replace function public.reports_against(u uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(distinct reporter_id)::integer from content_reports
   where target_user = u and status = 'open' and created_at > now() - interval '30 days';
$$;
revoke all on function public.reports_against(uuid) from public, anon, authenticated;

-- 3 or more different people reported them: messaging pauses until an admin dismisses the reports.
create or replace function public.messaging_paused(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.reports_against(u) >= 3;
$$;
revoke all on function public.messaging_paused(uuid) from public, anon, authenticated;

-- 3. Conversations ------------------------------------------------------------------------------------------

create table if not exists public.dm_threads (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  last_sender uuid,
  last_preview text check (char_length(last_preview) <= 160),
  check (user_a < user_b),
  unique (user_a, user_b)
);
alter table public.dm_threads enable row level security;
drop policy if exists "dm threads members read" on public.dm_threads;
create policy "dm threads members read" on public.dm_threads for select to authenticated using (auth.uid() in (user_a, user_b));
revoke all on public.dm_threads from anon, authenticated;
grant select on public.dm_threads to authenticated;
grant select on public.dm_threads to service_role;

create table if not exists public.dm_members (
  thread_id uuid not null references public.dm_threads (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  other_id uuid not null references auth.users (id) on delete cascade,
  unread integer not null default 0,
  read_at timestamptz,
  -- "Delete chat": messages before this are gone for you (the other person keeps theirs).
  cleared_at timestamptz,
  muted boolean not null default false,
  last_message_at timestamptz,
  primary key (thread_id, user_id)
);
create index if not exists dm_members_inbox_idx on public.dm_members (user_id, last_message_at desc);
alter table public.dm_members enable row level security;
drop policy if exists "dm members own read" on public.dm_members;
create policy "dm members own read" on public.dm_members for select to authenticated using (user_id = auth.uid());
revoke all on public.dm_members from anon, authenticated;
grant select on public.dm_members to authenticated;
grant select on public.dm_members to service_role;

create table if not exists public.dm_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.dm_threads (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists dm_messages_thread_idx on public.dm_messages (thread_id, created_at desc);
create index if not exists dm_messages_sender_idx on public.dm_messages (sender_id, created_at desc);
alter table public.dm_messages enable row level security;

-- Only the two people in the conversation (and not what they cleared).
create or replace function public.dm_can_read(p_thread uuid, p_at timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from dm_members m
     where m.thread_id = p_thread and m.user_id = auth.uid() and (m.cleared_at is null or p_at > m.cleared_at)
  );
$$;
revoke all on function public.dm_can_read(uuid, timestamptz) from public, anon;
grant execute on function public.dm_can_read(uuid, timestamptz) to authenticated;

drop policy if exists "dm messages members read" on public.dm_messages;
create policy "dm messages members read" on public.dm_messages for select to authenticated
  using (public.dm_can_read(thread_id, created_at));
drop policy if exists "dm messages send" on public.dm_messages;
create policy "dm messages send" on public.dm_messages for insert to authenticated
  with check (sender_id = auth.uid() and exists (select 1 from public.dm_members m where m.thread_id = dm_messages.thread_id and m.user_id = auth.uid()));
-- Unsend: your own messages only (a report keeps its own copy).
drop policy if exists "dm messages unsend" on public.dm_messages;
create policy "dm messages unsend" on public.dm_messages for delete to authenticated using (sender_id = auth.uid());
revoke all on public.dm_messages from anon, authenticated;
grant select, delete on public.dm_messages to authenticated;
grant insert (thread_id, sender_id, body) on public.dm_messages to authenticated;
grant select on public.dm_messages to service_role;

-- Before a message saves: friends only, no blocks, not paused, not too fast.
create or replace function public.dm_before_send() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  t record;
  other uuid;
  free boolean;
  n integer;
begin
  new.body := btrim(new.body);
  new.created_at := now();
  if me is null then return new; end if; -- SQL editor / server
  select * into t from dm_threads where id = new.thread_id;
  if t.id is null then raise exception 'That conversation is gone.' using errcode = 'P0001'; end if;
  other := case when t.user_a = me then t.user_b else t.user_a end;
  if me not in (t.user_a, t.user_b) then raise exception 'That conversation isn''t yours.' using errcode = 'P0001'; end if;
  if is_blocked(me, other) then
    raise exception 'You can''t message this person right now.' using errcode = 'P0001';
  end if;
  if not are_friends(me, other) then
    raise exception 'You can only message travel friends. Send a friend request first.' using errcode = 'P0001';
  end if;
  if messaging_paused(me) then
    raise exception 'Messaging is paused on your account while we look at some reports. Contact support if you think that''s a mistake.' using errcode = 'P0001';
  end if;
  select count(*) into n from dm_messages where sender_id = me and created_at > now() - interval '1 minute';
  if n >= 20 then
    raise exception 'Slow down: that''s a lot of messages in a minute. Try again shortly.' using errcode = 'P0001', hint = 'SLOW_DOWN';
  end if;
  -- Free (true) or paid (false); admins aren't limited.
  free := case when exists (select 1 from admins a where a.user_id = me) then null
               else coalesce((select p.plan::text = 'free' from profiles p where p.id = me), true) end;
  if free is not null then
    select count(*) into n from dm_messages where sender_id = me and created_at >= date_trunc('day', now());
    if n >= (case when free then 300 else 1000 end) then
      raise exception 'Slow down: you''ve sent a lot of messages today. Try again tomorrow.' using errcode = 'P0001', hint = 'SLOW_DOWN';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.dm_before_send() from public, anon, authenticated;
drop trigger if exists dm_before_send on public.dm_messages;
create trigger dm_before_send before insert on public.dm_messages for each row execute function public.dm_before_send();
-- Confirmed email and not suspended (account-trust.sql).
drop trigger if exists guard_interaction on public.dm_messages;
create trigger guard_interaction before insert on public.dm_messages for each row execute function public.guard_interaction();

-- After a message saves: the conversation's preview, unread counts and the 🔔.
create or replace function public.dm_after_send() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  t record;
  other uuid;
  quiet boolean;
  left_unread integer;
  note_id uuid;
  preview text := left(regexp_replace(new.body, '\s+', ' ', 'g'), 160);
begin
  select * into t from dm_threads where id = new.thread_id;
  other := case when t.user_a = new.sender_id then t.user_b else t.user_a end;
  update dm_threads set last_message_at = new.created_at, last_sender = new.sender_id, last_preview = preview where id = new.thread_id;
  update dm_members set last_message_at = new.created_at, unread = 0, read_at = new.created_at
   where thread_id = new.thread_id and user_id = new.sender_id;
  update dm_members set last_message_at = new.created_at, unread = unread + 1
   where thread_id = new.thread_id and user_id = other
   returning muted, unread into quiet, left_unread;
  if coalesce(quiet, false) then return new; end if;
  begin
    select id into note_id from notifications
     where user_id = other and kind = 'message' and read_at is null and data ->> 'threadId' = new.thread_id::text
     limit 1;
    if note_id is not null then
      update notifications
         set title = short_name(new.sender_id) || ' sent you ' || left_unread || ' messages', body = preview, created_at = now()
       where id = note_id;
    else
      perform notify(other, 'message', short_name(new.sender_id) || ' sent you a message', preview,
        '/messages/' || new.thread_id, 'dm:' || new.id, new.sender_id, jsonb_build_object('threadId', new.thread_id));
    end if;
  exception when others then
    null; -- a notification must never stop the message
  end;
  return new;
end;
$$;
revoke all on function public.dm_after_send() from public, anon, authenticated;
drop trigger if exists dm_after_send on public.dm_messages;
create trigger dm_after_send after insert on public.dm_messages for each row execute function public.dm_after_send();

-- Unsending the latest message puts the one before it back as the preview.
create or replace function public.dm_after_unsend() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  prev record;
begin
  select sender_id, body, created_at into prev from dm_messages where thread_id = old.thread_id order by created_at desc limit 1;
  update dm_threads
     set last_message_at = coalesce(prev.created_at, last_message_at),
         last_sender = prev.sender_id,
         last_preview = case when prev.body is null then null else left(regexp_replace(prev.body, '\s+', ' ', 'g'), 160) end
   where id = old.thread_id and last_message_at <= old.created_at;
  update dm_members set unread = greatest(unread - 1, 0)
   where thread_id = old.thread_id and user_id <> old.sender_id and unread > 0 and (read_at is null or read_at < old.created_at);
  return old;
end;
$$;
revoke all on function public.dm_after_unsend() from public, anon, authenticated;
drop trigger if exists dm_after_unsend on public.dm_messages;
create trigger dm_after_unsend after delete on public.dm_messages for each row execute function public.dm_after_unsend();

/** Opens (or finds) your conversation with a travel friend and returns its id. */
create or replace function public.dm_open(p_other uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a uuid;
  b uuid;
  tid uuid;
begin
  if me is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if p_other is null or p_other = me then raise exception 'Pick someone to message.' using errcode = 'P0001'; end if;
  a := least(me, p_other);
  b := greatest(me, p_other);
  select id into tid from dm_threads where user_a = a and user_b = b;
  if tid is not null then return tid; end if;
  if is_blocked(me, p_other) then raise exception 'You can''t message this person right now.' using errcode = 'P0001'; end if;
  if not are_friends(me, p_other) then
    raise exception 'You can only message travel friends. Send a friend request first.' using errcode = 'P0001';
  end if;
  insert into dm_threads (user_a, user_b) values (a, b) on conflict (user_a, user_b) do nothing returning id into tid;
  if tid is null then select id into tid from dm_threads where user_a = a and user_b = b; end if;
  insert into dm_members (thread_id, user_id, other_id) values (tid, me, p_other), (tid, p_other, me) on conflict do nothing;
  return tid;
end;
$$;
revoke all on function public.dm_open(uuid) from public, anon;
grant execute on function public.dm_open(uuid) to authenticated;

/** Marks a conversation read (and its 🔔). */
create or replace function public.dm_mark_read(p_thread uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update dm_members set unread = 0, read_at = now() where thread_id = p_thread and user_id = auth.uid();
  update notifications set read_at = now()
   where user_id = auth.uid() and kind = 'message' and read_at is null and data ->> 'threadId' = p_thread::text;
end;
$$;
revoke all on function public.dm_mark_read(uuid) from public, anon;
grant execute on function public.dm_mark_read(uuid) to authenticated;

/** Mute or unmute a conversation, or clear it ("Delete chat": hides it until a new message comes). */
create or replace function public.dm_set(p_thread uuid, p_muted boolean default null, p_clear boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  update dm_members
     set muted = coalesce(p_muted, muted),
         cleared_at = case when p_clear then now() else cleared_at end,
         unread = case when p_clear then 0 else unread end
   where thread_id = p_thread and user_id = auth.uid();
end;
$$;
revoke all on function public.dm_set(uuid, boolean, boolean) from public, anon;
grant execute on function public.dm_set(uuid, boolean, boolean) to authenticated;

/**
 * Your conversations, newest first: who with, the last message, unread count, muted, and whether you can
 * still send (still travel friends, nobody blocked). Leaves out people you blocked and chats you cleared.
 */
create or replace function public.dm_inbox(p_limit integer default 50, p_before timestamptz default null)
returns table (thread_id uuid, other_id uuid, last_message_at timestamptz, last_preview text, last_from_me boolean, unread integer, muted boolean, can_send boolean)
language sql stable security definer set search_path = public as $$
  select m.thread_id, m.other_id, m.last_message_at, t.last_preview, t.last_sender = auth.uid(), m.unread, m.muted,
         are_friends(auth.uid(), m.other_id) and not is_blocked(auth.uid(), m.other_id)
    from dm_members m
    join dm_threads t on t.id = m.thread_id
   where m.user_id = auth.uid()
     and m.last_message_at is not null
     and (m.cleared_at is null or m.last_message_at > m.cleared_at)
     and (p_before is null or m.last_message_at < p_before)
     and not exists (select 1 from user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = m.other_id)
   order by m.last_message_at desc
   limit least(greatest(coalesce(p_limit, 50), 1), 100);
$$;
revoke all on function public.dm_inbox(integer, timestamptz) from public, anon;
grant execute on function public.dm_inbox(integer, timestamptz) to authenticated;

/** One conversation's header: who with, muted, whether you can send. Null if it isn't yours. */
create or replace function public.dm_thread(p_thread uuid)
returns table (thread_id uuid, other_id uuid, muted boolean, can_send boolean, blocked_by_me boolean)
language sql stable security definer set search_path = public as $$
  select m.thread_id, m.other_id, m.muted,
         are_friends(auth.uid(), m.other_id) and not is_blocked(auth.uid(), m.other_id),
         exists (select 1 from user_blocks b where b.blocker_id = auth.uid() and b.blocked_id = m.other_id)
    from dm_members m where m.thread_id = p_thread and m.user_id = auth.uid();
$$;
revoke all on function public.dm_thread(uuid) from public, anon;
grant execute on function public.dm_thread(uuid) to authenticated;

-- 4. Reporting ----------------------------------------------------------------------------------------------

/**
 * Reports a message (p_kind 'message', p_target its id) or a person ('person', their id), optionally blocking
 * them too. You can only report a message you can read.
 */
create or replace function public.report_content(p_kind text, p_target text, p_reason text, p_note text default null, p_block boolean default false)
returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  who uuid;
  words text;
  n integer;
begin
  if me is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if p_reason not in ('spam', 'harassment', 'scam', 'inappropriate', 'other') then
    raise exception 'Pick a reason.' using errcode = 'P0001';
  end if;
  select count(*) into n from content_reports where reporter_id = me and created_at > now() - interval '1 day';
  if n >= 20 then raise exception 'Slow down: you''ve sent a lot of reports today. Try again tomorrow.' using errcode = 'P0001'; end if;
  if p_kind = 'message' then
    select m.sender_id, m.body into who, words from dm_messages m
     join dm_members mm on mm.thread_id = m.thread_id and mm.user_id = me
     where m.id = p_target::uuid;
    if who is null then raise exception 'That message is gone.' using errcode = 'P0001'; end if;
  elsif p_kind = 'person' then
    who := p_target::uuid;
    if not exists (select 1 from profiles where id = who) then raise exception 'We couldn''t find that traveller.' using errcode = 'P0001'; end if;
  else
    raise exception 'That can''t be reported.' using errcode = 'P0001';
  end if;
  if who = me then raise exception 'You can''t report yourself.' using errcode = 'P0001'; end if;
  insert into content_reports (reporter_id, kind, target_id, target_user, reason, note, excerpt)
  values (me, p_kind, p_target, who, p_reason, nullif(left(btrim(coalesce(p_note, '')), 500), ''), left(words, 2000))
  on conflict (reporter_id, kind, target_id) do update
    set reason = excluded.reason, note = coalesce(excluded.note, content_reports.note), status = 'open', created_at = now();
  if p_block then perform block_user(who, true); end if;
end;
$$;
revoke all on function public.report_content(text, text, text, text, boolean) from public, anon;
grant execute on function public.report_content(text, text, text, text, boolean) to authenticated;

-- 5. Admin → Safety → Reports ---------------------------------------------------------------------------------

/** Open reports, newest first, with how many people reported the same account and whether it's paused. */
create or replace function public.admin_reports(p_status text default 'open')
returns table (id uuid, kind text, target_id text, target_user uuid, target_name text, target_email text, reporter_id uuid, reporter_name text,
               reason text, note text, excerpt text, status text, created_at timestamptz, reporters integer, paused boolean, suspended boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return query
  select r.id, r.kind, r.target_id, r.target_user, tp.name, tu.email::text, r.reporter_id, rp.name,
         r.reason, r.note, r.excerpt, r.status, r.created_at, reports_against(r.target_user), messaging_paused(r.target_user),
         exists (select 1 from user_suspensions s where s.user_id = r.target_user)
    from content_reports r
    left join profiles tp on tp.id = r.target_user
    left join auth.users tu on tu.id = r.target_user
    left join profiles rp on rp.id = r.reporter_id
   where r.status = coalesce(p_status, 'open') or p_status = 'all'
   order by r.created_at desc
   limit 300;
end;
$$;
revoke all on function public.admin_reports(text) from public, anon;
grant execute on function public.admin_reports(text) to authenticated;

/** Dismiss reports (unpauses the account if no others are open), or suspend the accounts they're about. */
create or replace function public.admin_handle_reports(p_ids uuid[], p_action text) returns integer
language plpgsql security definer set search_path = public as $$
declare
  u uuid;
  n integer;
begin
  perform require_admin();
  if p_action not in ('dismiss', 'suspend') then raise exception 'Unknown action'; end if;
  if p_action = 'suspend' then
    for u in select distinct r.target_user from content_reports r where r.id = any(p_ids) and r.target_user is not null loop
      if u <> auth.uid() and not exists (select 1 from admins a where a.user_id = u) then
        perform admin_set_suspended(u, true, 'Reported by other travellers');
      end if;
    end loop;
  end if;
  update content_reports
     set status = case when p_action = 'dismiss' then 'dismissed' else 'actioned' end, handled_by = auth.uid(), handled_at = now()
   where id = any(p_ids) and status = 'open';
  get diagnostics n = row_count;
  perform log_admin(case when p_action = 'dismiss' then 'dismiss_reports' else 'suspend_reported' end, null, null, n || ' reports');
  return n;
end;
$$;
revoke all on function public.admin_handle_reports(uuid[], text) from public, anon;
grant execute on function public.admin_handle_reports(uuid[], text) to authenticated;

-- 6. The 🔔 category: messages get their own switch in Settings → Notifications ---------------------------------

-- Keep in step with KIND_CATEGORY in src/lib/email-templates.ts.
create or replace function public.notif_category(p_kind text) returns text
language sql immutable as $$
  select case
    when p_kind in ('trip_invite', 'comment_reply', 'todo') then 'trips'
    when p_kind in ('friend_request', 'friend_accepted', 'flight_share', 'flight_follow') then 'friends'
    when p_kind = 'message' then 'messages'
    when p_kind = 'flight' then 'flight_day'
    when p_kind in ('fare_alert', 'points_alert') then 'fare_deals'
    when p_kind = 'price_drop' then 'price_drops'
    when p_kind = 'entry' then 'travel_docs'
    when p_kind = 'news' then 'news'
  end;
$$;

-- 7. Live updates -------------------------------------------------------------------------------------------

do $$
begin
  begin
    alter publication supabase_realtime add table public.dm_messages;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.dm_members;
  exception when duplicate_object then null;
  end;
end;
$$;

notify pgrst, 'reload schema';
