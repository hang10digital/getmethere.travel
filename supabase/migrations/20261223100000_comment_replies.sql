-- Replies on trip chat messages (one level deep).
--
-- A message can start a thread of replies under it. Replies can't have replies of their own:
-- replying to a reply just adds to the same thread (the app @mentions the person you answered).
-- The database enforces that, so a reply always points at a top-level message on the same trip.
-- Safe to run more than once.

alter table public.trip_comments
  add column if not exists parent_id uuid references public.trip_comments(id) on delete cascade;

create index if not exists trip_comments_parent_idx on public.trip_comments (parent_id) where parent_id is not null;

-- Before a reply is saved: point it at the thread's top message, keep it on the same trip, and make it
-- about the same plan as the message it answers (so plan comment counts include replies).
create or replace function public.thread_reply()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  p record;
begin
  if new.parent_id is null then
    return new;
  end if;
  select id, trip_id, item_id, parent_id into p from trip_comments where id = new.parent_id;
  if not found then
    raise exception 'That message was deleted.';
  end if;
  if p.parent_id is not null then
    -- A reply to a reply joins the same thread.
    select id, trip_id, item_id, parent_id into p from trip_comments where id = p.parent_id;
  end if;
  if p.trip_id <> new.trip_id then
    raise exception 'Replies must be on the same trip.';
  end if;
  new.parent_id := p.id;
  new.item_id := p.item_id;
  return new;
end;
$$;
revoke all on function public.thread_reply() from public, anon, authenticated;

drop trigger if exists thread_reply on public.trip_comments;
create trigger thread_reply before insert on public.trip_comments for each row execute function public.thread_reply();

-- A message can't be moved into (or out of) a thread after it's posted.
create or replace function public.keep_thread()
returns trigger
language plpgsql
as $$
begin
  if new.parent_id is distinct from old.parent_id then
    raise exception 'A message can''t be moved to another thread.';
  end if;
  return new;
end;
$$;
drop trigger if exists keep_thread on public.trip_comments;
create trigger keep_thread before update on public.trip_comments for each row execute function public.keep_thread();

-- Unread counts per trip. "mentions" is now "for you": messages that @mention you, plus replies in a
-- thread you started. Same columns as before, so My trips keeps working unchanged.
create or replace function public.unread_trip_comments()
returns table(trip_id uuid, unread integer, mentions integer)
language sql
stable
security definer
set search_path = public
as $$
  select c.trip_id,
         count(*)::int,
         count(*) filter (
           where position('<@' || auth.uid()::text || '>' in c.body) > 0
              or (c.parent_id is not null and exists (select 1 from trip_comments t where t.id = c.parent_id and t.user_id = auth.uid()))
         )::int
  from trip_comments c
  left join trip_comment_reads r on r.trip_id = c.trip_id and r.user_id = auth.uid()
  where public.is_trip_member(c.trip_id)
    and c.user_id <> auth.uid()
    and c.created_at > coalesce(r.read_at, '-infinity')
  group by c.trip_id;
$$;
revoke all on function public.unread_trip_comments() from public;
grant execute on function public.unread_trip_comments() to authenticated;
