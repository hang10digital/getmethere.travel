-- Help & support (2026-12-13): anyone, signed in or not, can open a support request from /support.
-- Each request is a ticket with a thread of messages. People see their own tickets (signed-out
-- people through a private link), admins see all of them in Admin → Support and reply there.
--
-- Email is not sent yet. Every message is queued for email (support_messages.email_status =
-- 'queued') and the support_outbox view lists what is waiting, with who it should go to. When
-- GoHighLevel (or any mailer) is connected it reads support_outbox with the service role key, or a
-- Supabase Database Webhook on support_messages inserts calls it, then sets email_status to 'sent'
-- or 'failed'. Before switching it on, run this so old messages aren't emailed late:
--   update public.support_messages set email_status = 'skipped' where email_status = 'queued';
--
-- Every write goes through the functions below; people can't insert or edit rows directly.
-- Text limits match src/lib/limits.ts (subject 120, message 4000, name 60, email 254).
-- Safe to run more than once.

-- ---------- Tables ----------

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  topic text not null default 'question',
  subject text not null,
  status text not null default 'open',
  page text, -- the page they came from, if any
  access_key uuid not null default gen_random_uuid(), -- the private link for people without an account
  last_message_at timestamptz not null default now(),
  last_from_admin boolean not null default false,
  user_seen_at timestamptz,
  admin_seen_at timestamptz,
  external_ref text, -- e.g. the GoHighLevel contact or conversation id, once connected
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint support_tickets_topic check (topic in ('question', 'problem', 'account', 'feedback', 'other')),
  constraint support_tickets_status check (status in ('open', 'answered', 'closed')),
  constraint support_tickets_name_length check (char_length(name) between 1 and 60),
  constraint support_tickets_email_length check (char_length(email) between 3 and 254),
  constraint support_tickets_subject_length check (char_length(subject) between 1 and 120),
  constraint support_tickets_page_length check (char_length(page) <= 300),
  constraint support_tickets_external_ref_length check (char_length(external_ref) <= 200)
);

create index if not exists support_tickets_user_idx on public.support_tickets (user_id, last_message_at desc);
create index if not exists support_tickets_status_idx on public.support_tickets (status, last_message_at desc);
create index if not exists support_tickets_email_idx on public.support_tickets (lower(email), created_at desc);

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  from_admin boolean not null default false,
  body text not null,
  email_status text not null default 'queued',
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint support_messages_body_length check (char_length(body) between 1 and 4000),
  constraint support_messages_email_status check (email_status in ('queued', 'sent', 'failed', 'skipped'))
);

create index if not exists support_messages_ticket_idx on public.support_messages (ticket_id, created_at);
create index if not exists support_messages_outbox_idx on public.support_messages (created_at) where email_status = 'queued';

-- ---------- Who can read what ----------

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;

revoke all on public.support_tickets from anon, authenticated;
revoke all on public.support_messages from anon, authenticated;
grant select on public.support_tickets to authenticated;
grant select on public.support_messages to authenticated;

drop policy if exists support_tickets_read on public.support_tickets;
create policy support_tickets_read on public.support_tickets for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists support_messages_read on public.support_messages;
create policy support_messages_read on public.support_messages for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid())
  );

-- ---------- Helpers ----------

-- May the caller (an admin, the owner, or someone holding the private link) act on this ticket?
create or replace function public.support_can_access(t public.support_tickets, key uuid)
  returns boolean language sql stable security definer set search_path to 'public'
as $$
  select is_admin() or (auth.uid() is not null and t.user_id = auth.uid()) or (key is not null and t.access_key = key);
$$;
revoke all on function public.support_can_access(public.support_tickets, uuid) from public, anon, authenticated;

-- ---------- Open a request ----------

create or replace function public.create_support_ticket(
  p_name text,
  p_email text,
  p_topic text,
  p_subject text,
  p_body text,
  p_page text default null,
  p_website text default null -- a hidden field people never fill in; bots do
) returns json
  language plpgsql security definer set search_path to 'public'
as $$
declare
  uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_subject text := btrim(coalesce(p_subject, ''));
  v_body text := btrim(coalesce(p_body, ''));
  t support_tickets%rowtype;
begin
  if coalesce(p_website, '') <> '' then
    return json_build_object('id', null, 'number', 0, 'access_key', null); -- quietly drop bot posts
  end if;

  -- Signed in: the account's own email and name, so replies reach the right person.
  if uid is not null then
    select lower(u.email) into v_email from auth.users u where u.id = uid;
    if v_name = '' then select p.name into v_name from profiles p where p.id = uid; end if;
  end if;

  if v_name = '' then raise exception 'Please add your name.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please check your email address.'; end if;
  if v_subject = '' then raise exception 'Please add a subject.'; end if;
  if v_body = '' then raise exception 'Please write a message.'; end if;
  if char_length(v_name) > 60 or char_length(v_email) > 254 or char_length(v_subject) > 120 or char_length(v_body) > 4000 then
    raise exception 'That is a bit long. Please shorten it.';
  end if;
  if coalesce(p_topic, '') not in ('question', 'problem', 'account', 'feedback', 'other') then p_topic := 'other'; end if;

  -- Spam guards: a few requests per email a day, and a ceiling on anonymous requests an hour.
  if (select count(*) from support_tickets where lower(email) = v_email and created_at > now() - interval '1 day') >= 5 then
    raise exception 'You have sent a few requests today. We will get back to you on those first.';
  end if;
  if uid is null and (select count(*) from support_tickets where user_id is null and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'We are getting a lot of requests right now. Please try again in a little while.';
  end if;
  if uid is not null and is_suspended(uid) then raise exception 'This account is suspended.'; end if;

  insert into support_tickets (user_id, name, email, topic, subject, page, user_seen_at)
    values (uid, v_name, v_email, p_topic, v_subject, left(nullif(btrim(coalesce(p_page, '')), ''), 300), now())
    returning * into t;
  insert into support_messages (ticket_id, author_id, from_admin, body) values (t.id, uid, false, v_body);

  return json_build_object('id', t.id, 'number', t.number, 'access_key', t.access_key);
end;
$$;
revoke all on function public.create_support_ticket(text, text, text, text, text, text, text) from public;
grant execute on function public.create_support_ticket(text, text, text, text, text, text, text) to anon, authenticated;

-- ---------- Read one request through its private link (people without an account) ----------

create or replace function public.support_ticket_by_key(p_ticket uuid, p_key uuid)
  returns json language plpgsql security definer set search_path to 'public'
as $$
declare
  t support_tickets%rowtype;
begin
  select * into t from support_tickets where id = p_ticket and access_key = p_key;
  if t.id is null then return null; end if;
  update support_tickets set user_seen_at = now() where id = t.id;
  return json_build_object(
    'ticket', json_build_object(
      'id', t.id, 'number', t.number, 'user_id', t.user_id, 'name', t.name, 'email', t.email, 'topic', t.topic,
      'subject', t.subject, 'status', t.status, 'page', t.page, 'last_message_at', t.last_message_at,
      'last_from_admin', t.last_from_admin, 'user_seen_at', now(), 'admin_seen_at', null, 'created_at', t.created_at),
    'messages', coalesce((
      select json_agg(json_build_object('id', m.id, 'ticket_id', m.ticket_id, 'from_admin', m.from_admin, 'body', m.body, 'created_at', m.created_at) order by m.created_at)
      from support_messages m where m.ticket_id = t.id), '[]'::json));
end;
$$;
revoke all on function public.support_ticket_by_key(uuid, uuid) from public;
grant execute on function public.support_ticket_by_key(uuid, uuid) to anon, authenticated;

-- ---------- Reply ----------

create or replace function public.reply_support_ticket(p_ticket uuid, p_body text, p_key uuid default null)
  returns void language plpgsql security definer set search_path to 'public'
as $$
declare
  t support_tickets%rowtype;
  v_body text := btrim(coalesce(p_body, ''));
  admin boolean := is_admin();
begin
  select * into t from support_tickets where id = p_ticket;
  if t.id is null or not support_can_access(t, p_key) then raise exception 'Support request not found.'; end if;
  if v_body = '' then raise exception 'Please write a message.'; end if;
  if char_length(v_body) > 4000 then raise exception 'That is a bit long. Please shorten it.'; end if;

  -- An admin replying to someone else's ticket replies as support; on their own ticket, as the person.
  if admin and (t.user_id is distinct from auth.uid()) then
    insert into support_messages (ticket_id, author_id, from_admin, body) values (t.id, auth.uid(), true, v_body);
    update support_tickets set status = 'answered', last_message_at = now(), last_from_admin = true,
      admin_seen_at = now(), updated_at = now() where id = t.id;
    perform log_admin('support_reply', t.user_id, null, '#' || t.number || ' ' || t.subject);
  else
    if (select count(*) from support_messages where ticket_id = t.id and not from_admin and created_at > now() - interval '10 minutes') >= 10 then
      raise exception 'That is a lot of messages at once. Please wait a few minutes.';
    end if;
    insert into support_messages (ticket_id, author_id, from_admin, body) values (t.id, auth.uid(), false, v_body);
    update support_tickets set status = 'open', last_message_at = now(), last_from_admin = false,
      user_seen_at = now(), updated_at = now() where id = t.id;
  end if;
end;
$$;
revoke all on function public.reply_support_ticket(uuid, text, uuid) from public;
grant execute on function public.reply_support_ticket(uuid, text, uuid) to anon, authenticated;

-- ---------- Close or reopen ----------

create or replace function public.set_support_status(p_ticket uuid, p_status text, p_key uuid default null)
  returns void language plpgsql security definer set search_path to 'public'
as $$
declare
  t support_tickets%rowtype;
begin
  select * into t from support_tickets where id = p_ticket;
  if t.id is null or not support_can_access(t, p_key) then raise exception 'Support request not found.'; end if;
  if p_status not in ('open', 'answered', 'closed') then raise exception 'Unknown status.'; end if;
  -- People can close their own request or reopen it; only admins mark one answered.
  if p_status = 'answered' and not is_admin() then raise exception 'Not allowed.'; end if;
  update support_tickets set status = p_status, updated_at = now() where id = t.id;
  if is_admin() and t.user_id is distinct from auth.uid() then
    perform log_admin(case p_status when 'closed' then 'support_close' else 'support_reopen' end, t.user_id, null, '#' || t.number || ' ' || t.subject);
  end if;
end;
$$;
revoke all on function public.set_support_status(uuid, text, uuid) from public;
grant execute on function public.set_support_status(uuid, text, uuid) to anon, authenticated;

-- ---------- Seen (for the unread dots) ----------

create or replace function public.mark_support_seen(p_ticket uuid)
  returns void language plpgsql security definer set search_path to 'public'
as $$
begin
  if auth.uid() is null then return; end if;
  update support_tickets set user_seen_at = now() where id = p_ticket and user_id = auth.uid();
  if is_admin() then update support_tickets set admin_seen_at = now() where id = p_ticket; end if;
end;
$$;
revoke all on function public.mark_support_seen(uuid) from public, anon;
grant execute on function public.mark_support_seen(uuid) to authenticated;

-- ---------- Admin: delete spam ----------

create or replace function public.admin_delete_support_ticket(p_ticket uuid)
  returns void language plpgsql security definer set search_path to 'public'
as $$
declare
  t support_tickets%rowtype;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into t from support_tickets where id = p_ticket;
  if t.id is null then return; end if;
  perform log_admin('support_delete', t.user_id, null, '#' || t.number || ' ' || t.subject);
  delete from support_tickets where id = t.id;
end;
$$;
revoke all on function public.admin_delete_support_ticket(uuid) from public, anon;
grant execute on function public.admin_delete_support_ticket(uuid) to authenticated;

-- ---------- Email outbox (for GoHighLevel later; service role only) ----------

create or replace view public.support_outbox with (security_invoker = true) as
select
  m.id as message_id,
  t.id as ticket_id,
  t.number,
  t.subject,
  t.topic,
  case when m.from_admin then 'requester' else 'support' end as send_to, -- 'support' = your own inbox
  t.name,
  t.email,
  t.access_key, -- builds the private link: /support/<ticket_id>?key=<access_key>
  m.body,
  m.created_at
from public.support_messages m
join public.support_tickets t on t.id = m.ticket_id
where m.email_status = 'queued';

revoke all on public.support_outbox from public, anon, authenticated;
