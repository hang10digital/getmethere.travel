-- Trip stages and dates picked on the trip (My travel, trip cards, New trip, Trip settings).
--
-- Stage: Dreaming / Planning / Booked / Past sets itself in the app from the trip's dates and its
-- ✓ Booked flights and stays. trips.stage only holds the owner's pick; null means automatic.
-- Past always wins once the dates are over.
--
-- Dates: a trip can now have dates before it has any plans (planned_start / planned_end), or just a
-- rough month (rough_month, 'YYYY-MM', which leaves it without dates). start_date / end_date still
-- cover every plan's days and now also the picked dates, so everything that reads them keeps working.
-- Owner only, because only the owner can update the trip. Safe to run twice.

alter table public.trips add column if not exists stage text;
alter table public.trips add column if not exists planned_start date;
alter table public.trips add column if not exists planned_end date;
alter table public.trips add column if not exists rough_month text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'trips_stage_check') then
    alter table public.trips add constraint trips_stage_check check (stage is null or stage in ('dreaming', 'planning', 'booked'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'trips_planned_check') then
    alter table public.trips add constraint trips_planned_check check (planned_end is null or planned_start is null or planned_end >= planned_start);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'trips_rough_month_check') then
    alter table public.trips add constraint trips_rough_month_check check (rough_month is null or rough_month ~ '^\d{4}-(0[1-9]|1[0-2])$');
  end if;
end $$;

-- The first and last day of a trip: every plan's day and end day, plus the dates picked on the trip.
create or replace function public.trip_date_range(t uuid, p_start date, p_end date, out first_day date, out last_day date)
  language sql stable security definer
  set search_path to 'public'
as $$
  select min(d), max(d) from (
    select day as d from itinerary_items where trip_id = t
    union all
    select (details ->> 'endDay')::date from itinerary_items where trip_id = t and details ->> 'endDay' ~ '^\d{4}-\d{2}-\d{2}$'
    union all select p_start
    union all select p_end
  ) days;
$$;

-- Plans changed: same as before, now keeping the picked dates in.
create or replace function public.sync_trip_dates() returns trigger
  language plpgsql security definer
  set search_path to 'public'
as $$
declare
  t uuid := coalesce(new.trip_id, old.trip_id);
begin
  update trips tr set (start_date, end_date) = (select r.first_day, r.last_day from trip_date_range(t, tr.planned_start, tr.planned_end) r)
  where tr.id = t;
  return null;
end;
$$;

-- Picked dates changed (or a new trip arrives with them): work start/end out again.
create or replace function public.trip_planned_dates() returns trigger
  language plpgsql security definer
  set search_path to 'public'
as $$
declare
  r record;
begin
  -- New trips without picked dates (copies, templates) keep whatever dates they came with.
  if tg_op = 'INSERT' and new.planned_start is null and new.planned_end is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.planned_start is not distinct from old.planned_start and new.planned_end is not distinct from old.planned_end then
    return new;
  end if;
  if new.planned_start is not null and new.planned_end is null then new.planned_end := new.planned_start; end if;
  if new.planned_start is not null then new.rough_month := null; end if;
  select * into r from trip_date_range(new.id, new.planned_start, new.planned_end);
  new.start_date := r.first_day;
  new.end_date := r.last_day;
  return new;
end;
$$;

drop trigger if exists trips_planned_dates on public.trips;
create trigger trips_planned_dates before insert or update of planned_start, planned_end on public.trips
  for each row execute function public.trip_planned_dates();

notify pgrst, 'reload schema';
