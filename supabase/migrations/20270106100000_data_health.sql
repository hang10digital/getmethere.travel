-- Data health: how sure we are of every fact, automatic re-checks, and travellers' "Something wrong?" reports.
-- Run once in the Supabase SQL editor (safe to run again). Needs support.sql and notifications.sql.
--
-- data_records    one row per hand-written record (lounge, airport, card guide…), copied from the code's ledger
--                 (src/lib/data-ledger.ts → api/_assets/data-ledger.json) by the re-check job each run, plus
--                 city events. Holds the live side: last re-check, failures, taken down, queue priority.
-- data_reports    what travellers sent: the field, the right value, an optional source link. Each one opens an
--                 Admin → Support ticket and moves the record to the front of the queue. No approval queue: the
--                 re-check confirms a fix against a trusted source and applies it, or leaves it as an exception.
-- data_runs       a log line per re-check run.
-- data_status_public()  what the app needs (no personal data): records taken down and confirmed fixes.
-- Catalog places keep their own checks (places.checks, place-candidates.sql); Data health counts them here.

-- 1. Records ------------------------------------------------------------------------------------------------

create table if not exists public.data_records (
  kind text not null check (char_length(kind) between 2 and 30),
  key text not null check (char_length(key) between 1 and 200),
  label text not null check (char_length(label) <= 300),
  path text check (char_length(path) <= 300),
  confidence text not null default 'unverified' check (confidence in ('verified', 'sourced', 'unverified')),
  source_url text check (char_length(source_url) <= 600),
  source_tier smallint check (source_tier between 1 and 3),
  source_note text check (char_length(source_note) <= 600),
  checked_at date,                  -- when the facts were last confirmed (from the file, or by a re-check)
  file text check (char_length(file) <= 200),
  expect text[] not null default '{}',
  -- ok: nothing to do · failing: the source stopped confirming it once · removed: taken down after two fails
  status text not null default 'ok' check (status in ('ok', 'failing', 'removed')),
  fails smallint not null default 0,
  -- Reports push a record up: 0 normal, 1 a traveller says something's wrong, 2 they sent a fix with a source.
  priority smallint not null default 0,
  last_run_at timestamptz,
  last_result text check (char_length(last_result) <= 400),
  in_code boolean not null default true,  -- false once the record is gone from the data files
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (kind, key)
);
create index if not exists data_records_queue_idx on public.data_records (priority desc, checked_at nulls first);
alter table public.data_records enable row level security; -- no policies: read through the functions below

-- 2. Reports and corrections -------------------------------------------------------------------------------

create table if not exists public.data_reports (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (char_length(kind) between 2 and 30),
  key text not null check (char_length(key) between 1 and 200),
  label text not null check (char_length(label) <= 300),
  page text check (char_length(page) <= 300),
  field text not null check (char_length(field) between 1 and 60),
  value text check (char_length(value) <= 300),
  source_url text check (char_length(source_url) <= 600),
  note text check (char_length(note) <= 1000),
  user_id uuid references auth.users (id) on delete set null,
  ticket_id uuid references public.support_tickets (id) on delete set null,
  -- new → confirmed (a tier 1/2 page shows the fix; shown on the page, then folded into the data in the weekly
  -- slot → applied) or not_confirmed (no trusted page shows it: an exception for Admin) or noted (no value to check).
  status text not null default 'new' check (status in ('new', 'confirmed', 'not_confirmed', 'noted', 'applied', 'dismissed')),
  result_note text check (char_length(result_note) <= 400),
  confirmed_url text check (char_length(confirmed_url) <= 600),
  checked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists data_reports_record_idx on public.data_reports (kind, key, created_at desc);
create index if not exists data_reports_status_idx on public.data_reports (status, created_at desc);
create index if not exists data_reports_user_idx on public.data_reports (user_id, created_at desc);
alter table public.data_reports enable row level security;
drop policy if exists "data reports own read" on public.data_reports;
create policy "data reports own read" on public.data_reports for select to authenticated using (user_id = auth.uid());
grant select on public.data_reports to authenticated;

-- 3. Run log ----------------------------------------------------------------------------------------------

create table if not exists public.data_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  run_by text not null default 'cron' check (run_by in ('cron', 'admin', 'weekly')),
  synced integer not null default 0,
  checked integer not null default 0,
  passed integer not null default 0,
  failed integer not null default 0,
  removed integer not null default 0,
  confirmed integer not null default 0,
  not_confirmed integer not null default 0,
  notes jsonb not null default '[]'::jsonb check (pg_column_size(notes) < 60000)
);
alter table public.data_runs enable row level security;

-- 4. What the app reads (no personal data) -----------------------------------------------------------------

-- A function, not a view: a view runs as its owner and skips row level security (Supabase flags it).
drop view if exists public.data_status_public;

create or replace function public.data_status_public()
  returns table (kind text, key text, removed boolean, fixes jsonb)
  language sql stable security definer set search_path to 'public'
as $$
  select r.kind, r.key, r.status = 'removed' as removed,
    coalesce((
      select jsonb_agg(jsonb_build_object('field', d.field, 'value', d.value, 'source', d.confirmed_url, 'at', d.checked_at::date) order by d.checked_at desc)
      from data_reports d
      where d.kind = r.kind and d.key = r.key and d.status = 'confirmed' and d.value is not null
    ), '[]'::jsonb) as fixes
  from data_records r
  where r.status = 'removed'
     or exists (select 1 from data_reports d where d.kind = r.kind and d.key = r.key and d.status = 'confirmed' and d.value is not null);
$$;
revoke all on function public.data_status_public() from public;
grant execute on function public.data_status_public() to anon, authenticated, service_role;

-- 5. A traveller's report ----------------------------------------------------------------------------------

create or replace function public.data_report_submit(
  p_kind text, p_key text, p_label text, p_page text, p_field text,
  p_value text default null, p_source_url text default null, p_note text default null,
  p_name text default null, p_email text default null,
  p_website text default null -- a hidden field people never fill in; bots do
) returns json
  language plpgsql security definer set search_path to 'public'
as $$
declare
  uid uuid := auth.uid();
  v_label text := left(btrim(coalesce(p_label, '')), 300);
  v_field text := left(btrim(coalesce(p_field, '')), 60);
  v_value text := nullif(btrim(coalesce(p_value, '')), '');
  v_url text := nullif(btrim(coalesce(p_source_url, '')), '');
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  t support_tickets%rowtype;
  rep data_reports%rowtype;
  body text;
begin
  if coalesce(p_website, '') <> '' then return json_build_object('ticket', 0); end if;
  if coalesce(p_kind, '') !~ '^[a-z-]{2,30}$' or btrim(coalesce(p_key, '')) = '' or char_length(p_key) > 200 then
    raise exception 'We couldn’t tell which page this is about.';
  end if;
  if v_field = '' then raise exception 'Please pick what’s wrong.'; end if;
  if char_length(coalesce(v_value, '')) > 300 or char_length(coalesce(v_note, '')) > 1000 or char_length(coalesce(v_url, '')) > 600 then
    raise exception 'That is a bit long. Please shorten it.';
  end if;
  if v_url is not null and v_url !~* '^https?://[^\s/]+\.[^\s]+$' then raise exception 'The source should be a web link (https://…).'; end if;

  if uid is not null then
    if is_suspended(uid) then raise exception 'This account is suspended.'; end if;
    select lower(u.email) into v_email from auth.users u where u.id = uid;
    select p.name into v_name from profiles p where p.id = uid;
  end if;
  if v_name = '' then v_name := 'Traveller'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    if uid is null and v_email <> '' then raise exception 'Please check your email address, or leave it empty.'; end if;
    v_email := 'no-reply@getmethere.travel'; -- signed out without an email: we can't reply, but the fix still counts
  end if;

  -- Spam guards: a handful a day per person, one per record per person a day, and a ceiling on anonymous ones.
  if uid is not null and (select count(*) from data_reports where user_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Thanks for all the reports today! We’ll work through those first.';
  end if;
  if exists (select 1 from data_reports where kind = p_kind and key = p_key and field = v_field
             and coalesce(user_id::text, '') = coalesce(uid::text, '') and uid is not null and created_at > now() - interval '1 day') then
    raise exception 'You already told us about this today. Thanks!';
  end if;
  if uid is null and (select count(*) from data_reports where user_id is null and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'We are getting a lot of reports right now. Please try again in a little while.';
  end if;

  body := format(E'%s on %s\n\nWhat’s wrong: %s', v_label, coalesce(p_page, ''), v_field)
    || case when v_value is not null then E'\nWhat’s right: ' || v_value else '' end
    || case when v_url is not null then E'\nSource: ' || v_url else '' end
    || case when v_note is not null then E'\n\n' || v_note else '' end
    || E'\n\nThe re-check will look for this on a trusted source and apply it if it’s confirmed. Admin → Data health shows the result.';

  insert into support_tickets (user_id, name, email, topic, subject, page, user_seen_at, status)
    values (uid, left(v_name, 60), v_email, 'feedback', left('Something wrong: ' || v_label, 120), left(p_page, 300), now(),
            case when v_email = 'no-reply@getmethere.travel' then 'answered' else 'open' end)
    returning * into t;
  insert into support_messages (ticket_id, author_id, from_admin, body) values (t.id, uid, false, left(body, 4000));

  insert into data_reports (kind, key, label, page, field, value, source_url, note, user_id, ticket_id,
                            status)
    values (p_kind, p_key, v_label, left(p_page, 300), v_field, v_value, v_url, v_note, uid, t.id,
            case when v_value is null then 'noted' else 'new' end)
    returning * into rep;

  -- To the front of the queue (records not in the ledger, like places, get a row so the report is tracked).
  insert into data_records (kind, key, label, path, priority, in_code)
    values (p_kind, p_key, v_label, left(p_page, 300), case when v_url is not null then 2 else 1 end, false)
    on conflict (kind, key) do update set priority = greatest(data_records.priority, excluded.priority);

  return json_build_object('ticket', t.number, 'report', rep.id);
end;
$$;
revoke all on function public.data_report_submit(text, text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.data_report_submit(text, text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- 6. The re-check job (api/data-recheck.ts, service role) -------------------------------------------------

-- Copies the code's ledger in. Keeps the live fields (status, fails, priority); a record whose file now says it
-- was checked later than our last run starts fresh (the weekly slot fixed it).
create or replace function public.data_sync_records(p_rows jsonb) returns integer
  language plpgsql security definer set search_path to 'public'
as $$
declare n integer;
begin
  if auth.role() <> 'service_role' and not is_admin() then raise exception 'Not allowed.'; end if;
  with src as (
    select * from jsonb_to_recordset(p_rows) as x(kind text, key text, label text, path text, confidence text,
      source_url text, source_tier smallint, source_note text, checked_at date, file text, expect text[])
  )
  insert into data_records as r (kind, key, label, path, confidence, source_url, source_tier, source_note, checked_at, file, expect, in_code, synced_at)
  select kind, key, left(label, 300), left(path, 300), confidence, left(source_url, 600), source_tier, left(source_note, 600), checked_at, left(file, 200), coalesce(expect, '{}'), true, now()
  from src
  on conflict (kind, key) do update set
    label = excluded.label, path = excluded.path, confidence = excluded.confidence, source_url = excluded.source_url,
    source_tier = excluded.source_tier, source_note = excluded.source_note, file = excluded.file, expect = excluded.expect,
    in_code = true, synced_at = now(),
    checked_at = greatest(r.checked_at, excluded.checked_at),
    -- The file was re-checked after our last failure: give it a clean slate.
    status = case when excluded.checked_at > coalesce(r.last_run_at::date, '1900-01-01') then 'ok' else r.status end,
    fails = case when excluded.checked_at > coalesce(r.last_run_at::date, '1900-01-01') then 0 else r.fails end;
  get diagnostics n = row_count;
  -- Gone from the code (and not a place/event a traveller reported): mark it, so the counts stay true.
  update data_records set in_code = false
    where kind in (select distinct x ->> 'kind' from jsonb_array_elements(p_rows) x)
      and synced_at < now() - interval '1 minute' and in_code;
  return n;
end;
$$;

-- The next records to re-check: reported first, then the least sure, then the oldest. The server job asks only
-- for records it can check (a saved link, not unverified); Admin's queue and the weekly slot see everything.
drop function if exists public.data_recheck_due(integer);
create or replace function public.data_recheck_due(p_limit integer default 25, p_server boolean default false)
  returns setof public.data_records
  language sql stable security definer set search_path to 'public'
as $$
  select * from data_records
  where (in_code or priority > 0) and status <> 'removed'
    and (not p_server or (source_url is not null and confidence <> 'unverified'))
    and (auth.role() = 'service_role' or is_admin())
  order by priority desc,
    case confidence when 'unverified' then 0 when 'sourced' then 1 else 2 end,
    checked_at nulls first, last_run_at nulls first
  limit least(greatest(p_limit, 1), 200);
$$;

-- One record's result. passed: the source still confirms it. failed: it doesn't (twice = taken down).
-- skipped: nothing the server can check (no link); the weekly slot will source it.
create or replace function public.data_recheck_result(p_kind text, p_key text, p_outcome text, p_note text default null,
  p_confidence text default null, p_source_url text default null, p_source_tier smallint default null)
  returns text
  language plpgsql security definer set search_path to 'public'
as $$
declare r data_records%rowtype;
begin
  if auth.role() <> 'service_role' and not is_admin() then raise exception 'Not allowed.'; end if;
  select * into r from data_records where kind = p_kind and key = p_key for update;
  if not found then return 'missing'; end if;
  if p_outcome = 'passed' then
    update data_records set status = 'ok', fails = 0, priority = 0, checked_at = current_date, last_run_at = now(),
      last_result = left(coalesce(p_note, 'Source still confirms it.'), 400),
      confidence = coalesce(p_confidence, confidence), source_url = coalesce(p_source_url, source_url), source_tier = coalesce(p_source_tier, source_tier)
      where kind = p_kind and key = p_key;
    return 'ok';
  elsif p_outcome = 'failed' then
    update data_records set fails = fails + 1, last_run_at = now(), last_result = left(coalesce(p_note, 'Source no longer confirms it.'), 400),
      status = case when fails + 1 >= 2 then 'removed' else 'failing' end
      where kind = p_kind and key = p_key;
    return case when r.fails + 1 >= 2 then 'removed' else 'failing' end;
  else
    update data_records set last_run_at = now(), last_result = left(coalesce(p_note, 'Nothing the server can check; left for the weekly slot.'), 400)
      where kind = p_kind and key = p_key;
    return 'skipped';
  end if;
end;
$$;

-- New reports with a value to check, oldest first (the record's own source link comes along).
create or replace function public.data_reports_due(p_limit integer default 25)
  returns table (id uuid, kind text, key text, label text, field text, value text, source_url text, record_url text, user_id uuid)
  language sql stable security definer set search_path to 'public'
as $$
  select d.id, d.kind, d.key, d.label, d.field, d.value, d.source_url, r.source_url, d.user_id
  from data_reports d left join data_records r on r.kind = d.kind and r.key = d.key
  where d.status = 'new' and d.value is not null and (auth.role() = 'service_role' or is_admin())
  order by d.created_at
  limit least(greatest(p_limit, 1), 100);
$$;

-- A report's result. confirmed: a trusted page shows the fix, so it shows on the page at once and the
-- reporter is thanked. not_confirmed: an exception for Admin → Data health.
create or replace function public.data_report_result(p_id uuid, p_status text, p_note text default null, p_url text default null)
  returns void
  language plpgsql security definer set search_path to 'public'
as $$
declare d data_reports%rowtype;
begin
  if auth.role() <> 'service_role' and not is_admin() then raise exception 'Not allowed.'; end if;
  if p_status not in ('confirmed', 'not_confirmed', 'applied', 'dismissed', 'new') then raise exception 'Unknown status.'; end if;
  update data_reports set status = p_status, result_note = left(p_note, 400), confirmed_url = coalesce(left(p_url, 600), confirmed_url), checked_at = now()
    where id = p_id returning * into d;
  if not found then return; end if;
  if p_status = 'confirmed' then
    update data_records set priority = 0, checked_at = current_date, last_run_at = now(),
      last_result = left('Traveller fix confirmed: ' || d.field || ' → ' || coalesce(d.value, ''), 400)
      where kind = d.kind and key = d.key;
    perform notify(d.user_id, 'data_fix', 'Thanks! Your fix is live',
      format('We checked “%s” for %s and updated it.', d.field, d.label), d.page, 'data_fix:' || d.id);
    if d.ticket_id is not null then
      insert into support_messages (ticket_id, author_id, from_admin, body, email_status)
        select d.ticket_id, null, true, format(E'Thanks! We found your fix on %s and it’s now on the page.', coalesce(p_url, 'a trusted source')),
          case when t.email = 'no-reply@getmethere.travel' then 'skipped' else 'queued' end
        from support_tickets t where t.id = d.ticket_id;
      update support_tickets set status = 'closed', last_message_at = now(), last_from_admin = true where id = d.ticket_id;
    end if;
  end if;
end;
$$;

create or replace function public.data_run_log(p_run jsonb) returns bigint
  language plpgsql security definer set search_path to 'public'
as $$
declare v bigint;
begin
  if auth.role() <> 'service_role' and not is_admin() then raise exception 'Not allowed.'; end if;
  insert into data_runs (started_at, finished_at, run_by, synced, checked, passed, failed, removed, confirmed, not_confirmed, notes)
  values (coalesce((p_run ->> 'started_at')::timestamptz, now()), now(), coalesce(p_run ->> 'run_by', 'cron'),
    coalesce((p_run ->> 'synced')::int, 0), coalesce((p_run ->> 'checked')::int, 0), coalesce((p_run ->> 'passed')::int, 0),
    coalesce((p_run ->> 'failed')::int, 0), coalesce((p_run ->> 'removed')::int, 0), coalesce((p_run ->> 'confirmed')::int, 0),
    coalesce((p_run ->> 'not_confirmed')::int, 0), coalesce(p_run -> 'notes', '[]'::jsonb))
  returning id into v;
  delete from data_runs where started_at < now() - interval '180 days';
  return v;
end;
$$;

revoke all on function public.data_sync_records(jsonb) from public, anon;
revoke all on function public.data_recheck_due(integer, boolean) from public, anon;
revoke all on function public.data_recheck_result(text, text, text, text, text, text, smallint) from public, anon;
revoke all on function public.data_reports_due(integer) from public, anon;
revoke all on function public.data_report_result(uuid, text, text, text) from public, anon;
revoke all on function public.data_run_log(jsonb) from public, anon;
grant execute on function public.data_sync_records(jsonb) to authenticated, service_role;
grant execute on function public.data_recheck_due(integer, boolean) to authenticated, service_role;
grant execute on function public.data_recheck_result(text, text, text, text, text, text, smallint) to authenticated, service_role;
grant execute on function public.data_reports_due(integer) to authenticated, service_role;
grant execute on function public.data_report_result(uuid, text, text, text) to authenticated, service_role;
grant execute on function public.data_run_log(jsonb) to authenticated, service_role;

-- 7. Admin → Data health ---------------------------------------------------------------------------------

-- Catalog places, graded from their own checks: a Wikidata or Google match = sourced (tier 2 references).
-- Empty when place-candidates.sql (places.checks) hasn't been run yet.
create or replace function public.data_place_counts()
  returns table (kind text, verified bigint, sourced bigint, unverified bigint, failing bigint, removed bigint, oldest date)
  language plpgsql stable security definer set search_path to 'public'
as $$
begin
  return query execute $q$
    select 'place'::text, 0::bigint,
      count(*) filter (where (checks -> 'wikidata' ->> 'result') = 'matched' or (checks -> 'google' ->> 'result') in ('found', 'picked')),
      count(*) filter (where not coalesce((checks -> 'wikidata' ->> 'result') = 'matched' or (checks -> 'google' ->> 'result') in ('found', 'picked'), false)),
      0::bigint, 0::bigint, min(last_checked_at)::date
    from places $q$;
exception when others then
  return;
end;
$$;
revoke all on function public.data_place_counts() from public, anon, authenticated;

create or replace function public.admin_data_health() returns json
  language plpgsql stable security definer set search_path to 'public'
as $$
declare out json;
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  select json_build_object(
    'counts', (
      select coalesce(json_agg(c order by c.kind), '[]'::json) from (
        select kind,
          count(*) filter (where confidence = 'verified' and status <> 'removed') as verified,
          count(*) filter (where confidence = 'sourced' and status <> 'removed') as sourced,
          count(*) filter (where confidence = 'unverified' and status <> 'removed') as unverified,
          count(*) filter (where status = 'failing') as failing,
          count(*) filter (where status = 'removed') as removed,
          min(checked_at) as oldest
        from data_records where in_code group by kind
        union all
        select * from data_place_counts()
      ) c
    ),
    'queue', (select coalesce(json_agg(q), '[]'::json) from (
      select kind, key, label, path, confidence, source_url, checked_at, status, fails, priority, last_result
      from data_recheck_due(40)) q),
    'problems', (select coalesce(json_agg(p), '[]'::json) from (
      select kind, key, label, path, confidence, source_url, status, fails, last_result, last_run_at
      from data_records where status in ('failing', 'removed') order by last_run_at desc nulls last limit 40) p),
    'reports', (select coalesce(json_agg(r), '[]'::json) from (
      select d.id, d.kind, d.key, d.label, d.page, d.field, d.value, d.source_url, d.note, d.status, d.result_note,
        d.confirmed_url, d.created_at, t.number as ticket
      from data_reports d left join support_tickets t on t.id = d.ticket_id
      order by d.created_at desc limit 40) r),
    'runs', (select coalesce(json_agg(x), '[]'::json) from (
      select id, started_at, finished_at, run_by, synced, checked, passed, failed, removed, confirmed, not_confirmed, notes
      from data_runs order by started_at desc limit 10) x)
  ) into out;
  return out;
end;
$$;
revoke all on function public.admin_data_health() from public, anon;
grant execute on function public.admin_data_health() to authenticated;

-- An admin can put a taken-down record back (e.g. the source page moved) or dismiss a report.
create or replace function public.admin_data_restore(p_kind text, p_key text) returns void
  language plpgsql security definer set search_path to 'public'
as $$
begin
  if not is_admin() then raise exception 'Admins only.'; end if;
  update data_records set status = 'ok', fails = 0, last_result = 'Put back by an admin.' where kind = p_kind and key = p_key;
end;
$$;
revoke all on function public.admin_data_restore(text, text) from public, anon;
grant execute on function public.admin_data_restore(text, text) to authenticated;
