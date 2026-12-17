-- Traveller Q&A, round 2:
--   * "For you" on Explore → Questions (where you live, where you've been, where you're going).
--   * Free members can answer about their home city too, not only cities they've had a trip to.
--   * Monthly caps on top of the daily ones (Mark): 30 questions and 100 answers in any 30 days.
-- qa_list gets two more optional arguments: p_cities (questions in any of these city keys) and
-- p_answered (true = has answers, false = none yet). The app works
-- out the cities from your home city and your trips. Run after traveller-qa.sql. Safe to run more than once.

drop function if exists public.qa_list(text, text, text, text, text, int, int);

create or replace function public.qa_list(
  p_about_kind text default null, p_about_key text default null, p_city text default null,
  p_sort text default 'new', p_query text default null, p_limit int default 20, p_offset int default 0,
  p_cities text[] default null, p_answered boolean default null
) returns table (
  id uuid, user_id uuid, city_key text, city_name text, about_kind text, about_key text, about_name text,
  body text, created_at timestamptz, answers integer, last_answer_at timestamptz, top_answer jsonb, total bigint
)
language sql stable security definer set search_path = public as $$
  with base as (
    select q.*, s.answers, s.last_at, s.top
    from qa_questions q
    cross join lateral (
      select count(*)::integer as answers, max(a.created_at) as last_at,
        (select jsonb_build_object('id', b.id, 'userId', b.user_id, 'body', b.body, 'score', b.score, 'createdAt', b.created_at)
           from qa_answers b where b.question_id = q.id and public.qa_shows(b.status, b.user_id) and b.score > -3
           order by b.score desc, b.created_at limit 1) as top
      from qa_answers a where a.question_id = q.id and public.qa_shows(a.status, a.user_id)
    ) s
    where q.status = 'live'
      and (p_about_kind is null or (q.about_kind = p_about_kind and q.about_key = p_about_key))
      and (p_city is null or q.city_key = lower(p_city))
      and (p_cities is null or q.city_key = any(p_cities))
      and (coalesce(trim(p_query), '') = '' or q.body ilike '%' || trim(p_query) || '%' or q.about_name ilike '%' || trim(p_query) || '%' or q.city_name ilike '%' || trim(p_query) || '%')
      and public.qa_shows(q.status, q.user_id)
  )
  select b.id, b.user_id, b.city_key, b.city_name, b.about_kind, b.about_key, b.about_name, b.body, b.created_at,
         b.answers, b.last_at, b.top, count(*) over ()
  from base b
  where (p_sort <> 'unanswered' or b.answers = 0)
    and (p_answered is null or (b.answers > 0) = p_answered)
  order by case when p_sort = 'active' then coalesce(b.last_at, b.created_at) else b.created_at end desc
  limit least(greatest(coalesce(p_limit, 20), 1), 60) offset greatest(coalesce(p_offset, 0), 0)
$$;
revoke all on function public.qa_list(text, text, text, text, text, int, int, text[], boolean) from public;
grant execute on function public.qa_list(text, text, text, text, text, int, int, text[], boolean) to anon, authenticated;

-- Free members may also answer about the city they live in (Mark, 2026-12-17): their profile's home city,
-- matched on the part before the first comma ("San Diego, CA" → "san diego").
create or replace function public.qa_local(uid uuid, p_city text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select lower(trim(split_part(coalesce(p.home_city, ''), ',', 1))) = p_city and p_city <> ''
                   from profiles p where p.id = uid), false)
$$;
revoke all on function public.qa_local(uuid, text) from public, anon, authenticated;

create or replace function public.qa_block_reason(uid uuid, p_kind text, p_city text, p_question uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  q record;
  confirmed timestamptz;
begin
  if uid is null then return 'signin'; end if;
  select u.email_confirmed_at into confirmed from auth.users u where u.id = uid and not coalesce(u.is_anonymous, false);
  if not found then return 'signin'; end if;
  if confirmed is null then return 'confirm'; end if;
  if exists (select 1 from user_suspensions s where s.user_id = uid) then return 'suspended'; end if;
  if public.qa_paused(uid) then return 'paused'; end if;
  if p_kind = 'ask' then
    if not public.qa_paid(uid) then return 'paid'; end if;
    if (select count(*) from qa_questions where user_id = uid and created_at > now() - interval '1 day') >= 3 then return 'daily'; end if;
    if (select count(*) from qa_questions where user_id = uid and created_at > now() - interval '30 days') >= 30 then return 'monthly'; end if;
    return null;
  elsif p_kind = 'answer' then
    select id, user_id, city_key, status into q from qa_questions where id = p_question;
    if not found or q.status <> 'live' then return 'gone'; end if;
    if q.user_id <> uid and public.is_blocked(uid, q.user_id) then return 'blocked'; end if;
    if not public.qa_paid(uid) and public.qa_city_trips(uid, q.city_key) = 0 and not public.qa_local(uid, q.city_key) then return 'paid_or_been'; end if;
    if exists (select 1 from qa_answers a where a.question_id = q.id and a.user_id = uid and a.status <> 'removed') then return 'answered'; end if;
    if (select count(*) from qa_answers where user_id = uid and created_at > now() - interval '1 day') >= 15 then return 'daily'; end if;
    if (select count(*) from qa_answers where user_id = uid and created_at > now() - interval '30 days') >= 100 then return 'monthly'; end if;
    return null;
  end if;
  raise exception 'Unknown kind.';
end $$;
revoke all on function public.qa_block_reason(uuid, text, text, uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';
