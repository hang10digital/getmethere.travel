-- Live updates through Realtime Broadcast instead of Postgres Changes (speed audit, 2026-12-18).
--
-- Before: every open trip page asked Realtime to watch up to 14 tables. Realtime then read the database's
-- change log nonstop and checked each change against each watcher's access: the single biggest load on the
-- database (510,000 change-log reads in pg_stat_statements). Now the database sends one small message per
-- change (one per statement for a bulk change) to a private channel, and Realtime checks who may join each
-- channel once, with the rules below.
--
-- Channels (all private):
--   trip-view:<trip id>      plans, the trip itself, its members   anyone who can view the trip
--   trip-members:<trip id>   chat, votes, to-dos, saved resources  people on the trip
--   trip-planners:<trip id>  prices, budget, payments, expenses, attachments   planners
--   dm:<thread id>           direct messages                       people in the conversation
--   user:<user id>           your conversation list changed        you
--
-- Messages carry ids only (the app reloads), except new chat and direct messages, which carry the row so
-- they appear at once. Safe to re-run. The app keeps using Postgres Changes until this has run
-- (live_mode() below), so it can run before or after the deploy.
-- To go back: drop function public.live_mode();  (each browser switches back on its next visit).

-- 1. Sending ------------------------------------------------------------------------------------------

-- Sends one message; a failure is only logged, so live updates can never block a save. The same message
-- is sent once per transaction (adding 40 plans also touches the trip row 40 times: one "trip changed").
create or replace function public.live_send(p_topic text, p_payload jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  sig text := md5(p_topic || p_payload::text);
  sent text := coalesce(current_setting('live.sent', true), '');
begin
  if position(sig in sent) > 0 then return; end if;
  perform set_config('live.sent', right(sent || ',' || sig, 33 * 500), true);
  perform realtime.send(p_payload, 'change', p_topic, true);
exception when others then
  raise warning 'live_send %: %', p_topic, sqlerrm;
end;
$$;
revoke all on function public.live_send(text, jsonb) from public, anon, authenticated;

-- Statement-level: one message per trip per statement (an AI draft adding 40 plans sends one, not 40).
-- TG_ARGV[0] = the trip id column ('id' for trips, else 'trip_id'), TG_ARGV[1] = the audience.
-- The changed rows' ids ride along (up to 200) so the app can drop deleted plans and votes.
create or replace function public.live_trip_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  col text := tg_argv[0];
  topic text := tg_argv[1];
  op text := lower(tg_op);
  r record;
begin
  for r in execute format(
    $q$select %1$I as trip_id,
              (array_agg(coalesce(to_jsonb(x) ->> 'id', to_jsonb(x) ->> 'item_id')))[1:200] as ids,
              (array_agg(to_jsonb(x) ->> 'user_id'))[1:200] as users
       from %2$I x group by 1$q$,
    col, case when tg_op = 'DELETE' then 'old_rows' else 'new_rows' end)
  loop
    continue when r.trip_id is null;
    perform public.live_send(topic || ':' || r.trip_id,
      jsonb_build_object('table', tg_table_name, 'op', op, 'ids', to_jsonb(r.ids), 'users', to_jsonb(r.users)));
  end loop;
  return null;
end;
$$;

-- Row-level for chat and direct messages: new ones carry the row so they show at once.
create or replace function public.live_row_change()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  rec jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  scope text := tg_argv[0];
  topic text;
begin
  topic := case scope
    when 'trip-members' then 'trip-members:' || (rec ->> 'trip_id')
    when 'dm' then 'dm:' || (rec ->> 'thread_id')
    when 'user' then 'user:' || (rec ->> 'user_id')
  end;
  if topic is null then return null; end if;
  perform public.live_send(topic, jsonb_build_object(
    'table', tg_table_name,
    'op', lower(tg_op),
    'ids', jsonb_build_array(rec ->> 'id'),
    'new', case when tg_op = 'INSERT' and scope <> 'user' then rec end));
  return null;
end;
$$;

-- 2. Triggers -----------------------------------------------------------------------------------------

do $$
declare
  t record;
  ev text;
begin
  for t in select * from (values
      ('itinerary_items', 'trip_id', 'trip-view'),
      ('trips', 'id', 'trip-view'),
      ('trip_members', 'trip_id', 'trip-view'),
      ('trip_item_votes', 'trip_id', 'trip-members'),
      ('trip_todos', 'trip_id', 'trip-members'),
      ('trip_resources', 'trip_id', 'trip-members'),
      ('item_attachments', 'trip_id', 'trip-planners'),
      ('item_costs', 'trip_id', 'trip-planners'),
      ('trip_budgets', 'trip_id', 'trip-planners'),
      ('trip_payments', 'trip_id', 'trip-planners'),
      ('trip_expenses', 'trip_id', 'trip-planners')
    ) v(tbl, col, topic)
  loop
    continue when to_regclass('public.' || t.tbl) is null;
    foreach ev in array array['insert', 'update', 'delete'] loop
      execute format('drop trigger if exists live_%s on public.%I', ev, t.tbl);
      execute format(
        'create trigger live_%1$s after %1$s on public.%2$I referencing %3$s table as %4$s for each statement execute function public.live_trip_change(%5$L, %6$L)',
        ev, t.tbl, case when ev = 'delete' then 'old' else 'new' end, case when ev = 'delete' then 'old_rows' else 'new_rows' end, t.col, t.topic);
    end loop;
  end loop;

  for t in select * from (values
      ('trip_comments', 'trip-members'),
      ('dm_messages', 'dm'),
      ('dm_members', 'user')
    ) v(tbl, scope)
  loop
    continue when to_regclass('public.' || t.tbl) is null;
    execute format('drop trigger if exists live_row on public.%I', t.tbl);
    execute format('create trigger live_row after insert or update or delete on public.%I for each row execute function public.live_row_change(%L)', t.tbl, t.scope);
  end loop;
end;
$$;

-- 3. Who may listen -----------------------------------------------------------------------------------

-- The id part of a topic, as a uuid (null for anything malformed, so a bad topic is simply refused).
create or replace function public.live_topic_id(p_topic text)
returns uuid language sql immutable set search_path = '' as $$
  select case when split_part(p_topic, ':', 2) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(p_topic, ':', 2)::uuid end;
$$;

create or replace function public.live_can_listen(p_topic text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(case split_part(p_topic, ':', 1)
    when 'trip-view' then public.can_view_trip(public.live_topic_id(p_topic))
    when 'trip-members' then public.is_trip_member(public.live_topic_id(p_topic))
    when 'trip-planners' then public.can_edit_trip(public.live_topic_id(p_topic))
    when 'dm' then exists (select 1 from public.dm_members m where m.thread_id = public.live_topic_id(p_topic) and m.user_id = auth.uid())
    when 'user' then public.live_topic_id(p_topic) = auth.uid()
  end, false);
$$;
grant execute on function public.live_can_listen(text) to anon, authenticated;

drop policy if exists "live listeners" on realtime.messages;
create policy "live listeners" on realtime.messages for select to anon, authenticated
  using (realtime.messages.extension = 'broadcast' and public.live_can_listen((select realtime.topic())));

-- 4. Tell the app ---------------------------------------------------------------------------------------

create or replace function public.live_mode()
returns text language sql stable set search_path = '' as $$ select 'broadcast'::text $$;
grant execute on function public.live_mode() to anon, authenticated;

notify pgrst, 'reload schema';

select 'Live updates now use Broadcast. Once the app deploy is live, the old feed stops on its own (no one subscribes to it).' as result;
