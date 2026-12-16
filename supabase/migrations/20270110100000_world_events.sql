-- World events (2026-12-16): the world's biggest trip-worthy annual events (Mardi Gras, Rio Carnival,
-- Lunar New Year, Holi, Oktoberfest...) on Explore → Events, country pages and Ask AI.
--
-- They are ordinary city_events rows, linked to their city like any other, with three new columns:
-- * country:   ISO 3166-1 alpha-2 code, so a country page can list its events (backfilled for the cities
--              we already have events for).
-- * city_name: the city's display name, so an event page works before the city has trips in our index.
-- * world:     true for the ones on the world list (events-world.sql). A city's own list never hides them.
-- * occasion:  the same moment in different cities, for rows like "Where to spend New Year's Eve":
--              new-year, christmas, carnival, pride, blossom, lunar-new-year, day-of-the-dead.
--
-- Dates: `runs` also takes {"m": 2, "e": -47} (days from Easter Sunday) and "next" (weekday on or after a
-- date), both worked out in the app (city-events.ts). Moon-calendar festivals carry announced `dates` only.
--
-- Needs city-events.sql first. Safe to run more than once. Run events-world.sql after it.

-- Commons file names in non-Latin scripts are long once percent-encoded (a Bengali Durga Puja photo
-- URL is 658 characters), so photo links get more room.
alter table public.city_events drop constraint if exists city_events_photo_url_check;
alter table public.city_events add constraint city_events_photo_url_check check (char_length(photo_url) <= 1200);
alter table public.city_events drop constraint if exists city_events_photo_link_check;
alter table public.city_events add constraint city_events_photo_link_check check (char_length(photo_link) <= 800);

alter table public.city_events add column if not exists country text check (country ~ '^[A-Z]{2}$');
alter table public.city_events add column if not exists city_name text check (char_length(city_name) <= 80);
alter table public.city_events add column if not exists world boolean not null default false;
alter table public.city_events add column if not exists occasion text
  check (occasion in ('new-year', 'christmas', 'carnival', 'pride', 'blossom', 'lunar-new-year', 'day-of-the-dead'));

create index if not exists city_events_world on public.city_events (world) where world and not hidden;
create index if not exists city_events_country on public.city_events (country) where not hidden;

update public.city_events set country = 'US', city_name = coalesce(city_name, 'San Diego') where city_key = 'san diego' and country is null;
update public.city_events set country = 'AU', city_name = coalesce(city_name, 'Sydney') where city_key = 'sydney' and country is null;
update public.city_events set country = 'PT', city_name = coalesce(city_name, 'Lisbon') where city_key = 'lisbon' and country is null;
update public.city_events set country = 'PT', city_name = coalesce(city_name, 'Porto') where city_key = 'porto' and country is null;

-- San Diego's own events that belong to an occasion.
update public.city_events set occasion = 'christmas' where id in ('san diego|december-nights', 'san diego|bay-parade-of-lights') and occasion is null;
update public.city_events set occasion = 'pride' where id = 'san diego|pride' and occasion is null;
update public.city_events set occasion = 'blossom' where id in ('san diego|cherry-blossom-festival', 'san diego|flower-fields') and occasion is null;
update public.city_events set occasion = 'lunar-new-year' where id = 'san diego|chinese-new-year-fair' and occasion is null;
update public.city_events set occasion = 'day-of-the-dead' where id = 'san diego|dia-de-los-muertos-old-town' and occasion is null;

notify pgrst, 'reload schema';
