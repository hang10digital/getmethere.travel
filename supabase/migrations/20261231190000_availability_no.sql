-- "When can everyone go?" gets a No answer (red) next to Yes (green) and Maybe (yellow).
-- Safe to run more than once.
alter table public.trip_availability drop constraint if exists trip_availability_status_check;
alter table public.trip_availability add constraint trip_availability_status_check check (status in ('yes', 'maybe', 'no'));
