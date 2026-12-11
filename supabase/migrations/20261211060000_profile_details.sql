-- Richer traveller profiles: bio, home airport, travel style, dream destinations, countries visited.
-- Profile photos reuse profiles.avatar_url and the trip-photos bucket (<user id>/avatars/...), so storage needs no change.
-- Profiles are already readable by everyone and editable only by their owner (see the initial schema).

alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists home_airport text;
alter table public.profiles add column if not exists travel_styles text[] not null default '{}';
alter table public.profiles add column if not exists dream_destinations text[] not null default '{}';
alter table public.profiles add column if not exists countries_visited text[] not null default '{}';

alter table public.profiles drop constraint if exists profiles_bio_length;
alter table public.profiles add constraint profiles_bio_length check (char_length(bio) <= 200);
alter table public.profiles drop constraint if exists profiles_home_airport_format;
alter table public.profiles add constraint profiles_home_airport_format check (home_airport ~ '^[A-Z]{3}$');
alter table public.profiles drop constraint if exists profiles_list_sizes;
alter table public.profiles add constraint profiles_list_sizes check (
  cardinality(travel_styles) <= 6 and cardinality(dream_destinations) <= 20 and cardinality(countries_visited) <= 260
);
