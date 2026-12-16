-- Discover AI: reuse the relevance check (api/discover-ai.ts judge step).
-- One row per page + item + quality ("beach", "good surf in august"), not per question, so it stays
-- bounded at roughly items x common qualities. Only the server (service key) reads and writes it.
-- Rows older than 90 days are re-checked; rows not used for 180 days are pruned by ai_judge_prune().

create table if not exists public.ai_judge_verdicts (
  page text not null,
  item_id text not null,
  criterion text not null,
  fits boolean not null,
  checked_at timestamptz not null default now(),
  used_at timestamptz not null default now(),
  primary key (page, criterion, item_id)
);

alter table public.ai_judge_verdicts enable row level security;
-- No policies: app users can't read or write it; the service key bypasses RLS.
revoke all on public.ai_judge_verdicts from anon, authenticated;

create index if not exists ai_judge_verdicts_used_at on public.ai_judge_verdicts (used_at);

-- Drops verdicts nobody has needed in 180 days. Called now and then by the server.
create or replace function public.ai_judge_prune() returns integer
language sql security definer set search_path = public as $$
  with gone as (delete from public.ai_judge_verdicts where used_at < now() - interval '180 days' returning 1)
  select count(*)::int from gone;
$$;
revoke all on function public.ai_judge_prune() from public, anon, authenticated;
