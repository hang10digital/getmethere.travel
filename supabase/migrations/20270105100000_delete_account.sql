-- Delete my account (Settings → Account). Apple requires in-app account deletion, and privacy laws expect it.
--
-- delete_my_account(confirm text): the signed-in person deletes their own account. They must pass their
-- account email as `confirm` (typed into the confirm box), so a stray call can't do it.
--
-- What happens, in one transaction:
-- 1. Trips they own that other people have joined are handed to one of those people (a planner first, then a
--    contributor, then a viewer; earliest joined wins), so a group trip doesn't vanish for everyone else.
--    The new owner is told with a 🔔 note.
-- 2. Rows in the few tables that hold a user id without a foreign key (usage_log, flight_search_hits) are deleted.
-- 3. The auth user is deleted. Every other table cascades from auth.users / profiles (ON DELETE CASCADE or
--    SET NULL), so their profile, trips they still own, saves, votes, lists, wallet, travel documents, family,
--    alerts, notifications and billing history go with it.
--
-- Uploaded photo files are removed by the app before this runs (best effort, own folder only).
-- Safe to run more than once.

begin;

create or replace function public.delete_my_account(confirm text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  me uuid := auth.uid();
  my_email text;
  t record;
  heir uuid;
begin
  if me is null then
    raise exception 'Sign in first.';
  end if;
  select email into my_email from auth.users where id = me;
  if my_email is null or lower(trim(coalesce(confirm, ''))) <> lower(my_email) then
    raise exception 'CONFIRM_MISMATCH: Type your account email to confirm.';
  end if;

  -- 1. Hand shared trips over instead of deleting them for everyone.
  for t in select id, title from public.trips where owner_id = me loop
    select m.user_id into heir
      from public.trip_members m
     where m.trip_id = t.id and m.user_id <> me and m.rsvp <> 'invited'
     order by case m.role when 'planner' then 0 when 'contributor' then 1 else 2 end, m.added_at
     limit 1;
    if heir is not null then
      update public.trips set owner_id = heir where id = t.id;
      update public.trip_members set role = 'planner' where trip_id = t.id and user_id = heir;
      if to_regclass('public.notifications') is not null then
        begin
          insert into public.notifications (user_id, kind, title, body, href, dedupe_key)
          values (heir, 'trip', 'You now own a trip', format('The person who started “%s” closed their account, so the trip is yours now.', t.title),
                  '/trips/' || t.id, 'owner-handover:' || t.id);
        exception when others then
          null; -- a note is nice to have; never block the deletion on it
        end;
      end if;
    end if;
  end loop;

  -- 2. Tables that keep a user id without a foreign key.
  if to_regclass('public.usage_log') is not null then
    delete from public.usage_log where user_id = me;
  end if;
  if to_regclass('public.flight_search_hits') is not null then
    delete from public.flight_search_hits where user_id = me;
  end if;

  -- 3. Everything else cascades from the auth user.
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;

commit;
