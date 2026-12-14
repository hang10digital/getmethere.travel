-- Richer pro planner profiles (builds on pro-planners.sql):
--   planner_profiles  cover photo, headshot, languages, years planning, fees, social links
--   client_feedback   share_ok (the client said the planner may quote them) + featured (the planner shows it)
--   planner_inquiries "Plan my trip" requests from the planner's public page, read by the planner in /pro
--   planner_page()    now also returns stats, featured reviews and more sample trips
-- Safe to run more than once.

-- 1. More about the planner -----------------------------------------------------------------------

alter table public.planner_profiles add column if not exists cover_url text check (char_length(cover_url) <= 600);
alter table public.planner_profiles add column if not exists headshot_url text check (char_length(headshot_url) <= 600);
alter table public.planner_profiles add column if not exists languages text[] not null default '{}' check (cardinality(languages) <= 10);
alter table public.planner_profiles add column if not exists years_planning smallint check (years_planning between 0 and 70);
alter table public.planner_profiles add column if not exists fee_note text check (char_length(fee_note) <= 160);
alter table public.planner_profiles add column if not exists price_level smallint check (price_level between 1 and 4);
alter table public.planner_profiles add column if not exists instagram text check (char_length(instagram) <= 60);
alter table public.planner_profiles add column if not exists tiktok text check (char_length(tiktok) <= 60);
alter table public.planner_profiles add column if not exists facebook text check (char_length(facebook) <= 200);

-- 2. Client reviews -------------------------------------------------------------------------------

alter table public.client_feedback add column if not exists share_ok boolean not null default false;
alter table public.client_feedback add column if not exists featured boolean not null default false;

-- Only a note the client agreed to share can be featured.
create or replace function public.guard_featured_feedback() returns trigger
language plpgsql as $$
begin
  if new.featured and not new.share_ok then new.featured := false; end if;
  if current_user = 'authenticated' then new.share_ok := old.share_ok; end if;
  return new;
end;
$$;
drop trigger if exists client_feedback_guard_featured on public.client_feedback;
create trigger client_feedback_guard_featured before update on public.client_feedback
  for each row execute function public.guard_featured_feedback();

-- Same as before plus `share`: the client lets the planner quote this note on their profile.
drop function if exists public.client_feedback_add(text, uuid, integer, text, text);
create or replace function public.client_feedback_add(code text, item uuid, vote integer, comment text, author text, share boolean default false)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  l client_links;
  new_id uuid;
  body text := nullif(trim(coalesce(comment, '')), '');
begin
  select * into l from client_links where client_links.code = client_feedback_add.code;
  if l.code is null or l.revoked_at is not null then raise exception 'This link has been switched off'; end if;
  if item is not null and not exists (select 1 from itinerary_items where id = item and trip_id = l.trip_id) then
    raise exception 'That plan is no longer on the trip';
  end if;
  if (select count(*) from client_feedback f where f.link_code = l.code and f.created_at > now() - interval '1 day') >= 300 then
    raise exception 'That''s a lot of feedback for one day. Try again tomorrow.';
  end if;
  if body is null then
    if item is null then raise exception 'Pick a plan to vote on'; end if;
    delete from client_feedback f where f.link_code = l.code and f.item_id = item and f.comment is null;
    if coalesce(vote, 0) = 0 then return null; end if;
    insert into client_feedback (link_code, trip_id, item_id, vote, author_name)
      values (l.code, l.trip_id, item, sign(vote)::smallint, left(nullif(trim(author), ''), 60))
      returning id into new_id;
  else
    insert into client_feedback (link_code, trip_id, item_id, comment, author_name, share_ok)
      values (l.code, l.trip_id, item, left(body, 1000), left(nullif(trim(author), ''), 60), coalesce(share, false) and item is null)
      returning id into new_id;
  end if;
  return new_id;
end;
$$;
revoke all on function public.client_feedback_add(text, uuid, integer, text, text, boolean) from public;
grant execute on function public.client_feedback_add(text, uuid, integer, text, text, boolean) to anon, authenticated;

-- 3. "Plan my trip" requests ------------------------------------------------------------------------

create table if not exists public.planner_inquiries (
  id uuid primary key default gen_random_uuid(),
  planner_id uuid not null references public.profiles(id) on delete cascade,
  from_user uuid references public.profiles(id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) <= 200),
  destination text check (char_length(destination) <= 120),
  dates text check (char_length(dates) <= 80),
  travellers text check (char_length(travellers) <= 80),
  budget text check (char_length(budget) <= 80),
  message text check (char_length(message) <= 2000),
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index if not exists planner_inquiries_planner on public.planner_inquiries (planner_id, created_at desc);

alter table public.planner_inquiries enable row level security;
drop policy if exists "planner inquiries: planner reads" on public.planner_inquiries;
create policy "planner inquiries: planner reads" on public.planner_inquiries for select to authenticated
  using (planner_id = auth.uid());
drop policy if exists "planner inquiries: planner updates" on public.planner_inquiries;
create policy "planner inquiries: planner updates" on public.planner_inquiries for update to authenticated
  using (planner_id = auth.uid()) with check (planner_id = auth.uid());
drop policy if exists "planner inquiries: planner deletes" on public.planner_inquiries;
create policy "planner inquiries: planner deletes" on public.planner_inquiries for delete to authenticated
  using (planner_id = auth.uid());
grant select, update, delete on public.planner_inquiries to authenticated;

-- Anyone (no account needed) can ask a listed planner for help, a few times a day.
create or replace function public.ask_planner(planner uuid, name text, email text, destination text, dates text,
                                              travellers text, budget text, message text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  new_id uuid;
  addr text := lower(trim(coalesce(email, '')));
begin
  if not exists (select 1 from planner_profiles pp join profiles p on p.id = pp.user_id
                 where pp.user_id = planner and pp.listed and p.plan = 'planner') then
    raise exception 'This planner isn''t taking requests right now';
  end if;
  if nullif(trim(coalesce(name, '')), '') is null then raise exception 'Add your name'; end if;
  if addr !~ '^\S+@\S+\.\S+$' then raise exception 'Enter a valid email address'; end if;
  if (select count(*) from planner_inquiries i where i.planner_id = planner and lower(i.email) = addr
        and i.created_at > now() - interval '1 day') >= 3 then
    raise exception 'You''ve already sent a few requests today. The planner will be in touch.';
  end if;
  if (select count(*) from planner_inquiries i where i.planner_id = planner and i.created_at > now() - interval '1 hour') >= 30 then
    raise exception 'This planner has a lot of requests right now. Try again later.';
  end if;
  insert into planner_inquiries (planner_id, from_user, name, email, destination, dates, travellers, budget, message)
  values (planner, auth.uid(), left(trim(name), 80), left(addr, 200), left(nullif(trim(destination), ''), 120),
          left(nullif(trim(dates), ''), 80), left(nullif(trim(travellers), ''), 80), left(nullif(trim(budget), ''), 80),
          left(nullif(trim(message), ''), 2000))
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.ask_planner(uuid, text, text, text, text, text, text, text) from public;
grant execute on function public.ask_planner(uuid, text, text, text, text, text, text, text) to anon, authenticated;

-- 4. The public page --------------------------------------------------------------------------------

create or replace function public.planner_page(planner uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'profile', to_jsonb(pp) - 'listed',
    'name', p.name, 'avatar_url', p.avatar_url, 'username', p.username,
    -- Public trips, templates first, newest first.
    'samples', coalesce((select jsonb_agg(s order by s.tpl desc, s.created_at desc)
                         from (select t.id, t.title, t.cover_url, t.cover_emoji, t.start_date, t.end_date, t.destination,
                                      t.is_template as tpl, t.created_at
                               from trips t where t.owner_id = pp.user_id and t.visibility = 'public' and t.hidden_at is null
                               order by t.is_template desc, t.created_at desc limit 9) s), '[]'::jsonb),
    'reviews', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'comment', f.comment, 'author_name', f.author_name,
                                                             'trip_title', t.title, 'destination', t.destination,
                                                             'created_at', f.created_at) order by f.created_at desc)
                         from client_feedback f join trips t on t.id = f.trip_id
                         where t.owner_id = pp.user_id and f.featured and f.share_ok and f.comment is not null), '[]'::jsonb),
    'stats', jsonb_build_object(
      'client_trips', (select count(distinct l.trip_id) from client_links l join trips t on t.id = l.trip_id where t.owner_id = pp.user_id),
      'trips', (select count(*) from trips t where t.owner_id = pp.user_id),
      'loves', (select count(*) from client_feedback f join trips t on t.id = f.trip_id where t.owner_id = pp.user_id and f.vote = 1)
    ))
  from planner_profiles pp join profiles p on p.id = pp.user_id
  where pp.user_id = planner and pp.listed and p.plan = 'planner';
$$;
revoke all on function public.planner_page(uuid) from public;
grant execute on function public.planner_page(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
