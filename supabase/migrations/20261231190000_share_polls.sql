-- "Help us pick": a poll from a trip that friends outside the trip vote on through a link.
-- Someone on the trip turns one of its open polls (options: details.choice) into a share poll; its link
-- (/pick/<id>) and Story card go on Instagram, WhatsApp and so on. The poll page shows only the question
-- and the options (title, a line, a photo), never the rest of the trip, so it works for private trips too.
-- Voting needs an account (one vote per person, changeable). People on the trip see the friends' votes
-- next to their own poll. Safe to run more than once.

create table if not exists public.share_polls (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  -- The option set on the trip (itinerary_items.details->>'choice').
  choice text not null check (char_length(choice) between 1 and 60),
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  question text not null check (char_length(question) between 1 and 120),
  -- [{ "key": "<item id>", "title": "...", "sub": "...", "photo": "https://..." }], 2 to 4 of them.
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 4),
  created_at timestamptz not null default now(),
  unique (trip_id, choice)
);
alter table public.share_polls enable row level security;

create table if not exists public.share_poll_votes (
  poll_id uuid not null references public.share_polls(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  option_key text not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);
alter table public.share_poll_votes enable row level security;
create index if not exists share_poll_votes_poll on public.share_poll_votes (poll_id);

-- No direct reads or writes: everything goes through the functions below, so nobody can list every poll
-- or see who voted for what.
revoke all on table public.share_polls from anon, authenticated;
revoke all on table public.share_poll_votes from anon, authenticated;

-- Make (or refresh) the share poll for an option set. Only people on the trip. Returns its id.
create or replace function public.make_share_poll(p_trip uuid, p_choice text, p_question text, p_options jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.is_trip_member(p_trip) then
    raise exception 'Only people on this trip can share its polls.';
  end if;
  -- Keep only the fields the poll page shows, each trimmed to a sensible size.
  p_options := (
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'key', left(o->>'key', 60),
      'title', left(coalesce(nullif(btrim(o->>'title'), ''), 'Option'), 80),
      'sub', left(nullif(btrim(o->>'sub'), ''), 80),
      'photo', case when o->>'photo' like 'https://%' then left(o->>'photo', 600) end
    )))
    from jsonb_array_elements(p_options) o
    where coalesce(o->>'key', '') <> ''
  );
  insert into public.share_polls (trip_id, choice, question, options)
  values (p_trip, left(p_choice, 60), left(btrim(p_question), 120), p_options)
  on conflict (trip_id, choice) do update set question = excluded.question, options = excluded.options
  returning id into v_id;
  return v_id;
end;
$$;

-- What a poll page shows: the question, the options, the vote counts, your vote, who asked (first name)
-- and the trip id only when the trip is one a visitor could open anyway.
create or replace function public.share_poll(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', p.id,
    'question', p.question,
    'options', p.options,
    'counts', coalesce((select jsonb_object_agg(option_key, n) from (select option_key, count(*) n from public.share_poll_votes where poll_id = p.id group by option_key) c), '{}'::jsonb),
    'total', (select count(*) from public.share_poll_votes where poll_id = p.id),
    'mine', (select option_key from public.share_poll_votes where poll_id = p.id and user_id = auth.uid()),
    'asked_by', (select coalesce(nullif(pr.first_name, ''), split_part(pr.name, ' ', 1)) from public.profiles pr where pr.id = p.created_by),
    'trip_id', case when t.visibility <> 'private' or public.is_trip_member(t.id) then t.id end,
    'trip_title', case when t.visibility <> 'private' or public.is_trip_member(t.id) then t.title end,
    'on_trip', public.is_trip_member(t.id),
    'decided', exists (select 1 from public.itinerary_items i where i.trip_id = t.id and i.details->>'choice' = p.choice and (i.details->>'picked')::boolean)
  )
  from public.share_polls p
  join public.trips t on t.id = p.trip_id
  where p.id = p_id;
$$;

-- Vote (or change your vote). Signed in only; the option must be one of the poll's.
create or replace function public.vote_share_poll(p_id uuid, p_option text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to vote.';
  end if;
  if not exists (select 1 from public.share_polls p, jsonb_array_elements(p.options) o where p.id = p_id and o->>'key' = p_option) then
    raise exception 'That option isn''t in this poll.';
  end if;
  insert into public.share_poll_votes (poll_id, option_key) values (p_id, p_option)
  on conflict (poll_id, user_id) do update set option_key = excluded.option_key, created_at = now();
end;
$$;

-- For the trip page: each shared poll's link and friends' votes, for people on the trip.
create or replace function public.trip_share_polls(p_trip uuid)
returns table (id uuid, choice text, counts jsonb, total bigint)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.choice,
    coalesce((select jsonb_object_agg(option_key, n) from (select option_key, count(*) n from public.share_poll_votes v where v.poll_id = p.id group by option_key) c), '{}'::jsonb),
    (select count(*) from public.share_poll_votes v where v.poll_id = p.id)
  from public.share_polls p
  where p.trip_id = p_trip and public.is_trip_member(p_trip);
$$;

revoke all on function public.make_share_poll(uuid, text, text, jsonb) from public;
revoke all on function public.vote_share_poll(uuid, text) from public;
revoke all on function public.trip_share_polls(uuid) from public;
revoke all on function public.share_poll(uuid) from public;
grant execute on function public.make_share_poll(uuid, text, text, jsonb) to authenticated;
grant execute on function public.vote_share_poll(uuid, text) to authenticated;
grant execute on function public.trip_share_polls(uuid) to authenticated;
grant execute on function public.share_poll(uuid) to anon, authenticated;

-- Undo:
-- drop function if exists public.make_share_poll(uuid, text, text, jsonb), public.share_poll(uuid),
--   public.vote_share_poll(uuid, text), public.trip_share_polls(uuid);
-- drop table if exists public.share_poll_votes, public.share_polls;
