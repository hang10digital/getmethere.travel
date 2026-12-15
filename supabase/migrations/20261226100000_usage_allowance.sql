-- Monthly allowances for things that cost us per use, then Travel credits (Mark, 2026-12-15).
-- Flight number lookups (AeroDataBox) and live flight searches (Ignav) are paid per call. Each plan gets some free
-- every calendar month (UTC); past that each one uses Travel credits (the same balance as AI: ai_credits); with
-- none left the app falls back (type the flight in yourself, recent prices) and nudges to top up or upgrade.
-- The numbers live in src/lib/plans.ts (MONTHLY_ALLOWANCE, USE_CREDITS); the API passes them in, so changing them
-- needs no SQL. Admins are never counted against. Run after ai-credits.sql, points-statements.sql. Safe to run twice.

begin;

create table if not exists public.usage_log (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  kind text not null,
  -- free = inside the month's allowance, credits = paid with Travel credits, admin = not counted.
  via text not null,
  credits int not null default 0,
  at timestamptz not null default now()
);
create index if not exists usage_log_user_kind_at on public.usage_log (user_id, kind, at desc);
alter table public.usage_log enable row level security;
revoke all on public.usage_log from anon, authenticated;

-- Counts one use. Returns {ok, via, free_left, credits_left}:
--   via 'free'    inside this month's allowance (free_left = how many are left after this one)
--   via 'credits' paid p_cost Travel credits (credits_left = balance after)
--   via 'admin'   admins are never counted
--   ok false      allowance used up and not enough credits: nothing is taken.
create or replace function public.usage_allow(p_user uuid, p_kind text, p_free int, p_cost int, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  month_start timestamptz := date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  used int;
  bal int;
begin
  if exists (select 1 from admins where user_id = p_user) then
    insert into usage_log (user_id, kind, via) values (p_user, p_kind, 'admin');
    return jsonb_build_object('ok', true, 'via', 'admin');
  end if;
  -- One at a time per person, so two quick taps can't both take the last free one.
  perform pg_advisory_xact_lock(hashtext('usage:' || p_user::text || ':' || p_kind));
  select count(*) into used from usage_log where user_id = p_user and kind = p_kind and via = 'free' and at >= month_start;
  if used < greatest(coalesce(p_free, 0), 0) then
    insert into usage_log (user_id, kind, via) values (p_user, p_kind, 'free');
    return jsonb_build_object('ok', true, 'via', 'free', 'free_left', p_free - used - 1);
  end if;
  if coalesce(p_cost, 0) <= 0 then
    return jsonb_build_object('ok', false, 'via', 'none', 'free_left', 0);
  end if;
  -- Travel credits, as the person themselves (ai_credits_get applies a new month's allowance first).
  perform email_import_act_as(p_user);
  perform ai_credits_get();
  select c.rollover_left + c.monthly_left + c.extra - coalesce(c.debt, 0) into bal from ai_credits c where c.user_id = p_user;
  bal := coalesce(bal, 0);
  if bal < p_cost then
    return jsonb_build_object('ok', false, 'via', 'none', 'free_left', 0, 'credits_left', greatest(bal, 0));
  end if;
  perform ai_credits_spend(p_cost, coalesce(p_note, p_kind));
  insert into usage_log (user_id, kind, via, credits) values (p_user, p_kind, 'credits', p_cost);
  return jsonb_build_object('ok', true, 'via', 'credits', 'free_left', 0, 'credits_left', bal - p_cost);
end $$;
revoke all on function public.usage_allow(uuid, text, int, int, text) from public, anon, authenticated;
grant execute on function public.usage_allow(uuid, text, int, int, text) to service_role;

-- How many free uses you've had this month, by kind: {"flight_lookup": 3, "flight_search": 12}.
create or replace function public.my_usage()
returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(kind, n), '{}'::jsonb)
    from (
      select kind, count(*) as n from usage_log
       where user_id = auth.uid() and via = 'free'
         and at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
       group by kind
    ) t
$$;
revoke all on function public.my_usage() from public, anon;
grant execute on function public.my_usage() to authenticated;

commit;

notify pgrst, 'reload schema';
