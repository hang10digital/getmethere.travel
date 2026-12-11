-- Getmethere.travel: lets signed-in planners use the tickets table. Paste into Supabase SQL Editor and click Run.
-- Safe to run more than once. Needed because newer Supabase projects don't grant table access to the
-- API roles automatically, and item-attachments.sql forgot to. Row-level security still limits tickets
-- to each trip's planners.
grant select, insert, delete on public.item_attachments to authenticated;
grant execute on function public.attachment_trip_id(text) to authenticated;
