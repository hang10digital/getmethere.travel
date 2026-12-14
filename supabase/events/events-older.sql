-- Sydney, Lisbon and Porto events, moved from the app's old hard-coded list (2026-12-14). Not fact-checked
-- yet (last_checked_at is empty): re-research these cities in a weekly slot with build_events.py.
-- Needs city-events.sql first. Leaves rows alone once they exist, so a later checked file wins.

insert into public.city_events (id, city_key, name, kind, summary, runs, when_text, cost, fame)
values
('sydney|vivid', 'sydney', 'Vivid Sydney', 'festival', 'Light shows projected on the Opera House and around the harbour, plus music and talks. Best after dark.', '[{"start": {"m": 5, "d": 1}, "end": {"m": 6, "d": 30}}]'::jsonb, 'Usually late May to mid June', 'free', 3),
('sydney|nye', 'sydney', 'New Year’s Eve fireworks', 'holiday', 'Fireworks over the Harbour Bridge at 9pm and midnight. Popular spots fill up by the afternoon.', '[{"start": {"m": 12, "d": 31}}]'::jsonb, '31 December', 'free', 3),
('sydney|sydney-festival', 'sydney', 'Sydney Festival', 'arts', 'Three weeks of theatre, music and free outdoor events across the city.', '[{"start": {"m": 1, "d": 1}, "end": {"m": 1, "d": 31}}]'::jsonb, 'Usually most of January', 'mixed', 2),
('sydney|mardi-gras', 'sydney', 'Sydney Gay and Lesbian Mardi Gras', 'parade', 'A festival that ends with the big parade down Oxford Street.', '[{"start": {"m": 2, "d": 1}, "end": {"m": 3, "d": 31}}]'::jsonb, 'Usually mid February to early March', 'mixed', 3),
('sydney|whales', 'sydney', 'Whale watching season', 'nature', 'Humpbacks pass the coast on their migration. Take a boat tour or watch from the headlands.', '[{"start": {"m": 5, "d": 1}, "end": {"m": 11, "d": 30}}]'::jsonb, 'Usually May to November', 'mixed', 2),
('sydney|sculpture', 'sydney', 'Sculpture by the Sea', 'arts', 'Large sculptures along the Bondi to Tamarama stretch of the coastal walk. Free.', '[{"start": {"m": 10, "d": 1}, "end": {"m": 11, "d": 30}}]'::jsonb, 'Usually late October to early November', 'free', 2),
('sydney|jacarandas-syd', 'sydney', 'Jacaranda season', 'nature', 'Purple jacarandas bloom across the city. Kirribilli is the classic spot.', '[{"start": {"m": 10, "d": 1}, "end": {"m": 11, "d": 30}}]'::jsonb, 'Usually mid October to November', 'free', 1),
('lisbon|santo-antonio', 'lisbon', 'Festas de Lisboa and Santo António', 'festival', 'Street parties, grilled sardines and the parade down Avenida da Liberdade. Alfama is the heart of it.', '[{"start": {"m": 6, "d": 1}, "end": {"m": 6, "d": 30}}]'::jsonb, 'All June, biggest on the night of 12 June', 'free', 3),
('lisbon|jacarandas-lis', 'lisbon', 'Jacaranda season', 'nature', 'Jacarandas turn whole squares purple. Look around Avenida Dom Carlos I and Largo do Carmo.', '[{"start": {"m": 5, "d": 1}, "end": {"m": 6, "d": 30}}]'::jsonb, 'Usually late May to June', 'free', 1),
('porto|sao-joao', 'porto', 'São João festival', 'festival', 'The whole city parties all night by the river, with fireworks at midnight and plastic hammers everywhere.', '[{"start": {"m": 6, "d": 23}}]'::jsonb, 'The night of 23 June', 'free', 3),
('porto|harvest', 'porto', 'Douro grape harvest', 'nature', 'Harvest season in the Douro Valley. Some quintas let you join the picking and grape stomping.', '[{"start": {"m": 9, "d": 1}, "end": {"m": 10, "d": 31}}]'::jsonb, 'Usually September to early October', 'mixed', 2)
on conflict (id) do nothing;
