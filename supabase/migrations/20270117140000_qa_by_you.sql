-- Traveller Q&A, round 3: "Asked by you" / "Answered by you" on Explore → Questions.
-- qa_list gets p_by ('asked' / 'answered': questions you asked or answered, signed in only).
-- Also clears out every older copy of qa_list, so there's only ever one (two copies at once make the page
-- fail with "could not choose a best candidate function"). Safe to run more than once.

drop function if exists public.qa_list(text, text, text, text, text, int, int);
drop function if exists public.qa_list(text, text, text, text, text, int, int, text[]);
drop function if exists public.qa_list(text, text, text, text, text, int, int, text[], boolean);

create or replace function public.qa_list(
  p_about_kind text default null, p_about_key text default null, p_city text default null,
  p_sort text default 'new', p_query text default null, p_limit int default 20, p_offset int default 0,
  p_cities text[] default null, p_answered boolean default null, p_by text default null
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
      -- Your own: questions you asked, or ones you answered (signed in only).
      and (p_by is null
           or (p_by = 'asked' and q.user_id = auth.uid())
           or (p_by = 'answered' and exists (select 1 from qa_answers m where m.question_id = q.id and m.user_id = auth.uid() and m.status <> 'removed')))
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
revoke all on function public.qa_list(text, text, text, text, text, int, int, text[], boolean, text) from public;
grant execute on function public.qa_list(text, text, text, text, text, int, int, text[], boolean, text) to anon, authenticated;

notify pgrst, 'reload schema';
