-- 👍 / 👎 on AI answers (trip drafts, draft changes, trip assistant answers), and "Try again".
-- Each rating keeps a copy of what was asked and what the AI said, so we can see what goes wrong and
-- tune the prompts and models. People only see their own ratings; admins see all of them (Admin → AI).
-- Safe to run more than once.

create table if not exists public.ai_feedback (
  id bigserial primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('draft', 'change', 'assistant')),
  rating smallint not null check (rating in (-1, 1)),
  reason text check (char_length(reason) <= 500),
  prompt text check (char_length(prompt) <= 2000),     -- what they asked
  answer jsonb,                                        -- what the AI said (reply text, or the draft)
  model text,
  ref text,                                            -- the draft or message id it rates
  regenerated boolean not null default false,          -- they tapped Try again
  created_at timestamptz not null default now()
);
create index if not exists ai_feedback_created on public.ai_feedback (created_at desc);
-- One rating per person per answer (rows without a ref never clash: nulls are distinct).
create unique index if not exists ai_feedback_one_per_answer on public.ai_feedback (user_id, kind, ref);

alter table public.ai_feedback enable row level security;
drop policy if exists "ai feedback: read own or admin" on public.ai_feedback;
create policy "ai feedback: read own or admin" on public.ai_feedback for select to authenticated
  using (user_id = auth.uid() or coalesce(public.is_admin(), false));
drop policy if exists "ai feedback: add own" on public.ai_feedback;
create policy "ai feedback: add own" on public.ai_feedback for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "ai feedback: change own" on public.ai_feedback;
create policy "ai feedback: change own" on public.ai_feedback for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.ai_feedback to authenticated;
grant usage, select on sequence public.ai_feedback_id_seq to authenticated;

notify pgrst, 'reload schema';
