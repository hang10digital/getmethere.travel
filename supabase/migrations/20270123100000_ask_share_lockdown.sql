-- Shared Ask AI answers: readable by link only, not listable (security audit, 2026-12-18).
--
-- Before: the select policy was `using (true)`, so anyone with the public site key could list every
-- shared answer (question, reply, and the sharer's user id) in one request. The link id is meant to be
-- the secret. Now only the person who shared an answer can see it in the table, and everyone else opens
-- one answer at a time through shared_answer(id), which never returns the user id.
-- Safe to run more than once, and safe to run before or after the app update ships (the app falls back
-- to a plain read while this function is missing).

create or replace function public.shared_answer(p_id text)
returns table (id text, question text, reply text, cards jsonb, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select s.id, s.question, s.reply, s.cards, s.created_at
  from public.ai_ask_shares s
  where p_id ~ '^[A-Za-z0-9]{10}$' and s.id = p_id;
$$;
revoke all on function public.shared_answer(text) from public;
grant execute on function public.shared_answer(text) to anon, authenticated;

drop policy if exists "shared answers: anyone with the link" on public.ai_ask_shares;
drop policy if exists "shared answers: see own" on public.ai_ask_shares;
create policy "shared answers: see own" on public.ai_ask_shares for select to authenticated using (user_id = auth.uid());
revoke select on public.ai_ask_shares from anon;

notify pgrst, 'reload schema';
