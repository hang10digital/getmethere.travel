-- Ways to visit, batch 2: 23 combined-ticket, tour and sample rows fold into the famous place they start with
-- ("Colosseum, Forum and Palatine" -> Colosseum). They leave site search and show on that place's page under
-- "Ways to visit"; their own links keep working. Needs place-parts.sql (part_of column) first. Safe to run twice.
begin;
update public.places set part_of = 'agra/taj-mahal' where city_key = 'agra' and slug = 'taj-mahal-at-sunset-from-mehtab-bagh' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'agra' and p.slug = 'taj-mahal');  -- Taj Mahal at sunset from Mehtab Bagh -> Taj Mahal
update public.places set part_of = 'berlin/east-side-gallery' where city_key = 'berlin' and slug = 'east-side-gallery-and-the-wall-memorial' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'berlin' and p.slug = 'east-side-gallery');  -- East Side Gallery and the Wall Memorial -> East Side Gallery
update public.places set part_of = 'berlin/mauerpark' where city_key = 'berlin' and slug = 'mauerpark-flea-market-and-karaoke' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'berlin' and p.slug = 'mauerpark');  -- Mauerpark flea market and karaoke -> Mauerpark
update public.places set part_of = 'corfu/achilleion' where city_key = 'corfu' and slug = 'achilleion-palace' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'corfu' and p.slug = 'achilleion');  -- Achilleion Palace -> Achilleion
update public.places set part_of = 'istanbul/topkapi-palace' where city_key = 'istanbul' and slug = 'topkapi-palace-and-basilica-cistern' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'istanbul' and p.slug = 'topkapi-palace');  -- Topkapi Palace and Basilica Cistern -> Topkapı Palace
update public.places set part_of = 'london/natural-history-museum' where city_key = 'london' and slug = 'natural-history-museum-dinosaurs' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'london' and p.slug = 'natural-history-museum');  -- Natural History Museum dinosaurs -> Natural History Museum
update public.places set part_of = 'los angeles/broad' where city_key = 'los angeles' and slug = 'broad-and-grand-central-market' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'los angeles' and p.slug = 'broad');  -- The Broad and Grand Central Market -> The Broad
update public.places set part_of = 'luxor/karnak' where city_key = 'luxor' and slug = 'karnak-and-luxor-temples' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'luxor' and p.slug = 'karnak');  -- Karnak and Luxor temples -> Karnak
update public.places set part_of = 'paris/musee-de-l-armee' where city_key = 'paris' and slug = 'musee-de-l-armee-and-napoleon-s-tomb' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'paris' and p.slug = 'musee-de-l-armee');  -- Musée de l’Armée and Napoleon’s tomb -> Musée de l'Armée
update public.places set part_of = 'paris/place-dauphine' where city_key = 'paris' and slug = 'place-dauphine-and-ile-de-la-cite-stroll' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'paris' and p.slug = 'place-dauphine');  -- Place Dauphine and Île de la Cité stroll -> place Dauphine
update public.places set part_of = 'philadelphia/philadelphia-museum-of-art' where city_key = 'philadelphia' and slug = 'philadelphia-museum-of-art-and-the-rocky-steps' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'philadelphia' and p.slug = 'philadelphia-museum-of-art');  -- Philadelphia Museum of Art and the Rocky steps -> Philadelphia Museum of Art
update public.places set part_of = 'rome/colosseum' where city_key = 'rome' and slug = 'colosseum-forum-and-palatine' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'rome' and p.slug = 'colosseum');  -- Colosseum, Forum and Palatine -> Colosseum
update public.places set part_of = 'rome/colosseum' where city_key = 'rome' and slug = 'colosseum-forum-and-palatine-hill' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'rome' and p.slug = 'colosseum');  -- Colosseum, Forum and Palatine Hill -> Colosseum
update public.places set part_of = 'rome/colosseum' where city_key = 'rome' and slug = 'colosseum-forum-and-palatine-hill-tour' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'rome' and p.slug = 'colosseum');  -- Colosseum, Forum and Palatine Hill tour -> Colosseum
update public.places set part_of = 'rome/pantheon' where city_key = 'rome' and slug = 'pantheon-and-piazza-navona-walk' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'rome' and p.slug = 'pantheon');  -- Pantheon and Piazza Navona walk -> Pantheon
update public.places set part_of = 'rome/pantheon' where city_key = 'rome' and slug = 'pantheon-trevi-and-spanish-steps' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'rome' and p.slug = 'pantheon');  -- Pantheon, Trevi and Spanish Steps -> Pantheon
update public.places set part_of = 'san diego/balboa-park' where city_key = 'san diego' and slug = 'balboa-park-and-the-japanese-friendship-garden' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'san diego' and p.slug = 'balboa-park');  -- Balboa Park and the Japanese Friendship Garden -> Balboa Park
update public.places set part_of = 'san diego/balboa-park' where city_key = 'san diego' and slug = 'balboa-park-carousel' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'san diego' and p.slug = 'balboa-park');  -- Balboa Park Carousel -> Balboa Park
update public.places set part_of = 'san diego/balboa-park' where city_key = 'san diego' and slug = 'balboa-park-miniature-railroad' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'san diego' and p.slug = 'balboa-park');  -- Balboa Park Miniature Railroad -> Balboa Park
update public.places set part_of = 'san diego/balboa-park' where city_key = 'san diego' and slug = 'balboa-park-museums' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'san diego' and p.slug = 'balboa-park');  -- Balboa Park museums -> Balboa Park
update public.places set part_of = 'sintra/quinta-da-regaleira' where city_key = 'sintra' and slug = 'quinta-da-regaleira-gardens-and-initiation-well' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'sintra' and p.slug = 'quinta-da-regaleira');  -- Quinta da Regaleira gardens and initiation well -> Quinta da Regaleira
update public.places set part_of = 'tokyo/tokyo-national-museum' where city_key = 'tokyo' and slug = 'tokyo-national-museum-ueno' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'tokyo' and p.slug = 'tokyo-national-museum');  -- Tokyo National Museum, Ueno -> Tokyo National Museum
update public.places set part_of = 'venice/doge-s-palace' where city_key = 'venice' and slug = 'doge-s-palace-and-bridge-of-sighs' and part_of is null
  and exists (select 1 from public.places p where p.city_key = 'venice' and p.slug = 'doge-s-palace');  -- Doge's Palace and Bridge of Sighs -> Doge's Palace
commit;
