-- Getmethere.travel: trip-wide files for the trip Files tab. Paste into Supabase SQL Editor and click Run.
-- Safe to run more than once. Needs item-attachments.sql (already run).
--
-- Passports, insurance, visas: files that belong to the whole trip rather than one plan. They use the
-- same private `trip-attachments` bucket (under <trip id>/trip/<file>) and the same table, with no item.
-- Same rule as tickets: only the trip's planners can see, add or remove them, even on public trips,
-- and copies of a trip never include them. The bucket's storage policies already cover these paths.

begin;

-- A file with no item belongs to the trip itself.
alter table public.item_attachments alter column item_id drop not null;

-- Planners can add a trip-wide file, or a file on one of this trip's plans.
drop policy if exists "planners add attachments" on public.item_attachments;
create policy "planners add attachments" on public.item_attachments for insert to authenticated
  with check (
    public.can_edit_trip(trip_id)
    and public.attachment_trip_id(path) = trip_id
    and (
      item_id is null
      or exists (select 1 from public.itinerary_items i where i.id = item_id and i.trip_id = item_attachments.trip_id)
    )
  );

-- This Supabase project doesn't grant table access to the API roles automatically.
revoke all on public.item_attachments from anon;
grant select, insert, delete on public.item_attachments to authenticated;
grant execute on function public.attachment_trip_id(text) to authenticated;

commit;
