-- Traveller Q&A (2026-12-17): questions and answers on city, neighbourhood and place pages, Explore → Questions,
-- and a page per question (/questions/<id>).
--
-- Nobody moderates by hand, so it looks after itself:
--   * Every post goes through api/qa.ts, which checks the rules below and has a cheap AI screen read it first
--     (spam, abuse, ads, links, personal details, off topic). Only the server (service role) can add posts.
--   * Who can post: Traveller plan and up can ask and answer anywhere ("verified members only"). Free accounts
--     with a real past trip to that city can answer questions about that city. Confirmed email, not suspended.
--   * New and low-trust accounts' posts are held back: only they see them, until the account counts as
--     trusted (the same rule as votes, votes_count_for(), or a paid plan). No queue: it releases on its own.
--   * Readers clean up the rest: 3 reports from trusted people hide a post at once. Answers people vote down
--     sink to the bottom and fold away. Two hidden posts in 90 days, 8 rejected posts in a day, or 3 people
--     reporting you anywhere (messaging_paused) stops you posting.
--   * Short posts, no links or email addresses (also checked here), at most 3 questions and 15 answers a day.
--   * Admin → Safety lists what got hidden, to restore it or leave it hidden. That's the only admin view.
--
-- Needs friend-messages.sql first (content_reports, user_blocks, is_blocked, messaging_paused) and
-- account-trust.sql (votes_count_for). Safe to run more than once.

-- 1. Tables ------------------------------------------------------------------------------------------------

create table if not exists public.qa_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The city it's in (lower-case city key, as in city pages) and its name for display.
  city_key text not null check (char_length(city_key) between 1 and 80),
  city_name text not null check (char_length(city_name) between 1 and 80),
  -- What it's about: the city itself, a neighbourhood ("<city>|<area>") or a place ("<city>/<slug>").
  about_kind text not null check (about_kind in ('city', 'area', 'place')),
  about_key text not null check (char_length(about_key) between 1 and 220),
  about_name text not null check (char_length(about_name) between 1 and 160),
  body text not null check (char_length(body) between 10 and 300 and body !~* '(https?://|www\.|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})'),
  -- live, hidden (3 reports) or removed (by whoever wrote it).
  status text not null default 'live' check (status in ('live', 'hidden', 'removed')),
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists qa_questions_about_idx on public.qa_questions (about_kind, about_key, created_at desc) where status = 'live';
create index if not exists qa_questions_city_idx on public.qa_questions (city_key, created_at desc) where status = 'live';
create index if not exists qa_questions_new_idx on public.qa_questions (created_at desc) where status = 'live';
create index if not exists qa_questions_user_idx on public.qa_questions (user_id, created_at desc);

create table if not exists public.qa_answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.qa_questions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 10 and 800 and body !~* '(https?://|www\.|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})'),
  status text not null default 'live' check (status in ('live', 'hidden', 'removed')),
  hidden_at timestamptz,
  -- Votes from trusted accounts only (qa_votes.counts): ups minus downs.
  score integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists qa_answers_question_idx on public.qa_answers (question_id, score desc, created_at) where status = 'live';
create index if not exists qa_answers_user_idx on public.qa_answers (user_id, created_at desc);
-- One answer per person per question (take yours down to write a new one).
create unique index if not exists qa_answers_one_each on public.qa_answers (question_id, user_id) where status <> 'removed';

create table if not exists public.qa_votes (
  answer_id uuid not null references public.qa_answers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  -- Whether the voter was trusted when they voted; only those move the score.
  counts boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (answer_id, user_id)
);

-- Posts the AI screen turned down: what, why and a short copy, so repeat tries stop and admins can look.
create table if not exists public.qa_rejections (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('question', 'answer')),
  reason text not null check (char_length(reason) <= 40),
  excerpt text check (char_length(excerpt) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists qa_rejections_user_idx on public.qa_rejections (user_id, created_at desc);

alter table public.qa_questions enable row level security;
alter table public.qa_answers enable row level security;
alter table public.qa_votes enable row level security;
alter table public.qa_rejections enable row level security;
-- No direct reads or writes: pages read through the functions below, posts come in through the server.
revoke all on public.qa_questions, public.qa_answers, public.qa_votes, public.qa_rejections from anon, authenticated;
grant select, insert, update on public.qa_questions, public.qa_answers, public.qa_rejections to service_role;
grant select on public.qa_votes to service_role;

-- 2. Who's who --------------------------------------------------------------------------------------------

/** On a paid plan (Traveller and up). */
create or replace function public.qa_paid(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.plan <> 'free' from profiles p where p.id = uid), false)
$$;
revoke all on function public.qa_paid(uuid) from public, anon, authenticated;

/** Past trips (ended before today) this person went on that stayed or did something in the city. */
create or replace function public.qa_city_trips(uid uuid, p_city text) returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::integer from trips t
  where t.start_date is not null and coalesce(t.end_date, t.start_date) < current_date
    and (t.owner_id = uid or exists (select 1 from trip_members m where m.trip_id = t.id and m.user_id = uid and m.rsvp = 'going'))
    and (exists (select 1 from explore_trip_cities c where c.trip_id = t.id and c.city_key = p_city)
         or exists (select 1 from itinerary_items i where i.trip_id = t.id and public.place_city_key(i.details ->> 'location') = p_city)
         or lower(trim(split_part(coalesce(t.destination, ''), ',', 1))) = p_city)
$$;
revoke all on function public.qa_city_trips(uuid, text) from public, anon, authenticated;

/** Whether this person's posts show to everyone (else only to them, until they are). */
create or replace function public.qa_trusted(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when uid is null then false
    when exists (select 1 from user_suspensions s where s.user_id = uid) then false
    when exists (select 1 from account_trust t where t.user_id = uid) then exists (select 1 from account_trust t where t.user_id = uid and t.status = 'trusted')
    when public.qa_paid(uid) then coalesce((select u.email_confirmed_at is not null from auth.users u where u.id = uid), false)
    else public.votes_count_for(uid)
  end
$$;
revoke all on function public.qa_trusted(uuid) from public, anon, authenticated;

/** Posting stopped on its own: 2+ posts hidden in 90 days, 8+ rejected today, or reported by 3+ people. */
create or replace function public.qa_paused(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) from (
            select 1 from qa_questions where user_id = uid and status = 'hidden' and hidden_at > now() - interval '90 days'
            union all
            select 1 from qa_answers where user_id = uid and status = 'hidden' and hidden_at > now() - interval '90 days') x) >= 2
      or (select count(*) from qa_rejections where user_id = uid and created_at > now() - interval '1 day') >= 8
      or public.messaging_paused(uid)
$$;
revoke all on function public.qa_paused(uuid) from public, anon, authenticated;

/**
 * Why this person can't post this now, or null when they can. p_kind 'ask' (p_city) or 'answer' (p_question).
 * Reasons: signin, confirm, suspended, paused, paid (asking needs a paid plan), paid_or_been (answering needs a
 * paid plan or a past trip there), gone, blocked, answered, daily.
 */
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
    return null;
  elsif p_kind = 'answer' then
    select id, user_id, city_key, status into q from qa_questions where id = p_question;
    if not found or q.status <> 'live' then return 'gone'; end if;
    if q.user_id <> uid and public.is_blocked(uid, q.user_id) then return 'blocked'; end if;
    if not public.qa_paid(uid) and public.qa_city_trips(uid, q.city_key) = 0 then return 'paid_or_been'; end if;
    if exists (select 1 from qa_answers a where a.question_id = q.id and a.user_id = uid and a.status <> 'removed') then return 'answered'; end if;
    if (select count(*) from qa_answers where user_id = uid and created_at > now() - interval '1 day') >= 15 then return 'daily'; end if;
    return null;
  end if;
  raise exception 'Unknown kind.';
end $$;
revoke all on function public.qa_block_reason(uuid, text, text, uuid) from public, anon, authenticated;

/** For the page: can I ask about this city / answer this question, and why not. */
create or replace function public.qa_can_post(p_kind text, p_city text default null, p_question uuid default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  city text := lower(trim(coalesce(p_city, '')));
begin
  if p_kind = 'answer' and p_question is not null then select city_key into city from qa_questions where id = p_question; end if;
  return jsonb_build_object(
    'reason', public.qa_block_reason(me, p_kind, city, p_question),
    'paid', public.qa_paid(me),
    'trips', case when me is null or city = '' then 0 else public.qa_city_trips(me, city) end);
end $$;
revoke all on function public.qa_can_post(text, text, uuid) from public, anon;
grant execute on function public.qa_can_post(text, text, uuid) to authenticated;

-- 3. Posting (server only) ----------------------------------------------------------------------------------

/**
 * Adds a question or an answer for p_user after the server's AI screen passed it. Checks every rule again,
 * so the server can't post anything the rules don't allow. Returns {id, question} or raises with the reason.
 */
create or replace function public.qa_publish(
  p_user uuid, p_kind text, p_body text,
  p_city_key text default null, p_city_name text default null,
  p_about_kind text default null, p_about_key text default null, p_about_name text default null,
  p_question uuid default null
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_body text := regexp_replace(trim(coalesce(p_body, '')), '\s+', ' ', 'g');
  city text := lower(trim(coalesce(p_city_key, '')));
  why text;
  new_id uuid;
  q record;
begin
  why := public.qa_block_reason(p_user, p_kind, city, p_question);
  if why is not null then raise exception 'qa:%', why using errcode = 'P0001'; end if;
  if p_kind = 'ask' then
    if city = '' or coalesce(trim(p_city_name), '') = '' or p_about_kind not in ('city', 'area', 'place') or coalesce(p_about_key, '') = '' then
      raise exception 'qa:bad' using errcode = 'P0001';
    end if;
    if exists (select 1 from qa_questions where qa_questions.user_id = p_user and lower(qa_questions.body) = lower(v_body) and qa_questions.created_at > now() - interval '30 days') then
      raise exception 'qa:duplicate' using errcode = 'P0001';
    end if;
    insert into qa_questions (user_id, city_key, city_name, about_kind, about_key, about_name, body)
    values (p_user, city, left(trim(p_city_name), 80), p_about_kind, left(p_about_key, 220), left(trim(coalesce(nullif(p_about_name, ''), p_city_name)), 160), v_body)
    returning id into new_id;
    return jsonb_build_object('id', new_id, 'question', new_id);
  end if;
  insert into qa_answers (question_id, user_id, body) values (p_question, p_user, v_body) returning id into new_id;
  select x.id, x.user_id, x.body, x.city_name into q from qa_questions x where x.id = p_question;
  -- Tell whoever asked (only once this person's posts show to everyone, so held posts don't ping them).
  if public.qa_trusted(p_user) then
    perform public.notify(q.user_id, 'qa_answer',
      coalesce(public.short_name(p_user), 'A traveller') || ' answered your question',
      left(q.body, 200), '/questions/' || q.id, 'qa_answer:' || new_id, p_user,
      jsonb_build_object('questionId', q.id, 'answerId', new_id));
  end if;
  return jsonb_build_object('id', new_id, 'question', p_question);
end $$;
revoke all on function public.qa_publish(uuid, text, text, text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.qa_publish(uuid, text, text, text, text, text, text, text, uuid) to service_role;

/** The server records a post the AI screen turned down. */
create or replace function public.qa_reject(p_user uuid, p_kind text, p_reason text, p_excerpt text) returns void
language sql volatile security definer set search_path = public as $$
  insert into qa_rejections (user_id, kind, reason, excerpt) values (p_user, p_kind, left(p_reason, 40), left(p_excerpt, 300));
$$;
revoke all on function public.qa_reject(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.qa_reject(uuid, text, text, text) to service_role;

-- 4. Reading ----------------------------------------------------------------------------------------------

/** Whether the person asking (auth.uid(), maybe nobody) sees this post. */
create or replace function public.qa_shows(p_status text, p_author uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_status = 'live'
     and (p_author = auth.uid() or public.qa_trusted(p_author))
     and (auth.uid() is null or p_author = auth.uid() or not public.is_blocked(auth.uid(), p_author))
$$;
revoke all on function public.qa_shows(text, uuid) from public, anon, authenticated;

/**
 * Questions for a page or Explore → Questions. Filter by what it's about (p_about_kind + p_about_key), or a
 * city (p_city, which takes in its neighbourhoods and places too), or neither. p_sort: new | unanswered | active.
 * Each row has its answer count and best answer.
 */
create or replace function public.qa_list(
  p_about_kind text default null, p_about_key text default null, p_city text default null,
  p_sort text default 'new', p_query text default null, p_limit int default 20, p_offset int default 0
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
      and (coalesce(trim(p_query), '') = '' or q.body ilike '%' || trim(p_query) || '%' or q.about_name ilike '%' || trim(p_query) || '%' or q.city_name ilike '%' || trim(p_query) || '%')
      and public.qa_shows(q.status, q.user_id)
  )
  select b.id, b.user_id, b.city_key, b.city_name, b.about_kind, b.about_key, b.about_name, b.body, b.created_at,
         b.answers, b.last_at, b.top, count(*) over ()
  from base b
  where p_sort <> 'unanswered' or b.answers = 0
  order by case when p_sort = 'active' then coalesce(b.last_at, b.created_at) else b.created_at end desc
  limit least(greatest(coalesce(p_limit, 20), 1), 60) offset greatest(coalesce(p_offset, 0), 0)
$$;
revoke all on function public.qa_list(text, text, text, text, text, int, int) from public;
grant execute on function public.qa_list(text, text, text, text, text, int, int) to anon, authenticated;

/**
 * One question with its answers, best first (answers voted down to -3 or below come last, folded on the
 * page). Each answer says how many past trips its writer took to the city, and my vote. Null when it's gone.
 */
create or replace function public.qa_get(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  q record;
  me uuid := auth.uid();
begin
  select * into q from qa_questions where id = p_id;
  if not found then return null; end if;
  if not public.qa_shows(q.status, q.user_id) then
    -- The asker still sees their own hidden question, to know what happened.
    if q.user_id is distinct from me or q.status = 'removed' then return null; end if;
  end if;
  return jsonb_build_object(
    'id', q.id, 'userId', q.user_id, 'cityKey', q.city_key, 'cityName', q.city_name, 'aboutKind', q.about_kind,
    'aboutKey', q.about_key, 'aboutName', q.about_name, 'body', q.body, 'createdAt', q.created_at, 'status', q.status,
    'held', q.user_id = me and not public.qa_trusted(q.user_id),
    'askerTrips', public.qa_city_trips(q.user_id, q.city_key),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'userId', a.user_id, 'body', a.body, 'score', a.score, 'createdAt', a.created_at, 'status', a.status,
        'held', a.user_id = me and not public.qa_trusted(a.user_id),
        'trips', public.qa_city_trips(a.user_id, q.city_key),
        'myVote', (select v.vote from qa_votes v where v.answer_id = a.id and v.user_id = me))
        order by (a.score > -3) desc, a.score desc, a.created_at)
      from qa_answers a
      where a.question_id = q.id
        and (public.qa_shows(a.status, a.user_id) or (a.user_id = me and a.status = 'hidden'))), '[]'::jsonb));
end $$;
revoke all on function public.qa_get(uuid) from public;
grant execute on function public.qa_get(uuid) to anon, authenticated;

/** Cities with questions, most first, for the city filter on Explore → Questions. */
create or replace function public.qa_cities() returns table (city_key text, city_name text, questions integer)
language sql stable security definer set search_path = public as $$
  select q.city_key, max(q.city_name), count(*)::integer
  from qa_questions q where q.status = 'live' and public.qa_trusted(q.user_id)
  group by q.city_key order by 3 desc, 2 limit 300
$$;
revoke all on function public.qa_cities() from public;
grant execute on function public.qa_cities() to anon, authenticated;

/** Every public question, for the sitemap. */
create or replace function public.qa_sitemap() returns table (id uuid)
language sql stable security definer set search_path = public as $$
  select q.id from qa_questions q
  where q.status = 'live' and public.qa_trusted(q.user_id)
  order by q.created_at desc limit 40000
$$;
revoke all on function public.qa_sitemap() from public;
grant execute on function public.qa_sitemap() to anon, authenticated;

-- 5. Votes, reports, taking your own down ---------------------------------------------------------------------

/** Vote an answer up (1), down (-1) or take your vote back (null). Returns the new score. */
create or replace function public.qa_vote(p_answer uuid, p_vote smallint) returns integer
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  a record;
  new_score integer;
begin
  if me is null then raise exception 'Sign in to vote.'; end if;
  if not exists (select 1 from auth.users u where u.id = me and u.email_confirmed_at is not null) then raise exception 'Confirm your email first.'; end if;
  select id, user_id, status into a from qa_answers where id = p_answer;
  if not found or a.status <> 'live' then raise exception 'That answer is gone.'; end if;
  if a.user_id = me then raise exception 'You can''t vote on your own answer.'; end if;
  if p_vote is null then
    delete from qa_votes where answer_id = p_answer and user_id = me;
  elsif p_vote in (-1, 1) then
    insert into qa_votes (answer_id, user_id, vote, counts) values (p_answer, me, p_vote, public.qa_trusted(me))
    on conflict (answer_id, user_id) do update set vote = excluded.vote, counts = excluded.counts, created_at = now();
  else
    raise exception 'Bad vote.';
  end if;
  update qa_answers set score = coalesce((select sum(v.vote) from qa_votes v where v.answer_id = p_answer and v.counts), 0)
  where id = p_answer returning score into new_score;
  return new_score;
end $$;
revoke all on function public.qa_vote(uuid, smallint) from public, anon;
grant execute on function public.qa_vote(uuid, smallint) to authenticated;

/**
 * Report a question or answer (spam, harassment, scam, inappropriate, other). Goes into content_reports
 * (friend-messages.sql). When 3 different trusted people have reported it, it's hidden straight away and
 * its writer is told. Returns 'reported' or 'hidden'.
 */
create or replace function public.qa_report(p_kind text, p_id uuid, p_reason text, p_note text default null) returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  author uuid;
  words text;
  st text;
  qid uuid;
  n integer;
begin
  if me is null then raise exception 'Sign in to report.'; end if;
  if not exists (select 1 from auth.users u where u.id = me and u.email_confirmed_at is not null) then raise exception 'Confirm your email first.'; end if;
  if p_kind = 'question' then
    select user_id, body, status, id into author, words, st, qid from qa_questions where id = p_id;
  elsif p_kind = 'answer' then
    select user_id, body, status, question_id into author, words, st, qid from qa_answers where id = p_id;
  else
    raise exception 'Unknown kind.';
  end if;
  if author is null or st = 'removed' then raise exception 'That post is gone.'; end if;
  if author = me then raise exception 'That''s your own post.'; end if;
  if (select count(*) from content_reports where reporter_id = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'That''s a lot of reports today. Thanks, we''ve got them.';
  end if;
  insert into content_reports (reporter_id, kind, target_id, target_user, reason, note, excerpt)
  values (me, p_kind, p_id::text, author, p_reason, left(nullif(trim(coalesce(p_note, '')), ''), 500), left(words, 2000))
  on conflict (reporter_id, kind, target_id) do nothing;
  if st <> 'live' then return 'hidden'; end if;
  select count(distinct r.reporter_id) into n from content_reports r
  where r.kind = p_kind and r.target_id = p_id::text and r.status = 'open' and public.qa_trusted(r.reporter_id);
  if n >= 3 then
    if p_kind = 'question' then
      update qa_questions set status = 'hidden', hidden_at = now() where id = p_id;
    else
      update qa_answers set status = 'hidden', hidden_at = now() where id = p_id;
    end if;
    perform public.notify(author, 'qa_hidden', 'Your ' || p_kind || ' was hidden after reports',
      'Several travellers reported it, so it no longer shows. Posts that keep getting hidden pause your posting.',
      '/questions/' || qid, 'qa_hidden:' || p_id, null, '{}'::jsonb);
    return 'hidden';
  end if;
  return 'reported';
end $$;
revoke all on function public.qa_report(text, uuid, text, text) from public, anon;
grant execute on function public.qa_report(text, uuid, text, text) to authenticated;

/** Take down your own question or answer. */
create or replace function public.qa_remove(p_kind text, p_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if p_kind = 'question' then
    update qa_questions set status = 'removed' where id = p_id and user_id = auth.uid();
  elsif p_kind = 'answer' then
    update qa_answers set status = 'removed' where id = p_id and user_id = auth.uid();
  end if;
end $$;
revoke all on function public.qa_remove(text, uuid) from public, anon;
grant execute on function public.qa_remove(text, uuid) to authenticated;

-- 6. Admin → Safety: the exceptions --------------------------------------------------------------------------

/** Posts hidden by reports in the last 60 days, newest first, with who wrote them and why people reported them. */
create or replace function public.admin_qa_hidden() returns table (
  kind text, id uuid, question_id uuid, user_id uuid, author text, body text, city_name text,
  hidden_at timestamptz, reports integer, reasons text[], author_hidden integer
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return query
  with posts as (
    select 'question'::text as kind, q.id, q.id as question_id, q.user_id, q.body, q.city_name, q.hidden_at from qa_questions q where q.status = 'hidden'
    union all
    select 'answer', a.id, a.question_id, a.user_id, a.body, q.city_name, a.hidden_at from qa_answers a join qa_questions q on q.id = a.question_id where a.status = 'hidden'
  )
  select p.kind, p.id, p.question_id, p.user_id, public.short_name(p.user_id), p.body, p.city_name, p.hidden_at,
    (select count(*)::integer from content_reports r where r.kind = p.kind and r.target_id = p.id::text),
    (select array_agg(distinct r.reason) from content_reports r where r.kind = p.kind and r.target_id = p.id::text),
    (select count(*)::integer from (select 1 from qa_questions x where x.user_id = p.user_id and x.status = 'hidden'
                                    union all select 1 from qa_answers y where y.user_id = p.user_id and y.status = 'hidden') z)
  from posts p
  where p.hidden_at > now() - interval '60 days'
  order by p.hidden_at desc
  limit 200;
end $$;
revoke all on function public.admin_qa_hidden() from public, anon;
grant execute on function public.admin_qa_hidden() to authenticated;

/** Put a hidden post back (reports dismissed) or leave it hidden for good (reports actioned). */
create or replace function public.admin_qa_decide(p_kind text, p_id uuid, p_restore boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_restore then
    if p_kind = 'question' then update qa_questions set status = 'live', hidden_at = null where id = p_id and status = 'hidden';
    else update qa_answers set status = 'live', hidden_at = null where id = p_id and status = 'hidden'; end if;
  end if;
  update content_reports set status = case when p_restore then 'dismissed' else 'actioned' end, handled_by = auth.uid(), handled_at = now()
  where kind = p_kind and target_id = p_id::text and status = 'open';
end $$;
revoke all on function public.admin_qa_decide(text, uuid, boolean) from public, anon;
grant execute on function public.admin_qa_decide(text, uuid, boolean) to authenticated;

notify pgrst, 'reload schema';

-- To undo: drop table public.qa_votes, public.qa_answers, public.qa_questions, public.qa_rejections cascade;
