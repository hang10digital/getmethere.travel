-- Landmark rows: 16 famous places whose Wikidata id (and fame) sat on a combined or sample row
-- (for example "Eiffel Tower second floor", or a Times Square hotel). Each landmark gets its own
-- properly named row; the old row keeps everything except the borrowed Wikidata id and fame.
-- Facts from Wikidata (CC0), photos from Wikimedia Commons (checked by eye, no watermarks). Safe to run twice.
begin;

-- Eiffel Tower (Q243), was on paris/eiffel-tower-second-floor
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'paris' and slug = 'eiffel-tower-second-floor' and wikidata_id = 'Q243';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('paris', 'eiffel-tower', 'Eiffel Tower', 'activity', 'tour', 'Paris', 'Q243', 48.858296, 2.294479, 193, 'tower located on the Champ de Mars in Paris, France', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/Tour_Eiffel_Wikimedia_Commons.jpg/1280px-Tour_Eiffel_Wikimedia_Commons.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Tour_Eiffel_Wikimedia_Commons.jpg', '{"wiki": {"title": "Eiffel Tower", "link": "https://en.wikipedia.org/wiki/Eiffel_Tower", "at": {"lat": 48.858296, "lng": 2.294479}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Brooklyn Bridge (Q125006), was on new york/walk-across-the-brooklyn-bridge
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'new york' and slug = 'walk-across-the-brooklyn-bridge' and wikidata_id = 'Q125006';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('new york', 'brooklyn-bridge', 'Brooklyn Bridge', 'activity', 'tour', 'New York', 'Q125006', 40.705666666666666, -73.99633333333334, 84, 'bridge in New York City, crossing the East River', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f9/NYCBrooklynBridge.jpg/1280px-NYCBrooklynBridge.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:NYCBrooklynBridge.jpg', '{"wiki": {"title": "Brooklyn Bridge", "link": "https://en.wikipedia.org/wiki/Brooklyn_Bridge", "at": {"lat": 40.705666666666666, "lng": -73.99633333333334}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Tiananmen Square (Q164055), was on beijing/tiananmen-square-and-the-forbidden-city
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'beijing' and slug = 'tiananmen-square-and-the-forbidden-city' and wikidata_id = 'Q164055';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('beijing', 'tiananmen-square', 'Tiananmen Square', 'activity', 'tour', 'Beijing', 'Q164055', 39.904567, 116.391392, 79, 'public square in Beijing, China', 'wikidata:icons', null, null, null, '{"wiki": {"title": "Tiananmen Square", "link": "https://en.wikipedia.org/wiki/Tiananmen_Square", "at": {"lat": 39.904567, "lng": 116.391392}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Times Square (Q11259), was on new york/moxy-nyc-times-square
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'new york' and slug = 'moxy-nyc-times-square' and wikidata_id = 'Q11259';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('new york', 'times-square', 'Times Square', 'activity', 'tour', 'New York', 'Q11259', 40.7575, -73.98583333333333, 73, 'neighborhood and square in Manhattan, New York City, United States', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/New_york_times_square-terabass.jpg/1280px-New_york_times_square-terabass.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:New_york_times_square-terabass.jpg', '{"wiki": {"title": "Times Square", "link": "https://en.wikipedia.org/wiki/Times_Square", "at": {"lat": 40.7575, "lng": -73.98583333333333}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Roman Forum (Q180212), was on rome/colosseum-and-roman-forum
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'rome' and slug = 'colosseum-and-roman-forum' and wikidata_id = 'Q180212';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('rome', 'roman-forum', 'Roman Forum', 'activity', 'tour', 'Rome', 'Q180212', 41.8922, 12.4852, 72, 'Ancient Roman center of the city, a landmark of Rome, Italy', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Foro_Romano_Musei_Capitolini_Roma.jpg/1280px-Foro_Romano_Musei_Capitolini_Roma.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Foro_Romano_Musei_Capitolini_Roma.jpg', '{"wiki": {"title": "Roman Forum", "link": "https://en.wikipedia.org/wiki/Roman_Forum", "at": {"lat": 41.8922, "lng": 12.4852}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Hawa Mahal (Q836531), was on jaipur/hawa-mahal-and-city-palace
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'jaipur' and slug = 'hawa-mahal-and-city-palace' and wikidata_id = 'Q836531';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('jaipur', 'hawa-mahal', 'Hawa Mahal', 'activity', 'tour', 'Jaipur', 'Q836531', 26.924, 75.82672, 60, 'palace in Jaipur, Rajasthan, India', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg/1280px-East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_(July_2022)_-_img_01.jpg', '{"wiki": {"title": "Hawa Mahal", "link": "https://en.wikipedia.org/wiki/Hawa_Mahal", "at": {"lat": 26.924, "lng": 75.82672}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Buda Castle (Q46313), was on budapest/buda-castle-and-fisherman-s-bastion
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'budapest' and slug = 'buda-castle-and-fisherman-s-bastion' and wikidata_id = 'Q46313';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('budapest', 'buda-castle', 'Buda Castle', 'activity', 'tour', 'Budapest', 'Q46313', 47.496111111111, 19.039722222222, 48, 'castle and palace complex of the Hungarian kings in Budapest', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/35/20190502_Zamek_w_Budapeszcie_0647_1862_DxO.jpg/1280px-20190502_Zamek_w_Budapeszcie_0647_1862_DxO.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:20190502_Zamek_w_Budapeszcie_0647_1862_DxO.jpg', '{"wiki": {"title": "Buda Castle", "link": "https://en.wikipedia.org/wiki/Buda_Castle", "at": {"lat": 47.496111111111, "lng": 19.039722222222}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Independence Hall (Q390028), was on philadelphia/independence-hall-and-the-liberty-bell
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'philadelphia' and slug = 'independence-hall-and-the-liberty-bell' and wikidata_id = 'Q390028';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('philadelphia', 'independence-hall', 'Independence Hall', 'activity', 'tour', 'Philadelphia', 'Q390028', 39.948888888889, -75.15, 48, 'historic building in Philadelphia, Pennsylvania, USA', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9f/Exterior_of_the_Independence_Hall%2C_Aug_2019.jpg/1280px-Exterior_of_the_Independence_Hall%2C_Aug_2019.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Exterior_of_the_Independence_Hall,_Aug_2019.jpg', '{"wiki": {"title": "Independence Hall", "link": "https://en.wikipedia.org/wiki/Independence_Hall", "at": {"lat": 39.948888888889, "lng": -75.15}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Grand Palace (Q873769), was on bangkok/grand-palace-and-wat-pho
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'bangkok' and slug = 'grand-palace-and-wat-pho' and wikidata_id = 'Q873769';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('bangkok', 'grand-palace', 'Grand Palace', 'activity', 'tour', 'Bangkok', 'Q873769', 13.750138888889, 100.49202777778, 48, 'official residence of the King of Thailand since 1782', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/0005574-%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%A3%E0%B8%A1%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%A7%E0%B8%B1%E0%B8%87%E0%B9%81%E0%B8%A5%E0%B8%B0%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%A8%E0%B8%A3%E0%B8%B5%E0%B8%A3%E0%B8%B1%E0%B8%95%E0%B8%99%E0%B8%A3%E0%B8%B2%E0%B8%A8%E0%B8%94%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%A1.jpg/1280px-0005574-%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%A3%E0%B8%A1%E0%B8%A1%E0%B8%AB%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%8A%E0%B8%A7%E0%B8%B1%E0%B8%87%E0%B9%81%E0%B8%A5%E0%B8%B0%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%9E%E0%B8%A3%E0%B8%B0%E0%B8%A8%E0%B8%A3%E0%B8%B5%E0%B8%A3%E0%B8%B1%E0%B8%95%E0%B8%99%E0%B8%A3%E0%B8%B2%E0%B8%A8%E0%B8%94%E0%B8%B2%E0%B8%A3%E0%B8%B2%E0%B8%A1.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:0005574-พระบรมมหาราชวังและวัดพระศรีรัตนราศดาราม.jpg', '{"wiki": {"title": "Grand Palace", "link": "https://en.wikipedia.org/wiki/Grand_Palace", "at": {"lat": 13.750138888889, "lng": 100.49202777778}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Rockefeller Center (Q11277), was on new york/rockefeller-center-christmas-tree
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'new york' and slug = 'rockefeller-center-christmas-tree' and wikidata_id = 'Q11277';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('new york', 'rockefeller-center', 'Rockefeller Center', 'activity', 'tour', 'New York', 'Q11277', 40.758611111111, -73.979194444444, 48, 'mixed-use building complex in New York City, New York, USA', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/db/GE_Building_by_David_Shankbone.JPG/1280px-GE_Building_by_David_Shankbone.JPG', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:GE_Building_by_David_Shankbone.JPG', '{"wiki": {"title": "Rockefeller Center", "link": "https://en.wikipedia.org/wiki/Rockefeller_Center", "at": {"lat": 40.758611111111, "lng": -73.979194444444}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Bratislava Castle (Q593311), was on bratislava/bratislava-castle-and-old-town
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'bratislava' and slug = 'bratislava-castle-and-old-town' and wikidata_id = 'Q593311';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('bratislava', 'bratislava-castle', 'Bratislava Castle', 'activity', 'tour', 'Bratislava', 'Q593311', 48.14222222222222, 17.1, 47, 'castle in Europe', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Bratislava_-_Burg_%28a%29.JPG/1280px-Bratislava_-_Burg_%28a%29.JPG', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Bratislava_-_Burg_(a).JPG', '{"wiki": {"title": "Bratislava Castle", "link": "https://en.wikipedia.org/wiki/Bratislava_Castle", "at": {"lat": 48.14222222222222, "lng": 17.1}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Space Needle (Q5317), was on seattle/space-needle-and-chihuly-garden-and-glass
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'seattle' and slug = 'space-needle-and-chihuly-garden-and-glass' and wikidata_id = 'Q5317';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('seattle', 'space-needle', 'Space Needle', 'activity', 'tour', 'Seattle', 'Q5317', 47.6204, -122.3491, 46, 'observation tower in Seattle, Washington, United States', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2d/Seattle%2C_October_6%2C_2023_-_60.jpg/1280px-Seattle%2C_October_6%2C_2023_-_60.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Seattle,_October_6,_2023_-_60.jpg', '{"wiki": {"title": "Space Needle", "link": "https://en.wikipedia.org/wiki/Space_Needle", "at": {"lat": 47.6204, "lng": -122.3491}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Englischer Garten (Q260223), was on munich/englischer-garten-and-the-eisbach-surfers
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'munich' and slug = 'englischer-garten-and-the-eisbach-surfers' and wikidata_id = 'Q260223';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('munich', 'englischer-garten', 'Englischer Garten', 'activity', 'tour', 'Munich', 'Q260223', 48.152777777778, 11.591944444444, 44, 'a large public park in the centre of Munich', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Aerial_image_of_Englischer_Garten_in_Munich_%28view_from_the_southwest%29.jpg/1280px-Aerial_image_of_Englischer_Garten_in_Munich_%28view_from_the_southwest%29.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Aerial_image_of_Englischer_Garten_in_Munich_(view_from_the_southwest).jpg', '{"wiki": {"title": "Englischer Garten", "link": "https://en.wikipedia.org/wiki/Englischer_Garten", "at": {"lat": 48.152777777778, "lng": 11.591944444444}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Basilica Cistern (Q216511), was on istanbul/topkapi-palace-and-basilica-cistern
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'istanbul' and slug = 'topkapi-palace-and-basilica-cistern' and wikidata_id = 'Q216511';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('istanbul', 'basilica-cistern', 'Basilica Cistern', 'activity', 'tour', 'Istanbul', 'Q216511', 41.0084038, 28.9779209, 41, 'cistern of Byzantine Constantinople', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/Cisterna_Bas%C3%ADlica%2C_Estambul%2C_Turqu%C3%ADa%2C_2024-09-28%2C_DD_58-60_HDR.jpg/1280px-Cisterna_Bas%C3%ADlica%2C_Estambul%2C_Turqu%C3%ADa%2C_2024-09-28%2C_DD_58-60_HDR.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Cisterna_Basílica,_Estambul,_Turquía,_2024-09-28,_DD_58-60_HDR.jpg', '{"wiki": {"title": "Basilica Cistern", "link": "https://en.wikipedia.org/wiki/Basilica_Cistern", "at": {"lat": 41.0084038, "lng": 28.9779209}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Old Town Square (Q421678), was on prague/charles-bridge-and-old-town-square
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'prague' and slug = 'charles-bridge-and-old-town-square' and wikidata_id = 'Q421678';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('prague', 'old-town-square', 'Old Town Square', 'activity', 'tour', 'Prague', 'Q421678', 50.0875, 14.421388888889, 40, 'square in the Old Town quarter of Prague', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Prague_07-2016_View_from_Old_Town_Hall_Tower_img3.jpg/1280px-Prague_07-2016_View_from_Old_Town_Hall_Tower_img3.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Prague_07-2016_View_from_Old_Town_Hall_Tower_img3.jpg', '{"wiki": {"title": "Old Town Square", "link": "https://en.wikipedia.org/wiki/Old_Town_Square", "at": {"lat": 50.0875, "lng": 14.421388888889}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

-- Wrigley Field (Q1052807), was on chicago/cubs-game-at-wrigley-field
update public.places set wikidata_id = null, fame = null, updated_at = now() where city_key = 'chicago' and slug = 'cubs-game-at-wrigley-field' and wikidata_id = 'Q1052807';
insert into public.places (city_key, slug, name, category, subtype, location, wikidata_id, lat, lng, fame, description, source, photo_url, photo_credit, photo_link, info, last_checked_at)
values ('chicago', 'wrigley-field', 'Wrigley Field', 'activity', 'tour', 'Chicago', 'Q1052807', 41.948055555555555, -87.65555555555555, 30, 'baseball stadium in Chicago, Illinois, USA; home venue of the Chicago Cubs', 'wikidata:icons', 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Wrigley_Field_2018_-_42195054760.jpg/1280px-Wrigley_Field_2018_-_42195054760.jpg', 'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Wrigley_Field_2018_-_42195054760.jpg', '{"wiki": {"title": "Wrigley Field", "link": "https://en.wikipedia.org/wiki/Wrigley_Field", "at": {"lat": 41.948055555555555, "lng": -87.65555555555555}}}'::jsonb, now())
on conflict (city_key, slug) do update set wikidata_id = excluded.wikidata_id, fame = greatest(coalesce(places.fame, 0), excluded.fame),
  lat = coalesce(places.lat, excluded.lat), lng = coalesce(places.lng, excluded.lng), description = coalesce(places.description, excluded.description),
  category = coalesce(places.category, 'activity'), photo_url = coalesce(places.photo_url, excluded.photo_url),
  photo_credit = case when places.photo_url is null then excluded.photo_credit else places.photo_credit end,
  photo_link = case when places.photo_url is null then excluded.photo_link else places.photo_link end,
  info = coalesce(places.info, excluded.info), last_checked_at = now(), updated_at = now();

commit;
