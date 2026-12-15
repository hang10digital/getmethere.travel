-- Trips made with the AI planner, and drafts that have been saved as trips.
-- - trips.made_with_ai: set when a draft is saved as a trip, so /trips/ai can list "Trips you made with AI"
--   (all of them, however many, newest first, a page at a time).
-- - ai_drafts.trip_id: the trip a draft was saved as. Saved drafts leave "Pick up where you left off",
--   which only shows drafts still in progress, and no longer count toward the 20 drafts we keep.
-- Safe to run more than once.

alter table public.trips add column if not exists made_with_ai boolean not null default false;
create index if not exists trips_made_with_ai on public.trips (owner_id, created_at desc) where made_with_ai;

alter table public.ai_drafts add column if not exists trip_id uuid references public.trips (id) on delete set null;

drop policy if exists "own drafts: link to trip" on public.ai_drafts;
create policy "own drafts: link to trip" on public.ai_drafts for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant update (trip_id) on public.ai_drafts to authenticated;

-- Keep the last 20 drafts in progress (saved ones don't count), and nothing older than 90 days.
create or replace function public.ai_drafts_trim() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from ai_drafts d
   where d.user_id = new.user_id
     and (d.created_at < now() - interval '90 days'
          or d.id in (select id from ai_drafts where user_id = new.user_id and trip_id is null order by created_at desc offset 20));
  return null;
end $$;

-- Backfill: trips saved from the planner so far (the planner gives them a ✨ cover emoji)...
update public.trips set made_with_ai = true where cover_emoji = '✨' and not made_with_ai;

-- ...and the drafts they came from (same owner and title, trip made after the draft).
update public.ai_drafts d
   set trip_id = t.id
  from public.trips t
 where d.trip_id is null
   and t.made_with_ai
   and t.owner_id = d.user_id
   and t.title = left(d.draft->>'title', char_length(t.title))
   and t.created_at >= d.created_at;
