-- Admin → Users → one user: account facts for the header, plan history, activity, support tickets,
-- partner clicks, saves/votes/lists/friends, and private admin notes. Safe to re-run.
-- Needs admin.sql, business-dashboard.sql, support.sql, public-profiles.sql and the Admin → Users table SQL first.

create table if not exists public.admin_notes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  admin_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists admin_notes_user_idx on public.admin_notes (user_id, created_at desc);
alter table public.admin_notes enable row level security;
-- No policies: only the admin_* functions below touch it.

create or replace function public.admin_user_extras(target uuid) returns jsonb
  language plpgsql stable security definer set search_path to 'public'
as $$
declare result jsonb;
begin
  perform require_admin();
  select jsonb_build_object(
    'username', p.username,
    'profile_visibility', p.profile_visibility,
    'home_airport', p.home_airport,
    'plan_renews_at', p.plan_renews_at,
    'paid_since', case when p.plan <> 'free' then
        (select max(c.changed_at) from plan_changes c where c.user_id = p.id and c.old_plan = 'free' and c.new_plan <> 'free') end,
    'plan_history', coalesce((
        select jsonb_agg(jsonb_build_object('old_plan', c.old_plan, 'new_plan', c.new_plan, 'changed_at', c.changed_at) order by c.changed_at desc)
        from (select * from plan_changes where user_id = p.id order by changed_at desc limit 20) c), '[]'::jsonb),
    'active_days_30', (select count(distinct (a.hour at time zone 'UTC')::date) from user_activity a
                       where a.user_id = p.id and a.hour >= now() - interval '30 days'),
    'active_days_total', (select count(distinct (a.hour at time zone 'UTC')::date) from user_activity a where a.user_id = p.id),
    'first_active', (select min(a.hour) from user_activity a where a.user_id = p.id),
    'last_active', (select max(a.hour) from user_activity a where a.user_id = p.id),
    'activity', coalesce((
        select jsonb_agg(jsonb_build_object('day', d.day, 'value', coalesce(x.n, 0)) order by d.day)
        from generate_series((now() at time zone 'UTC')::date - 29, (now() at time zone 'UTC')::date, interval '1 day') as d(day)
        left join (select (a.hour at time zone 'UTC')::date as day, count(*) as n from user_activity a
                   where a.user_id = p.id and a.hour >= now() - interval '31 days' group by 1) x on x.day = d.day::date),
        '[]'::jsonb),
    'tickets', coalesce((
        select jsonb_agg(jsonb_build_object('id', t.id, 'number', t.number, 'subject', t.subject, 'status', t.status,
                                            'last_message_at', t.last_message_at) order by t.last_message_at desc)
        from (select * from support_tickets where user_id = p.id order by last_message_at desc limit 10) t), '[]'::jsonb),
    'clicks_total', (select count(*) from partner_clicks c where c.user_id = p.id),
    'clicks', coalesce((
        select jsonb_agg(jsonb_build_object('brand', b.brand, 'n', b.n, 'last_at', b.last_at) order by b.n desc, b.last_at desc)
        from (select brand, count(*) as n, max(created_at) as last_at from partner_clicks where user_id = p.id group by brand order by 2 desc limit 8) b),
        '[]'::jsonb),
    'saves', (select count(*) from hearts h where h.user_id = p.id),
    'votes_up', (select count(*) from place_reviews r where r.user_id = p.id and r.vote = 1)
              + (select count(*) from lounge_reviews r where r.user_id = p.id and r.vote = 1),
    'votes_down', (select count(*) from place_reviews r where r.user_id = p.id and r.vote = -1)
                + (select count(*) from lounge_reviews r where r.user_id = p.id and r.vote = -1),
    'lists', (select count(*) from lists l where l.owner_id = p.id),
    'friends', (select count(*) from friendships f where f.status = 'accepted' and p.id in (f.requester_id, f.addressee_id)),
    'notes', coalesce((
        select jsonb_agg(jsonb_build_object('id', n.id, 'body', n.body, 'created_at', n.created_at, 'admin_name', pa.name) order by n.created_at desc)
        from admin_notes n left join profiles pa on pa.id = n.admin_id where n.user_id = p.id), '[]'::jsonb)
  ) into result
  from profiles p where p.id = target;
  return result;
end;
$$;

create or replace function public.admin_add_note(target uuid, note text) returns void
  language plpgsql security definer set search_path to 'public'
as $$
begin
  perform require_admin();
  if char_length(trim(coalesce(note, ''))) = 0 then raise exception 'Write a note first'; end if;
  insert into admin_notes (user_id, admin_id, body) values (target, auth.uid(), left(trim(note), 1000));
end;
$$;

create or replace function public.admin_delete_note(note_id bigint) returns void
  language plpgsql security definer set search_path to 'public'
as $$
begin
  perform require_admin();
  delete from admin_notes where id = note_id;
end;
$$;

revoke all on function public.admin_user_extras(uuid) from public;
revoke all on function public.admin_add_note(uuid, text) from public;
revoke all on function public.admin_delete_note(bigint) from public;
grant execute on function public.admin_user_extras(uuid) to authenticated;
grant execute on function public.admin_add_note(uuid, text) to authenticated;
grant execute on function public.admin_delete_note(bigint) to authenticated;
