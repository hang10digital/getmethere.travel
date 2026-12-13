-- AI reporting for admins (Admin → AI usage, and AI credits on each user's admin page).
--
-- 1 credit = 1/100 of a US cent of what Claude cost us, so credits spent = our Claude bill.
-- * admin_ai_report(start, end): credits spent, Claude cost, drafts, assistant questions, active users,
--   credits given (trial, admin grants, purchases), spend per day and the top users, for a date range.
-- * admin_ai_user(user): that user's balance and their last 50 credit moves.
-- Both refuse non-admins.
-- Also: trip_ai_messages.changes, the trip assistant's suggested changes to existing plans (Apply buttons).
-- Needs ai-credits.sql and ai-assistant.sql first. Safe to run more than once.

alter table public.trip_ai_messages add column if not exists changes jsonb;

create or replace function public.admin_ai_report(p_start timestamptz, p_end timestamptz)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  out jsonb;
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  with l as (
    select * from ai_credit_log where created_at >= p_start and created_at < p_end
  ),
  spent as (
    select l.user_id, -l.delta as credits,
           case when l.note like 'Trip assistant:%' then 'question' else 'draft' end as kind,
           l.created_at
    from l where l.delta < 0
  )
  select jsonb_build_object(
    'credits_spent', coalesce((select sum(credits) from spent), 0),
    'drafts', (select count(*) from spent where kind = 'draft'),
    'questions', (select count(*) from spent where kind = 'question'),
    'draft_credits', coalesce((select sum(credits) from spent where kind = 'draft'), 0),
    'question_credits', coalesce((select sum(credits) from spent where kind = 'question'), 0),
    'active_users', (select count(distinct user_id) from spent),
    'trial_given', coalesce((select sum(delta) from l where reason = 'trial'), 0),
    'admin_given', coalesce((select sum(delta) from l where reason = 'admin'), 0),
    'purchased', coalesce((select sum(delta) from l where reason = 'topup'), 0),
    'balance_outstanding', coalesce((select sum(monthly_left + extra) from ai_credits), 0),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d, 'credits', c) order by d)
      from (select (created_at at time zone 'utc')::date as d, sum(credits) as c from spent group by 1) x
    ), '[]'::jsonb),
    'top_users', coalesce((
      select jsonb_agg(t order by t.credits desc)
      from (
        select s.user_id, coalesce(nullif(p.name, ''), u.email) as name, p.plan,
               sum(s.credits) as credits,
               count(*) filter (where s.kind = 'draft') as drafts,
               count(*) filter (where s.kind = 'question') as questions
        from spent s
        left join profiles p on p.id = s.user_id
        left join auth.users u on u.id = s.user_id
        group by s.user_id, p.name, u.email, p.plan
        order by sum(s.credits) desc
        limit 20
      ) t
    ), '[]'::jsonb)
  ) into out;
  return out;
end $$;

create or replace function public.admin_ai_user(target uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not coalesce(is_admin(), false) then raise exception 'Admins only.'; end if;
  return jsonb_build_object(
    'balance', (select jsonb_build_object('monthly_left', c.monthly_left, 'extra', c.extra, 'month_allowance', c.month_allowance, 'month', c.month)
                from ai_credits c where c.user_id = target),
    'spent_30d', coalesce((select -sum(delta) from ai_credit_log where user_id = target and delta < 0 and created_at > now() - interval '30 days'), 0),
    'spent_all', coalesce((select -sum(delta) from ai_credit_log where user_id = target and delta < 0), 0),
    'log', coalesce((
      select jsonb_agg(jsonb_build_object('delta', l.delta, 'reason', l.reason, 'note', l.note, 'at', l.created_at) order by l.created_at desc)
      from (select * from ai_credit_log where user_id = target order by created_at desc limit 50) l
    ), '[]'::jsonb)
  );
end $$;

revoke all on function public.admin_ai_report(timestamptz, timestamptz), public.admin_ai_user(uuid) from public, anon;
grant execute on function public.admin_ai_report(timestamptz, timestamptz), public.admin_ai_user(uuid) to authenticated;

notify pgrst, 'reload schema';
