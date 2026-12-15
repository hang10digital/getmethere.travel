-- Trip assistant: guides, lists, sample days and neighbourhoods it offers to save to the trip
-- ("Saved for this trip"), kept with its answer like its plan suggestions and changes.
-- Safe to run more than once. Until it's run, answers still show them but don't keep them.
alter table public.trip_ai_messages add column if not exists resources jsonb;
