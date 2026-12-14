-- Catalog rows named like a plan fold into the real place (2026-12-14).
--
-- Mark found "Lunch at Liberty Public Market" next to "Liberty Public Market" in the Add to trip search.
-- The app already reads "Lunch at X" as a visit to X (src/lib/plan-kind.ts), but older SQL backfills made a
-- catalog row from the plan's whole title. This file:
--   1. place_title_result(): folds one such row into the real place. Saves (hearts), list items, votes,
--      admin settings, photo submissions, page stats and AI candidates move across; the trips that have the
--      plan get details.placeName = the real place, so trip counts land there too (the old page link already
--      redirects through movedPlaceKey). Blank fields on the real place (Google id, photo, coordinates,
--      description) are filled from the old row. Then the old row is deleted.
--      If the real place isn't in the catalog yet, the row is renamed to it when p_create (a plain
--      "<plan> at <Place>"), otherwise left as is. Either way it's marked checks.title so it's read only once.
--   2. place_title_due(): the rows the nightly job (api/promote-places.ts) should read, cheaply (partial index).
--   3. search_places() leaves out "Lunch at …"-style rows until they're folded in.
--   4. A one-off pass over the rows that were in the catalog on 2026-12-14 (the app's own title rules,
--      worked out ahead of time). New ones are handled every night, no queue.
-- Needs place-search.sql, catalog-import.sql and place-candidate-add-dedupe.sql (places.checks). Safe to run
-- more than once.

-- 1. Fold one row into the real place ---------------------------------------------------------------------
create or replace function public.place_title_result(p_city_key text, p_slug text, p_to_name text, p_create boolean default false)
  returns text
  language plpgsql security definer set search_path to 'public'
  as $$
declare
  src places%rowtype;
  v_name text := nullif(trim(coalesce(p_to_name, '')), '');
  v_to text;
  v_from_key text := p_city_key || '/' || p_slug;
  v_to_key text;
  v_had boolean;
  v_mark jsonb;
begin
  select * into src from places where city_key = p_city_key and slug = p_slug for update;
  if not found then return 'gone'; end if;
  v_to := case when v_name is null then null else place_slug(v_name) end;

  -- Not a plan, or a name we won't touch: a Wikidata place, or a place a business has claimed.
  if v_to is null or v_to = p_slug or v_to !~ '^[a-z0-9-]{1,120}$' or char_length(v_name) > 160
     or src.wikidata_id is not null
     or exists (select 1 from businesses b where b.city_key = p_city_key and b.slug = p_slug) then
    update places set checks = checks || jsonb_build_object('title', jsonb_build_object('at', now(), 'result', 'ok'))
      where city_key = p_city_key and slug = p_slug;
    return 'ok';
  end if;

  v_to_key := p_city_key || '/' || v_to;
  v_had := exists (select 1 from places where city_key = p_city_key and slug = v_to);
  if not v_had and not coalesce(p_create, false) then
    update places set checks = checks || jsonb_build_object('title', jsonb_build_object('at', now(), 'result', 'kept', 'place', v_name))
      where city_key = p_city_key and slug = p_slug;
    return 'kept';
  end if;

  v_mark := jsonb_build_object('title', jsonb_build_object('at', now(), 'result', 'ok'));
  if not v_had then
    insert into places (city_key, slug, name, category, subtype, location, source, created_at, checks)
    values (p_city_key, v_to, v_name, src.category, src.subtype, src.location, src.source, src.created_at, v_mark);
  end if;

  -- Fill blanks on the real place from the old row (never overwrite what it has).
  update places t set
    google_place_id = coalesce(t.google_place_id, src.google_place_id),
    photo_url = case when t.photo_url is null then src.photo_url else t.photo_url end,
    photo_credit = case when t.photo_url is null then src.photo_credit else t.photo_credit end,
    photo_link = case when t.photo_url is null then src.photo_link else t.photo_link end,
    lat = case when t.lat is null then src.lat else t.lat end,
    lng = case when t.lat is null then src.lng else t.lng end,
    description = coalesce(t.description, src.description),
    info = coalesce(t.info, src.info),
    info_at = case when t.info is null then src.info_at else t.info_at end,
    subtype = coalesce(t.subtype, src.subtype),
    location = coalesce(t.location, src.location),
    checks = t.checks || v_mark,
    updated_at = now()
  where t.city_key = p_city_key and t.slug = v_to;

  -- Saves.
  update hearts h set key = v_to_key, name = v_name
    where h.kind = 'place' and h.key = v_from_key
      and not exists (select 1 from hearts x where x.user_id = h.user_id and x.kind = 'place' and x.key = v_to_key);
  delete from hearts where kind = 'place' and key = v_from_key;

  -- Lists (guides).
  update list_items i set place_key = v_to_key, name = v_name
    where i.place_key = v_from_key
      and not exists (select 1 from list_items x where x.list_id = i.list_id and x.place_key = v_to_key);
  delete from list_items where place_key = v_from_key;

  -- Votes and their comments (one per person: theirs on the real place wins).
  update place_reviews r set slug = v_to
    where r.city_key = p_city_key and r.slug = p_slug
      and not exists (select 1 from place_reviews x where x.city_key = p_city_key and x.slug = v_to and x.user_id = r.user_id);
  delete from place_reviews where city_key = p_city_key and slug = p_slug;

  -- Admin settings (hidden, photo picks): the real place's own win.
  update site_content c set key = v_to_key
    where c.kind = 'place' and c.key = v_from_key
      and not exists (select 1 from site_content x where x.kind = 'place' and x.key = v_to_key);
  delete from site_content where kind = 'place' and key = v_from_key;

  -- Photos travellers sent in, pending business claims, page stats.
  update place_photo_submissions set slug = v_to where city_key = p_city_key and slug = p_slug;
  update business_claims set slug = v_to where city_key = p_city_key and slug = p_slug;
  insert into place_events as e (city_key, slug, day, kind, n)
    select city_key, v_to, day, kind, n from place_events where city_key = p_city_key and slug = p_slug
    on conflict (city_key, slug, day, kind) do update set n = e.n + excluded.n;
  delete from place_events where city_key = p_city_key and slug = p_slug;

  -- An AI candidate under the old name: now the real place's, or retired if that has its own.
  update place_candidates c set slug = v_to, name = left(v_name, 120)
    where c.city_key = p_city_key and c.slug = p_slug
      and not exists (select 1 from place_candidates x where x.city_key = p_city_key and x.slug = v_to);
  update place_candidates set status = 'retired', note = left('Folded into ' || v_name || '.', 300), decided_at = now()
    where city_key = p_city_key and slug = p_slug;

  -- Trips: the plan keeps its title ("Lunch at Liberty Public Market") and gets the venue, as if picked.
  update itinerary_items i set details = i.details || jsonb_build_object('placeName', v_name)
    where i.category = 'activity'
      and (coalesce(place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
           place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title))) = v_from_key
      and coalesce(i.details ->> 'idea', 'false') <> 'true';

  delete from places where city_key = p_city_key and slug = p_slug;
  return case when v_had then 'merged' else 'renamed' end;
end;
$$;

revoke all on function public.place_title_result(text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.place_title_result(text, text, text, boolean) to service_role;

-- 2. Rows still to read --------------------------------------------------------------------------------------
-- Only names with a word that can join a plan to a place ("at", "on", "to", "up", "along") or "<verb> the …"
-- ("Climb the Belfry"). The partial index keeps this to the handful not read yet, even with millions of places.
create index if not exists places_title_due on public.places (city_key, slug)
  where category = 'activity' and not (checks ? 'title')
    and (name ~* '\s(at|on|to|up|along)\s' or name ~* '^\S+\s+the\s');

create or replace function public.place_title_due(p_limit integer default 200)
  returns table(city_key text, slug text, name text, location text)
  language sql stable security definer set search_path to 'public'
  as $$
  select p.city_key, p.slug, p.name, coalesce(p.location, p.city_key)
  from places p
  where p.category = 'activity' and not (p.checks ? 'title')
    and (p.name ~* '\s(at|on|to|up|along)\s' or p.name ~* '^\S+\s+the\s')
  limit least(greatest(coalesce(p_limit, 200), 1), 1000)
$$;

revoke all on function public.place_title_due(integer) from public, anon, authenticated;
grant execute on function public.place_title_due(integer) to service_role;

-- 3. Search leaves them out ----------------------------------------------------------------------------------
-- A cheap version of the app's rule: "<meal or plan word> … at/on <Name>". The app filters with the full
-- rule too (catalogPlaceOf in plan-kind.ts).
create or replace function public.place_plan_title(p_name text) returns boolean
  language sql immutable set search_path to ''
  as $$
  select coalesce(p_name, '') ~ '^[[:alpha:]]+( [[:lower:]][^ ]*)* (at|on) ([Tt]he )?[[:upper:][:digit:]]'
     and lower(split_part(p_name, ' ', 1)) = any (array[
       'breakfast', 'brunch', 'lunch', 'dinner', 'supper', 'drinks', 'drink', 'cocktails', 'coffee', 'tea', 'tapas',
       'tacos', 'pizza', 'seafood', 'oysters', 'fish', 'gelato', 'dessert', 'food', 'street', 'wine', 'beer', 'sunset',
       'sunrise', 'surf', 'surfing', 'snorkel', 'swim', 'hike', 'walk', 'picnic', 'jazz', 'live', 'salsa', 'trad',
       'shopping', 'yoga', 'spa', 'massage', 'kayak', 'paddle', 'ski', 'skiing', 'apres', 'après', 'afternoon',
       'evening', 'night', 'morning', 'day'])
$$;

drop function if exists public.search_places(text, text, text, int);

create function public.search_places(
  p_q text,
  p_category text default null,
  p_city text default null,
  p_limit int default 6
)
returns table(
  city_key text, slug text, name text, category text, subtype text, location text, google_place_id text,
  saves integer, ups integer, downs integer, trips integer
)
language plpgsql stable security definer
set search_path to ''
as $fn$
declare
  typed text := left(trim(coalesce(p_q, '')), 80);
  s text := public.place_slug(left(trim(coalesce(p_q, '')), 80));
  city text := nullif(lower(trim(split_part(coalesce(p_city, ''), ',', 1))), '');
  n int := least(greatest(coalesce(p_limit, 6), 1), 10);
begin
  if length(s) < 2 or (city is null and length(s) < 3) then
    return;
  end if;
  -- Run as dynamic SQL so each search gets a plan for its own letters (the trigram indexes need that).
  return query execute $q$
    with hit as (
      -- Matches in the town the plan is in (Where), then anywhere.
      (select p.city_key, p.slug, p.name, p.category, p.subtype, p.location, p.google_place_id
        from public.places p
        where $3 is not null and p.city_key = $3
          and (p.slug like '%' || $2 || '%' or $1 operator(extensions.<%) p.name)
          and ($4 is null or p.category = $4)
        limit 60)
      union
      (select p.city_key, p.slug, p.name, p.category, p.subtype, p.location, p.google_place_id
        from public.places p
        where length($2) >= 3
          and (p.slug like '%' || $2 || '%' or $1 operator(extensions.<%) p.name)
          and ($4 is null or p.category = $4)
        limit 200)
    ),
    shown as (
      select h.*
      from hit h
      where not exists (
        -- Kept out of Explore by an admin (everyday stops).
        select 1 from public.site_content c
        where c.kind = 'place' and c.key = h.city_key || '/' || h.slug and (c.data ->> 'hidden') = 'true'
      )
        -- "Lunch at Liberty Public Market": the real place is its own row.
        and not (h.category = 'activity' and public.place_plan_title(h.name))
      order by
        (h.city_key = $3) desc nulls last,
        (h.slug like $2 || '%') desc,
        extensions.word_similarity($1, h.name) desc,
        h.google_place_id is null,
        h.name
      limit $5
    )
    select s.city_key, s.slug, s.name, s.category, s.subtype, s.location, s.google_place_id,
      (select count(distinct u.user_id)::integer from (
         select hh.user_id from public.hearts hh where hh.kind = 'place' and hh.key = s.city_key || '/' || s.slug
         union
         select l.owner_id from public.list_items i join public.lists l on l.id = i.list_id
         where i.place_key = s.city_key || '/' || s.slug
       ) u),
      (select count(*)::integer from public.place_reviews r
        where r.city_key = s.city_key and r.slug = s.slug and r.vote = 1),
      (select count(*)::integer from public.place_reviews r
        where r.city_key = s.city_key and r.slug = s.slug and r.vote = -1),
      (select count(distinct it.trip_id)::integer from public.itinerary_items it
        where it.category in ('stay', 'activity')
          and coalesce(public.place_city_key(it.details ->> 'location'), 'anywhere') || '/' ||
              public.place_slug(coalesce(nullif(trim(it.details ->> 'placeName'), ''), it.title)) = s.city_key || '/' || s.slug
          and coalesce(it.details ->> 'idea', 'false') <> 'true')
    from shown s
    order by (s.city_key = $3) desc nulls last, (s.slug like $2 || '%') desc,
      extensions.word_similarity($1, s.name) desc, s.google_place_id is null, s.name
  $q$ using typed, s, city, p_category, n;
end;
$fn$;

revoke all on function public.search_places(text, text, text, int) from public;
grant execute on function public.search_places(text, text, text, int) to anon, authenticated;

-- 4. One-off pass over today's rows ------------------------------------------------------------------------
-- 248 rows read like a plan on 2026-12-14 (dry run against the live catalog): 32 fold into a place that's
-- already there (e.g. Lunch at Liberty Public Market -> Liberty Public Market), 177 are renamed to the place
-- they're at (Dinner at Point Loma Seafoods -> Point Loma Seafoods), 39 are kept until their place exists
-- ("Boat to Delos"). Rows that changed since are handled by the function's own guards, and anything left
-- by the nightly job. The last statement shows what happened.
with todo(city_key, slug, to_name, sure) as (values
    ('porto', 'port-tasting-at-graham-s-lodge', 'Graham’s Lodge', true),
    ('positano', 'boat-day-to-capri', 'Capri', false),
    ('puerto vallarta', 'boat-to-los-arcos-and-las-caletas', 'Los Arcos and Las Caletas', false),
    ('puerto vallarta', 'walk-the-malecon', 'Malecón', false),
    ('queenstown', 'jet-boat-on-the-shotover', 'The Shotover', true),
    ('rio de janeiro', 'ipanema-at-sunset', 'Ipanema', true),
    ('rome', 'gelato-at-giolitti', 'Giolitti', true),
    ('san diego', 'breakfast-at-the-cottage-la-jolla', 'The Cottage La Jolla', true),
    ('san diego', 'dinner-at-point-loma-seafoods', 'Point Loma Seafoods', true),
    ('san diego', 'fish-tacos-at-oscar-s-mexican-seafood', 'Oscar''s Mexican Seafood', true),
    ('san diego', 'lunch-at-liberty-public-market', 'Liberty Public Market', true),
    ('san diego', 'sea-lions-at-la-jolla-cove', 'La Jolla Cove', true),
    ('san diego', 'sunrise-hike-up-cowles-mountain', 'Cowles Mountain', false),
    ('san diego', 'sunset-at-ocean-beach', 'Ocean Beach', true),
    ('san diego', 'sunset-at-sunset-cliffs', 'Sunset Cliffs', true),
    ('san diego', 'sunset-dinner-at-george-s-at-the-cove', 'George''s at the Cove', true),
    ('san diego', 'sunset-on-coronado-beach', 'Coronado Beach', true),
    ('san diego', 'surf-lesson-at-la-jolla-shores', 'La Jolla Shores', true),
    ('san juan', 'lunch-at-the-pinones-kiosks', 'The Piñones kiosks', true),
    ('san pedro de atacama', 'el-tatio-geysers-at-dawn', 'El Tatio geysers', true),
    ('santa barbara', 'surf-at-rincon', 'Rincon', true),
    ('santa cruz island', 'giant-tortoises-at-el-chato', 'El Chato', true),
    ('santa fe', 'red-or-green-dinner-at-the-shed', 'The Shed', true),
    ('sapa', 'trek-to-lao-chai-and-ta-van-villages', 'Lao Chai and Ta Van villages', false),
    ('savannah', 'dinner-at-the-grey', 'The Grey', true),
    ('seattle', 'oysters-at-the-walrus-and-the-carpenter', 'The Walrus and the Carpenter', true),
    ('sedona', 'sunset-at-airport-mesa', 'Airport Mesa', true),
    ('seville', 'flamenco-at-casa-de-la-memoria', 'Casa de la Memoria', true),
    ('siem reap', 'floating-village-at-kompong-phluk', 'Kompong Phluk', true),
    ('singapore', 'drinks-at-atlas', 'Atlas', true),
    ('skaftafell', 'glacier-walk-on-falljokull', 'Falljökull', true),
    ('split', 'walk-the-riva-and-diocletian-s-palace', 'Riva and Diocletian’s Palace', false),
    ('st. anton', 'apres-at-the-mooserwirt', 'The MooserWirt', true),
    ('st. anton', 'ski-over-to-lech-and-zurs', 'Lech and Zürs', false),
    ('stockholm', 'archipelago-boat-to-vaxholm', 'Vaxholm', false),
    ('sydney', 'drinks-at-opera-bar', 'Opera Bar', true),
    ('sydney', 'fish-and-chips-at-coogee', 'Coogee', true),
    ('sydney', 'swim-at-bondi-icebergs', 'Bondi Icebergs', true),
    ('tamarindo', 'sunset-at-playa-conchal', 'Playa Conchal', true),
    ('temecula', 'lunch-at-south-coast-winery', 'South Coast Winery', true),
    ('todos santos', 'dawn-patrol-at-san-pedrito', 'San Pedrito', true),
    ('todos santos', 'dinner-at-jazamango', 'Jazamango', true),
    ('todos santos', 'surf-at-playa-cerritos', 'Playa Cerritos', true),
    ('tofino', 'dinner-at-the-pointe', 'The Pointe', true),
    ('tofino', 'surf-lesson-at-cox-bay', 'Cox Bay', true),
    ('tokyo', 'depachika-tour-at-isetan', 'Isetan', true),
    ('tokyo', 'lunch-at-tsukiji-outer-market', 'Tsukiji Outer Market', true),
    ('tokyo', 'shibuya-sky-at-sunset', 'Shibuya Sky', true),
    ('tórshavn', 'boat-to-mykines-and-the-puffins', 'Mykines and the puffins', false),
    ('trinidad', 'salsa-at-casa-de-la-musica', 'Casa de la Música', true),
    ('udaipur', 'boat-on-lake-pichola-at-sunset', 'Lake Pichola', true),
    ('uluwatu', 'seafood-at-jimbaran-beach', 'Jimbaran beach', true),
    ('uluwatu', 'surf-at-uluwatu', 'Uluwatu', true),
    ('uluwatu', 'surf-lesson-at-padang-padang', 'Padang Padang', true),
    ('uyuni', 'sunrise-on-the-salar-de-uyuni', 'The Salar de Uyuni', true),
    ('val d’orcia', 'sunrise-at-the-gladiator-cypresses', 'The Gladiator cypresses', true),
    ('valensole', 'lavender-fields-at-valensole', 'Valensole', true),
    ('valle de guadalupe', 'dinner-at-fauna', 'Fauna', true),
    ('valle de guadalupe', 'lunch-at-deckman-s-en-el-mogor', 'Deckman''s en el Mogor', true),
    ('valle de guadalupe', 'wine-tasting-at-monte-xanic', 'Monte Xanic', true),
    ('valle de guadalupe', 'wine-tasting-at-vena-cava', 'Vena Cava', true),
    ('valparaíso', 'street-art-on-cerro-alegre', 'Cerro Alegre', true),
    ('vancouver', 'bike-the-stanley-park-seawall', 'Stanley Park seawall', false),
    ('varanasi', 'ganga-aarti-at-dashashwamedh-ghat', 'Dashashwamedh Ghat', true),
    ('varanasi', 'sunrise-boat-ride-on-the-ganges', 'The Ganges', true),
    ('victoria', 'afternoon-tea-at-the-empress', 'The Empress', true),
    ('victoria falls', 'sundowner-cruise-on-the-zambezi', 'The Zambezi', true),
    ('abu dhabi', 'sheikh-zayed-grand-mosque-at-sunset', 'Sheikh Zayed Grand Mosque', true),
    ('agra', 'taj-mahal-at-sunrise', 'Taj Mahal', true),
    ('amsterdam', 'ferry-to-amsterdam-noord-and-the-a-dam-lookout', 'Amsterdam Noord and the A’DAM Lookout', false),
    ('annapurna base camp', 'sunrise-at-annapurna-base-camp', 'Annapurna Base Camp', true),
    ('antarctic peninsula', 'gentoo-penguins-at-port-lockroy', 'Port Lockroy', true),
    ('antarctic peninsula', 'zodiac-landing-at-neko-harbour', 'Neko Harbour', true),
    ('apollo bay', 'twelve-apostles-at-sunset', 'Twelve Apostles', true),
    ('arches', 'delicate-arch-at-sunrise', 'Delicate Arch', true),
    ('austin', 'live-music-on-sixth-street', 'Sixth Street', true),
    ('baa atoll', 'manta-ray-snorkel-at-hanifaru-bay', 'Hanifaru Bay', true),
    ('bangkok', 'boat-noodles-at-victory-monument', 'Victory Monument', true),
    ('bangkok', 'chinatown-street-food-on-yaowarat', 'Yaowarat', true),
    ('bangkok', 'rooftop-bar-at-sky-bar', 'Sky Bar', true),
    ('bangkok', 'thai-massage-at-wat-pho-school', 'Wat Pho school', true),
    ('bar harbor', 'sunrise-on-cadillac-mountain', 'Cadillac Mountain', true),
    ('barcelona', 'beach-clubs-at-port-olimpic', 'Port Olímpic', true),
    ('barcelona', 'bunkers-del-carmel-at-sunset', 'Bunkers del Carmel', true),
    ('barcelona', 'tapas-at-el-xampanyet', 'El Xampanyet', true),
    ('bariloche', 'chocolate-shops-on-calle-mitre', 'Calle Mitre', true),
    ('bath', 'rooftop-pool-at-thermae-bath-spa', 'Thermae Bath Spa', true),
    ('beijing', 'peking-duck-at-siji-minfu', 'Siji Minfu', true),
    ('big bear lake', 'ski-lessons-at-snow-summit', 'Snow Summit', true),
    ('big bear lake', 'sledding-at-big-bear-snow-play', 'Big Bear Snow Play', true),
    ('big island', 'snorkel-at-kahaluu-beach-park', 'Kahaluu Beach Park', true),
    ('bled', 'pletna-boat-to-bled-island', 'Bled Island', false),
    ('bologna', 'tagliatelle-al-ragu-at-trattoria-anna-maria', 'Trattoria Anna Maria', true),
    ('bruges', 'climb-the-belfry', 'Belfry', false),
    ('byron bay', 'dinner-at-bang-bang', 'Bang Bang', true),
    ('byron bay', 'surf-lesson-at-the-pass', 'The Pass', true),
    ('canggu', 'dawn-surf-at-batu-bolong', 'Batu Bolong', true),
    ('capri', 'boat-day-to-capri', 'Capri', false),
    ('cartagena', 'boat-to-the-rosario-islands', 'The Rosario Islands', false),
    ('cartagena', 'salsa-at-cafe-havana', 'Café Havana', true),
    ('cascais', 'day-at-cascais', 'Cascais', true),
    ('catalina island', 'snorkel-at-lover-s-cove', 'Lover''s Cove', true),
    ('charleston', 'dinner-at-husk', 'Husk', true),
    ('chiang mai', 'wat-phra-that-doi-suthep-at-sunset', 'Wat Phra That Doi Suthep', true),
    ('chicago', 'cubs-game-at-wrigley-field', 'Wrigley Field', true),
    ('chicago', 'deep-dish-at-lou-malnati-s', 'Lou Malnati''s', true),
    ('chicago', 'dinner-at-girl-the-goat', 'Girl & the Goat', true),
    ('chicago', 'dinner-on-randolph-street', 'Randolph Street', true),
    ('chicago', 'italian-beef-at-al-s-1', 'Al''s #1', true),
    ('chicago', 'jazz-at-the-green-mill', 'The Green Mill', true),
    ('cinque terre', 'swim-at-monterosso', 'Monterosso', true),
    ('colombo', 'galle-face-green-at-sunset', 'Galle Face Green', true),
    ('copenhagen', 'bike-to-christiania-and-refshaleoen', 'Christiania and Refshaleøen', false),
    ('copenhagen', 'cardamom-buns-at-hart-bageri', 'Hart Bageri', true),
    ('coral coast', 'river-safari-on-the-sigatoka', 'The Sigatoka', true),
    ('cork', 'trad-music-at-sin-e', 'Sin É', true),
    ('death valley', 'sunrise-at-mesquite-flat-sand-dunes', 'Mesquite Flat Sand Dunes', true),
    ('death valley', 'zabriskie-point-at-sunset', 'Zabriskie Point', true),
    ('detroit', 'coney-dogs-at-lafayette-coney-island', 'Lafayette Coney Island', true),
    ('doha', 'desert-safari-to-khor-al-adaid', 'Khor Al Adaid', false),
    ('dubai', 'burj-khalifa-at-sunset', 'Burj Khalifa', true),
    ('dublin', 'trad-music-at-the-cobblestone', 'The Cobblestone', true),
    ('dublin', 'trad-session-at-the-brazen-head', 'The Brazen Head', true),
    ('dublin', 'trad-session-at-the-cobblestone', 'The Cobblestone', true),
    ('dubrovnik', 'cable-car-up-mount-srd-for-sunset', 'Mount Srđ for sunset', false),
    ('dubrovnik', 'sea-kayak-to-lokrum', 'Lokrum', false),
    ('edinburgh', 'day-tour-to-loch-ness-and-glencoe', 'Loch Ness and Glencoe', false),
    ('edinburgh', 'dinner-at-the-witchery-by-the-castle', 'The Witchery by the Castle', true),
    ('edinburgh', 'late-shows-at-underbelly', 'Underbelly', true),
    ('edinburgh', 'street-party-on-princes-street', 'Princes Street', true),
    ('edinburgh', 'street-performers-on-the-royal-mile', 'The Royal Mile', true),
    ('el chaltén', 'laguna-de-los-tres-at-sunrise', 'Laguna de los Tres', true),
    ('ensenada', 'fish-tacos-at-la-guerrerense', 'La Guerrerense', true),
    ('ericeira', 'seafood-at-mar-das-latas', 'Mar das Latas', true),
    ('ericeira', 'surf-at-coxos', 'Coxos', true),
    ('ericeira', 'surf-at-ribeira-d-ilhas', 'Ribeira d''Ilhas', true),
    ('florence', 'climb-the-duomo', 'Duomo', false),
    ('florianópolis', 'surf-at-joaquina', 'Joaquina', true),
    ('fukuoka', 'tonkotsu-ramen-at-ichiran-s-first-shop', 'Ichiran''s first shop', true),
    ('ghent', 'graslei-at-night', 'Graslei', true),
    ('gili trawangan', 'sunset-drinks-on-gili-t', 'Gili T', true),
    ('granada', 'free-tapas-crawl-on-calle-navas', 'Calle Navas', true),
    ('granada', 'sunset-at-mirador-de-san-nicolas', 'Mirador de San Nicolás', true),
    ('grand canyon', 'sunset-at-hopi-point', 'Hopi Point', true),
    ('grand teton', 'canoe-on-jenny-lake', 'Jenny Lake', true),
    ('hampi', 'coracle-ride-on-the-tungabhadra', 'The Tungabhadra', true),
    ('hampi', 'sunrise-on-matanga-hill', 'Matanga Hill', true),
    ('hanoi', 'bun-cha-at-huong-lien', 'Hương Liên', true),
    ('hanoi', 'egg-coffee-at-giang', 'Giang', true),
    ('havana', 'classic-car-ride-along-the-malecon', 'The Malecón', false),
    ('hoi an', 'banh-mi-at-phuong', 'Phuong', true),
    ('hoi an', 'lantern-boat-on-the-thu-bon-river', 'The Thu Bon river', true),
    ('hong kong', 'dim-sum-at-tim-ho-wan', 'Tim Ho Wan', true),
    ('hong kong', 'victoria-peak-at-dusk', 'Victoria Peak', true),
    ('hong kong', 'victoria-peak-at-sunset', 'Victoria Peak', true),
    ('hvar', 'water-taxi-to-the-pakleni-islands', 'The Pakleni Islands', false),
    ('isla mujeres', 'snorkel-at-musa-underwater-museum', 'MUSA underwater museum', true),
    ('istanbul', 'bosphorus-ferry-to-kadikoy', 'Kadiköy', false),
    ('joshua tree', 'sunrise-at-the-cholla-cactus-garden', 'The Cholla Cactus Garden', true),
    ('julian', 'apple-picking-at-calico-ranch', 'Calico Ranch', true),
    ('julian', 'apple-pie-at-mom-s-pie-house', 'Mom''s Pie House', true),
    ('key largo', 'snorkel-at-john-pennekamp-coral-reef-state-park', 'John Pennekamp Coral Reef State Park', true),
    ('key west', 'sunset-celebration-at-mallory-square', 'Mallory Square', true),
    ('kintamani', 'sunrise-hike-up-mount-batur', 'Mount Batur', false),
    ('koh lanta', 'snorkel-trip-to-koh-rok', 'Koh Rok', false),
    ('kotor', 'boat-to-our-lady-of-the-rocks-perast', 'Our Lady of the Rocks, Perast', false),
    ('kruger', 'game-drive-on-the-h4-2', 'The H4-2', true),
    ('kyoto', 'fushimi-inari-at-sunrise', 'Fushimi Inari', true),
    ('labuan bajo', 'boat-to-padar-komodo-and-pink-beach', 'Padar, Komodo and Pink Beach', false),
    ('lake atitlán', 'boat-to-san-juan-and-san-pedro-la-laguna', 'San Juan and San Pedro La Laguna', false),
    ('lake garda', 'ferry-to-malcesine-and-the-monte-baldo-cable-car', 'Malcesine and the Monte Baldo cable car', false),
    ('lake louise', 'canoe-on-moraine-lake', 'Moraine Lake', true),
    ('las vegas', 'dinner-at-lotus-of-siam', 'Lotus of Siam', true),
    ('lisbon', 'lunch-at-time-out-market', 'Time Out Market', true),
    ('lisbon', 'seafood-at-cervejaria-ramiro', 'Cervejaria Ramiro', true),
    ('lisbon', 'sunset-at-miradouro-da-graca', 'Miradouro da Graça', true),
    ('lofoten', 'midnight-sun-at-uttakleiv', 'Uttakleiv', true),
    ('lombok', 'surf-lesson-at-selong-belanak', 'Selong Belanak', true),
    ('london', 'dinner-at-dishoom-covent-garden', 'Dishoom Covent Garden', true),
    ('london', 'lunch-at-borough-market', 'Borough Market', true),
    ('london', 'thames-walk-to-tower-bridge', 'Tower Bridge', false),
    ('london', 'walk-the-south-bank-to-tower-bridge', 'Tower Bridge', false),
    ('los angeles', 'al-pastor-at-leo-s-tacos-truck', 'Leo''s Tacos Truck', true),
    ('los cabos', 'boat-to-el-arco-and-lover-s-beach', 'El Arco and Lover''s Beach', false),
    ('los cabos', 'snorkel-at-chileno-bay', 'Chileno Bay', true),
    ('luang prabang', 'mount-phousi-at-sunset', 'Mount Phousi', true),
    ('lyon', 'dinner-at-daniel-et-denise', 'Daniel et Denise', true),
    ('lyon', 'lunch-at-les-halles-de-lyon-paul-bocuse', 'Les Halles de Lyon Paul Bocuse', true),
    ('madrid', 'tapas-crawl-on-cava-baja', 'Cava Baja', true),
    ('marrakech', 'dinner-at-jemaa-el-fnaa', 'Jemaa el-Fnaa', true),
    ('maui', 'dinner-at-mama-s-fish-house', 'Mama''s Fish House', true),
    ('maui', 'sunrise-at-haleakala', 'Haleakalā', true),
    ('mauritius', 'swim-with-dolphins-at-tamarin', 'Tamarin', true),
    ('mendoza', 'andes-day-trip-to-aconcagua', 'Aconcagua', false),
    ('mexico city', 'dinner-at-contramar', 'Contramar', true),
    ('mexico city', 'lucha-libre-at-arena-mexico', 'Arena México', true),
    ('mexico city', 'mezcal-at-la-clandestina', 'La Clandestina', true),
    ('mexico city', 'tacos-al-pastor-at-el-vilsito', 'El Vilsito', true),
    ('mexico city', 'tasting-menu-at-pujol', 'Pujol', true),
    ('miami', 'cuban-dinner-at-versailles', 'Versailles', true),
    ('miami', 'salsa-at-ball-chain', 'Ball & Chain', true),
    ('moab', 'canyonlands-mesa-arch-at-sunrise', 'Canyonlands: Mesa Arch', true),
    ('moab', 'delicate-arch-at-sunset', 'Delicate Arch', true),
    ('montreal', 'free-outdoor-shows-at-the-quartier-des-spectacles', 'The Quartier des Spectacles', true),
    ('montreal', 'jazz-club-at-upstairs', 'Upstairs', true),
    ('montreal', 'smoked-meat-at-schwartz-s', 'Schwartz''s', true),
    ('munich', 'christmas-market-on-marienplatz', 'Marienplatz', true),
    ('munich', 'dinner-at-the-hofbrauhaus', 'The Hofbräuhaus', true),
    ('munich', 'last-night-at-the-wiesn-hacker-festzelt', 'The Wiesn: Hacker-Festzelt', true),
    ('mykonos', 'boat-to-delos', 'Delos', false),
    ('nantucket', 'bike-to-sconset', 'Sconset', false),
    ('naples', 'pizza-at-l-antica-pizzeria-da-michele', 'L''Antica Pizzeria da Michele', true),
    ('negril', 'sunset-at-rick-s-cafe', 'Rick''s Café', true),
    ('new orleans', 'dinner-at-commander-s-palace', 'Commander''s Palace', true),
    ('new orleans', 'live-music-on-frenchmen-street', 'Frenchmen Street', true),
    ('new york', 'hot-chocolate-at-serendipity', 'Serendipity', true),
    ('new york', 'ice-skating-at-bryant-park', 'Bryant Park', true),
    ('new york', 'jazz-at-the-village-vanguard', 'The Village Vanguard', true),
    ('new york', 'pizza-at-joe-s', 'Joe''s', true),
    ('new york', 'top-of-the-rock-at-sunset', 'Top of the Rock', true),
    ('new york', 'walk-the-brooklyn-bridge-to-dumbo', 'DUMBO', false),
    ('new york', 'walk-the-high-line', 'High Line', false),
    ('nice', 'swim-at-castel-beach', 'Castel beach', true),
    ('niseko', 'first-tracks-at-grand-hirafu', 'Grand Hirafu', true),
    ('north shore', 'surf-at-haleiwa', 'Haleiwa', true),
    ('north shore', 'watch-the-pros-at-pipeline', 'Pipeline', true),
    ('oaxaca', 'night-vigil-at-the-san-felipe-cemetery', 'The San Felipe cemetery', true),
    ('ojai', 'pink-moment-at-meditation-mount', 'Meditation Mount', true),
    ('oxford', 'lunch-at-the-eagle-and-child', 'The Eagle and Child', true),
    ('paihia', 'ferry-to-russell', 'Russell', false),
    ('palermo', 'street-food-at-ballaro-market', 'Ballarò market', true),
    ('palm springs', 'dinner-at-workshop-kitchen-bar', 'Workshop Kitchen + Bar', true),
    ('palma', 'ride-to-cap-de-formentor', 'Cap de Formentor', false),
    ('palma', 'ride-to-sa-calobra', 'Sa Calobra', false),
    ('paris', 'cheese-tasting-at-laurent-dubois', 'Laurent Dubois', true),
    ('paris', 'cocktails-at-le-syndicat', 'Le Syndicat', true),
    ('paris', 'eiffel-tower-summit-at-sunset', 'Eiffel Tower summit', true),
    ('paris', 'evening-cruise-on-the-seine', 'The Seine', true),
    ('paris', 'lunch-at-bouillon-chartier', 'Bouillon Chartier', true),
    ('paris', 'lunch-at-cafe-de-flore', 'Café de Flore', true),
    ('paris', 'pastry-class-at-la-cuisine-paris', 'La Cuisine Paris', true),
    ('portland', 'dinner-at-kachka', 'Kachka', true),
    ('portland', 'food-carts-on-hawthorne', 'Hawthorne', true),
    ('portland', 'lobster-roll-at-eventide-oyster-co', 'Eventide Oyster Co', true),
    ('yogyakarta', 'ramayana-ballet-at-prambanan', 'Prambanan', true),
    ('yogyakarta', 'sunrise-at-borobudur', 'Borobudur', true),
    ('york', 'ghost-walk-and-a-pint-at-the-golden-fleece', 'The Golden Fleece', true),
    ('yosemite', 'tunnel-view-at-sunset', 'Tunnel View', true)
),
done as (
  select public.place_title_result(t.city_key, t.slug, t.to_name, t.sure) as result
  from todo t
)
select result, count(*) from done group by result order by result;
