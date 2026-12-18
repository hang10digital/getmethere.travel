-- Voice typing: cap what one paid recording can send (security audit, 2026-12-18).
--
-- api/transcribe.ts charges the first call of a recording and hands back a 4-minute pass, so the live
-- pieces and the final clip of that recording aren't charged again. Before this, a pass allowed any number
-- of calls, so a script could pay once and send audio for 4 minutes straight. Now each pass is counted
-- here: a normal 2-minute recording is about 40 pieces plus the final clip, so 60 calls and 12 MB is
-- plenty. Past that, the next call is charged as a new recording.
-- Only the server (service role) calls voice_pass_use. Safe to run more than once.

create table if not exists public.voice_pass_uses (
  pass text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  calls integer not null default 0,
  bytes bigint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.voice_pass_uses enable row level security;
revoke all on public.voice_pass_uses from anon, authenticated;
grant all on public.voice_pass_uses to service_role;

create or replace function public.voice_pass_use(p_user uuid, p_pass text, p_bytes bigint, p_max_calls integer default 60, p_max_bytes bigint default 12582912)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  r voice_pass_uses%rowtype;
begin
  -- Passes last 4 minutes; tidy up old rows now and then.
  if random() < 0.02 then
    delete from voice_pass_uses where created_at < now() - interval '1 hour';
  end if;
  insert into voice_pass_uses as v (pass, user_id, calls, bytes) values (left(p_pass, 200), p_user, 1, greatest(p_bytes, 0))
    on conflict (pass) do update set calls = v.calls + 1, bytes = v.bytes + greatest(excluded.bytes, 0)
    where v.user_id = excluded.user_id
    returning * into r;
  if r.pass is null then return false; end if;
  return r.calls <= p_max_calls and r.bytes <= p_max_bytes;
end;
$$;
revoke all on function public.voice_pass_use(uuid, text, bigint, integer, bigint) from public, anon, authenticated;
grant execute on function public.voice_pass_use(uuid, text, bigint, integer, bigint) to service_role;

notify pgrst, 'reload schema';
