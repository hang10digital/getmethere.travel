-- Ask AI (2026-12-15): a general travel chat at /ask (a tab on the AI Planner). Each conversation is
-- private to the person asking: nobody else, not even other planners, can read it. We keep each person's last
-- 30 conversations, and none older than 90 days (tidied whenever they ask something new).
-- Run after ai-credits.sql and ai-feedback.sql. Safe to run more than once.

create table if not exists public.ai_ask_messages (
  id bigserial primary key,
  chat_id uuid not null,                                          -- one conversation (made by the app)
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 8000),
  cards jsonb check (cards is null or (jsonb_typeof(cards) = 'array' and pg_column_size(cards) < 60000)),
  created_at timestamptz not null default now()
);
create index if not exists ai_ask_messages_user on public.ai_ask_messages (user_id, created_at desc);
create index if not exists ai_ask_messages_chat on public.ai_ask_messages (chat_id, created_at);

alter table public.ai_ask_messages enable row level security;
drop policy if exists "own ask chats: read" on public.ai_ask_messages;
create policy "own ask chats: read" on public.ai_ask_messages for select to authenticated using (user_id = auth.uid());
drop policy if exists "own ask chats: add" on public.ai_ask_messages;
create policy "own ask chats: add" on public.ai_ask_messages for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "own ask chats: delete" on public.ai_ask_messages;
create policy "own ask chats: delete" on public.ai_ask_messages for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.ai_ask_messages to authenticated;
grant usage on sequence public.ai_ask_messages_id_seq to authenticated;

-- Keep the last 30 conversations per person, none older than 90 days.
create or replace function public.ai_ask_trim() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role <> 'user' then return null; end if;
  delete from ai_ask_messages m
   where m.user_id = new.user_id
     and (m.created_at < now() - interval '90 days'
          or m.chat_id in (
            select c.chat_id from (
              select chat_id, max(created_at) as last from ai_ask_messages where user_id = new.user_id group by chat_id
            ) c order by c.last desc offset 30));
  return null;
end $$;
drop trigger if exists ai_ask_trim on public.ai_ask_messages;
create trigger ai_ask_trim after insert on public.ai_ask_messages for each row execute function public.ai_ask_trim();

-- Your recent conversations: the first question as the title, newest first.
create or replace function public.ai_ask_chats(p_limit int default 30)
returns table (chat_id uuid, title text, messages bigint, last_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  select m.chat_id,
         (array_agg(m.content order by m.created_at) filter (where m.role = 'user'))[1] as title,
         count(*) as messages,
         max(m.created_at) as last_at
  from public.ai_ask_messages m
  where m.user_id = auth.uid()
  group by m.chat_id
  order by max(m.created_at) desc
  limit least(greatest(p_limit, 1), 50)
$$;
revoke all on function public.ai_ask_chats(int) from public, anon;
grant execute on function public.ai_ask_chats(int) to authenticated;

-- 👍 / 👎 on Ask AI answers go in the same feedback table as the planner and assistant.
alter table public.ai_feedback drop constraint if exists ai_feedback_kind_check;
alter table public.ai_feedback add constraint ai_feedback_kind_check check (kind in ('draft', 'change', 'assistant', 'ask'));

notify pgrst, 'reload schema';
