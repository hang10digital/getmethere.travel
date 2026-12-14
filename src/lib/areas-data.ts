/**
 * The best-known neighbourhoods of the busiest cities, as a starting point for each city's
 * "Neighbourhoods" section. Admins can rewrite, hide or add areas from the site (kind 'area' in
 * site_content), and areas travellers name in their plans ("Dinner in North Park") join these.
 *
 * `blurb` is one or two plain sentences on what the area is like and who it suits. `aliases` are other
 * names people (and OpenStreetMap) use for it, so places there are matched to it.
 */
import type { AreaTag } from './areas';

export type AreaSeed = { name: string; aliases?: string[]; blurb: string; tags: AreaTag[] };

export const AREA_SEEDS: Record<string, AreaSeed[]> = {
  'san diego': [
    { name: 'Downtown & Gaslamp', aliases: ['Gaslamp Quarter', 'Gaslamp', 'Downtown', 'East Village', 'Marina District', 'Core-Columbia'], blurb: 'Restaurants, rooftop bars and nightlife in Victorian blocks by the bay, with Petco Park and the convention center next door. Handy for first-timers without a car.', tags: ['Nightlife', 'Food', 'First visit', 'Walkable'] },
    { name: 'Little Italy', aliases: ['Little Italy San Diego'], blurb: 'A compact, lively grid of Italian restaurants, coffee bars and breweries, with a big Saturday farmers market. Close to the airport and the waterfront.', tags: ['Food', 'Walkable', 'Local favourite'] },
    { name: 'Pacific Beach', aliases: ['PB', 'Crystal Pier'], blurb: 'The young, busy beach town: a boardwalk for bikes and skates, surf schools, tacos and bars that fill up at sunset.', tags: ['Beach', 'Nightlife', 'Lively'] },
    { name: 'La Jolla', aliases: ['La Jolla Cove', 'La Jolla Shores', 'La Jolla Village'], blurb: 'An upscale seaside village with sea lions, kayaking and snorkelling at the cove, cliff walks and good restaurants. Calmer and pricier.', tags: ['Beach', 'Outdoors', 'Views', 'Upscale'] },
    { name: 'Ocean Beach', aliases: ['OB'], blurb: 'Laid-back and a little bohemian, with a long pier, dog beach, vintage shops and dive bars. The local, unpolished side of the coast.', tags: ['Beach', 'Local favourite', 'Laid-back'] },
    { name: 'North Park', aliases: ['University Heights', 'South Park'], blurb: 'The craft beer and food neighbourhood: breweries, bars and independent restaurants along 30th Street and University Avenue, next to Balboa Park.', tags: ['Food', 'Nightlife', 'Local favourite'] },
    { name: 'Hillcrest', blurb: 'The heart of the city\'s LGBTQ+ scene, with brunch spots, bars and a Sunday farmers market, on the edge of Balboa Park.', tags: ['Food', 'Nightlife', 'Local favourite'] },
    { name: 'Old Town', aliases: ['Old Town San Diego'], blurb: 'Where the city began: a historic park of adobe buildings, museums and Mexican restaurants. Best for a half day.', tags: ['Historic', 'Food', 'Family'] },
    { name: 'Coronado', aliases: ['Coronado Island'], blurb: 'A quiet, polished island town across the bay with a wide sandy beach and the Hotel del Coronado. Reached by bridge or a short ferry.', tags: ['Beach', 'Family', 'Quiet', 'Upscale'] },
    { name: 'Mission Beach', aliases: ['Mission Bay'], blurb: 'A narrow strip between the ocean and Mission Bay with beach houses, the Belmont Park rides and calm water for paddling.', tags: ['Beach', 'Family', 'Lively'] },
    { name: 'Balboa Park', blurb: 'A 1,200-acre park of gardens and Spanish-style buildings holding more than 15 museums, with the San Diego Zoo at its north end. Worth a full day.', tags: ['Culture', 'Family', 'Outdoors', 'First visit'] },
    { name: 'Embarcadero', aliases: ['Seaport Village', 'Jacobs Park', 'Embarcadero Marina Park'], blurb: 'The downtown waterfront: the USS Midway, the Maritime Museum\'s ships, Seaport Village, harbour cruises and concerts at the Rady Shell.', tags: ['Views', 'Family', 'Walkable', 'First visit'] },
    { name: 'Point Loma', aliases: ['Liberty Station', 'Shelter Island', 'Sunset Cliffs', 'Cabrillo National Monument', 'Roseville'], blurb: 'A hilly peninsula with Cabrillo National Monument and tide pools at its tip, harbour seafood and the Liberty Station food hall.', tags: ['Views', 'Outdoors', 'Food', 'Historic'] },
    { name: 'Barrio Logan', aliases: ['Logan Heights', 'Chicano Park'], blurb: 'A Chicano arts neighbourhood under the Coronado Bridge, known for the murals of Chicano Park, small galleries, taquerias and craft breweries.', tags: ['Culture', 'Food', 'Local favourite'] },
    { name: 'Mission Hills', blurb: 'A quiet, leafy hillside of Craftsman houses above Old Town, with cafés, bakeries and neighbourhood restaurants around Washington Street.', tags: ['Food', 'Quiet', 'Local favourite'] },
    { name: 'Bankers Hill', blurb: 'Grand old houses between downtown and Balboa Park, with well-liked restaurants on Fifth Avenue and the swaying Spruce Street footbridge.', tags: ['Food', 'Quiet', 'Walkable'] },
    { name: 'Golden Hill', blurb: 'One of the city\'s oldest neighbourhoods, just east of downtown, with Victorian houses, easygoing bars and a golf course by Balboa Park.', tags: ['Food', 'Historic', 'Local favourite'] },
    { name: 'Normal Heights', aliases: ['Adams Avenue'], blurb: 'A low-key strip of antique shops, dive bars, cafés and restaurants along Adams Avenue, a short drive east of North Park.', tags: ['Food', 'Nightlife', 'Laid-back', 'Local favourite'] },
    { name: 'Kearny Mesa', aliases: ['Convoy', 'Convoy Street', 'Convoy District'], blurb: 'An inland business district whose Convoy Street is the city\'s best place for Asian food: ramen, dim sum, Korean barbecue, hot pot and boba.', tags: ['Food', 'Local favourite'] },
    { name: 'Torrey Pines', aliases: ['Torrey Pines State Reserve', 'Torrey Pines State Natural Reserve'], blurb: 'A coastal reserve of rare pine trees and sandstone cliffs between La Jolla and Del Mar, with short trails, a long beach below and the famous golf course nearby.', tags: ['Outdoors', 'Views', 'Beach'] },
    { name: 'Del Mar', blurb: 'A small, upscale beach town about 20 miles north of downtown, with the racetrack and fairgrounds, a dog-friendly beach and the Torrey Pines trails next door.', tags: ['Beach', 'Upscale', 'Quiet'] },
    { name: 'Mission Trails', aliases: ['Mission Trails Regional Park', 'Cowles Mountain'], blurb: 'One of the largest city parks in the country, about 20 minutes east of downtown, with the hike up Cowles Mountain, the Old Mission Dam and a visitor center.', tags: ['Outdoors', 'Views'] },
    { name: 'Chula Vista', blurb: 'A big, mostly residential city south of San Diego, with a bayfront park, the Living Coast Discovery Center and an outdoor amphitheatre for concerts.', tags: ['Family', 'Outdoors', 'Quiet'] },
    { name: 'Imperial Beach', aliases: ['IB'], blurb: 'A quiet surf town with a long pier just north of the Mexican border. Sewage from the Tijuana River often closes the water, so check before you swim.', tags: ['Beach', 'Laid-back', 'Quiet'] },
    { name: 'El Cajon', blurb: 'An inland city east of San Diego with a large Chaldean (Iraqi Christian) community and some of the region\'s best Middle Eastern bakeries and restaurants.', tags: ['Food', 'Local favourite'] },
  ],
  paris: [
    { name: 'Le Marais', aliases: ['Marais', '3rd arrondissement', '4th arrondissement', 'Quartier du Marais'], blurb: 'Medieval lanes full of boutiques, galleries, falafel and the Place des Vosges. Lively day and night, and central for everything.', tags: ['Shopping', 'Food', 'Historic', 'Walkable'] },
    { name: 'Saint-Germain-des-Prés', aliases: ['Saint-Germain', '6th arrondissement'], blurb: 'Classic Left Bank Paris: famous cafés, bookshops, chic shopping and the Luxembourg Gardens. Elegant and calm at night.', tags: ['Food', 'Shopping', 'Upscale', 'First visit'] },
    { name: 'Latin Quarter', aliases: ['Quartier Latin', '5th arrondissement'], blurb: 'The old student quarter around the Sorbonne and the Panthéon, with cheap eats, bookshops and lively streets near Notre-Dame.', tags: ['Historic', 'Food', 'Lively'] },
    { name: 'Montmartre', aliases: ['18th arrondissement', 'Butte Montmartre'], blurb: 'A hilltop village of steep streets, the Sacré-Cœur, painters and wine bars, with some of the best views over the city.', tags: ['Views', 'Historic', 'Local favourite'] },
    { name: 'Canal Saint-Martin', aliases: ['10th arrondissement', 'Oberkampf', '11th arrondissement'], blurb: 'Young and creative, with natural wine bars, bakeries and picnics along the canal. Where Parisians go out on weeknights.', tags: ['Nightlife', 'Food', 'Local favourite'] },
    { name: 'Eiffel Tower & 7th', aliases: ['7th arrondissement', 'Champ de Mars', 'Gros-Caillou'], blurb: 'Grand, quiet and residential around the Eiffel Tower, the Musée d\'Orsay and Rue Cler market street. Calm evenings, big sights.', tags: ['First visit', 'Quiet', 'Views'] },
  ],
  london: [
    { name: 'Covent Garden & Soho', aliases: ['Soho', 'Covent Garden', 'West End', 'Leicester Square'], blurb: 'Theatres, restaurants and bars packed into the West End. Busy until late and walkable to most sights.', tags: ['Nightlife', 'Food', 'First visit', 'Walkable'] },
    { name: 'South Bank', aliases: ['Southwark', 'Bankside', 'Borough', 'Waterloo'], blurb: 'The riverside walk from the London Eye past Tate Modern to Borough Market, with theatres and views of the city along the way.', tags: ['Culture', 'Food', 'Views'] },
    { name: 'Shoreditch', aliases: ['Hoxton', 'Spitalfields', 'Brick Lane'], blurb: 'Street art, markets, cocktail bars and curry on Brick Lane. The creative east, best on weekends and at night.', tags: ['Nightlife', 'Food', 'Shopping', 'Lively'] },
    { name: 'South Kensington', aliases: ['Kensington', 'Knightsbridge', 'Chelsea'], blurb: 'Grand museums (Natural History, V&A, Science), Hyde Park and smart shopping. Elegant and quieter after dark.', tags: ['Culture', 'Family', 'Upscale', 'Quiet'] },
    { name: 'Camden', aliases: ['Camden Town'], blurb: 'Markets, live music and canal walks with an alternative edge. Crowded and fun, especially at weekends.', tags: ['Nightlife', 'Shopping', 'Lively'] },
    { name: 'Notting Hill', aliases: ['Portobello Road'], blurb: 'Pastel houses, Portobello Road market, cafés and antiques. Pretty and residential, at its busiest on Saturdays.', tags: ['Shopping', 'Local favourite', 'Quiet'] },
  ],
  tokyo: [
    { name: 'Shinjuku', aliases: ['Kabukicho', 'Shinjuku City'], blurb: 'Neon, department stores, tiny bars in Golden Gai and a huge rail hub. Easy to get everywhere from, and it never sleeps.', tags: ['Nightlife', 'Shopping', 'First visit'] },
    { name: 'Shibuya', aliases: ['Harajuku', 'Omotesando', 'Shibuya City'], blurb: 'The famous scramble crossing, youth fashion in Harajuku and designer shops on Omotesando. Busy, bright and fun.', tags: ['Shopping', 'Nightlife', 'Lively'] },
    { name: 'Asakusa', aliases: ['Taito', 'Ueno'], blurb: 'Old Tokyo around Sensō-ji temple, with craft shops, street snacks and river cruises. Ueno\'s museums and park are next door.', tags: ['Historic', 'Culture', 'Family'] },
    { name: 'Ginza', aliases: ['Chuo', 'Tsukiji', 'Nihonbashi'], blurb: 'Polished shopping streets, sushi counters and the Tsukiji outer market. Upmarket and calm in the evenings.', tags: ['Shopping', 'Food', 'Upscale'] },
    { name: 'Roppongi', aliases: ['Azabu', 'Minato'], blurb: 'Art museums and city views by day, international bars and clubs by night.', tags: ['Nightlife', 'Culture', 'Views'] },
    { name: 'Shimokitazawa', aliases: ['Shimokita', 'Setagaya'], blurb: 'Vintage clothes, record shops, small theatres and cafés. A relaxed, local neighbourhood a few stops from Shibuya.', tags: ['Local favourite', 'Shopping', 'Laid-back'] },
  ],
  'new york': [
    { name: 'Midtown', aliases: ['Times Square', 'Theater District', 'Manhattan'], blurb: 'Times Square, Broadway, Central Park South and the big landmarks. Convenient and crowded, with hotels at every price.', tags: ['First visit', 'Culture', 'Lively'] },
    { name: 'Greenwich Village', aliases: ['West Village', 'The Village', 'SoHo'], blurb: 'Tree-lined streets, jazz clubs, cafés and Washington Square Park, with SoHo\'s shops next door. The classic downtown neighbourhood.', tags: ['Food', 'Nightlife', 'Walkable', 'Local favourite'] },
    { name: 'Lower East Side', aliases: ['East Village', 'Chinatown', 'Nolita'], blurb: 'Old tenements turned into bars, restaurants and galleries, from Katz\'s Deli to late-night cocktail spots.', tags: ['Nightlife', 'Food', 'Lively'] },
    { name: 'Williamsburg', aliases: ['Brooklyn', 'Greenpoint'], blurb: 'Brooklyn\'s creative hub: breweries, vintage shops, rooftop bars and skyline views from the waterfront.', tags: ['Nightlife', 'Food', 'Local favourite'] },
    { name: 'Upper West Side', aliases: ['Upper East Side', 'Museum Mile'], blurb: 'Residential and calm between Central Park and the Hudson, with the Natural History Museum and the Met across the park.', tags: ['Culture', 'Family', 'Quiet'] },
  ],
  sydney: [
    { name: 'The Rocks & Circular Quay', aliases: ['The Rocks', 'Circular Quay', 'Sydney CBD'], blurb: 'The Opera House, the Harbour Bridge and the ferries, with old sandstone pubs in The Rocks. The postcard view, right on the water.', tags: ['First visit', 'Views', 'Historic'] },
    { name: 'Bondi', aliases: ['Bondi Beach', 'Bronte', 'Coogee'], blurb: 'The famous surf beach, the coastal walk to Bronte and Coogee, and brunch cafés. Sunny, sporty and busy in summer.', tags: ['Beach', 'Outdoors', 'Lively'] },
    { name: 'Surry Hills', aliases: ['Darlinghurst', 'Paddington', 'Potts Point'], blurb: 'The food and coffee capital of the inner city, with small bars, terraced houses and weekend markets.', tags: ['Food', 'Nightlife', 'Local favourite'] },
    { name: 'Manly', blurb: 'A relaxed beach town a ferry ride across the harbour, with surf, a long corso and walks to North Head.', tags: ['Beach', 'Outdoors', 'Laid-back'] },
    { name: 'Newtown', aliases: ['Enmore', 'Glebe'], blurb: 'Alternative and arty, with street art, live music, vintage shops and cheap Thai along King Street.', tags: ['Nightlife', 'Food', 'Local favourite'] },
  ],
  lisbon: [
    { name: 'Alfama', aliases: ['Graça', 'Mouraria'], blurb: 'The oldest quarter: steep alleys, the castle, tram 28 and fado bars, with lookouts over the river.', tags: ['Historic', 'Views', 'Local favourite'] },
    { name: 'Baixa & Chiado', aliases: ['Baixa', 'Chiado', 'Rossio', 'Baixa-Chiado'], blurb: 'The grand downtown squares and the elegant shopping streets of Chiado, with cafés and theatres. Flat, central and easy.', tags: ['First visit', 'Shopping', 'Walkable'] },
    { name: 'Bairro Alto', aliases: ['Príncipe Real', 'Misericórdia'], blurb: 'Quiet by day and packed at night with bars spilling into the lanes. Príncipe Real next door has boutiques and gardens.', tags: ['Nightlife', 'Lively'] },
    { name: 'Belém', blurb: 'Monuments by the river: the Jerónimos Monastery, the tower and the original custard tarts. A half day out from the centre.', tags: ['Historic', 'Culture', 'Family'] },
    { name: 'Cais do Sodré', aliases: ['Santos', 'Time Out Market'], blurb: 'The riverside nightlife strip around Pink Street and the Time Out food hall, with trains to the beaches at Cascais.', tags: ['Nightlife', 'Food'] },
  ],
  amsterdam: [
    { name: 'Canal Ring', aliases: ['Grachtengordel', 'Centrum', 'Nine Streets', 'De Negen Straatjes'], blurb: 'The famous canals with gabled houses, boutiques in the Nine Streets and the Anne Frank House. Beautiful and walkable.', tags: ['First visit', 'Walkable', 'Shopping'] },
    { name: 'Jordaan', blurb: 'A cosy grid of small canals, brown cafés, galleries and markets. Calmer than the centre and loved by locals.', tags: ['Local favourite', 'Food', 'Quiet'] },
    { name: 'De Pijp', aliases: ['Albert Cuyp'], blurb: 'Lively and multicultural around the Albert Cuyp market, with brunch places, bars and Sarphatipark.', tags: ['Food', 'Nightlife', 'Local favourite'] },
    { name: 'Museum Quarter', aliases: ['Museumplein', 'Oud-Zuid', 'Vondelpark'], blurb: 'The Rijksmuseum, the Van Gogh Museum and the Vondelpark. Elegant, green and quiet at night.', tags: ['Culture', 'Upscale', 'Quiet'] },
  ],
  rome: [
    { name: 'Centro Storico', aliases: ['Pantheon', 'Piazza Navona', 'Campo de\' Fiori'], blurb: 'The Pantheon, Piazza Navona and endless cobbled lanes. You can walk to most sights, and it\'s beautiful at night.', tags: ['First visit', 'Historic', 'Walkable'] },
    { name: 'Trastevere', blurb: 'Ivy-covered lanes, trattorias and bars across the river. Lively and charming, especially in the evening.', tags: ['Food', 'Nightlife', 'Local favourite'] },
    { name: 'Monti', aliases: ['Colosseum', 'Rione Monti'], blurb: 'A village-like neighbourhood of wine bars and vintage shops right by the Colosseum and the Forum.', tags: ['Historic', 'Food', 'Local favourite'] },
    { name: 'Prati & Vatican', aliases: ['Prati', 'Vatican', 'Borgo'], blurb: 'Wide, calm streets next to St Peter\'s and the Vatican Museums, with good shopping and fewer crowds at night.', tags: ['Culture', 'Quiet', 'Family'] },
  ],
  barcelona: [
    { name: 'Gothic Quarter', aliases: ['Barri Gòtic', 'El Born', 'Ciutat Vella', 'Born'], blurb: 'Medieval lanes, the cathedral and the Picasso Museum, with tapas and cocktail bars in El Born next door.', tags: ['Historic', 'Nightlife', 'First visit', 'Walkable'] },
    { name: 'Eixample', aliases: ['Passeig de Gràcia', 'Sagrada Família'], blurb: 'Grand avenues with Gaudí\'s buildings, the Sagrada Família, smart shops and restaurants. Central and orderly.', tags: ['Culture', 'Shopping', 'Food'] },
    { name: 'Gràcia', aliases: ['Gracia'], blurb: 'A former village of small squares, independent shops and terraces, near Park Güell. Relaxed and local.', tags: ['Local favourite', 'Food', 'Laid-back'] },
    { name: 'Barceloneta', aliases: ['Port Olímpic'], blurb: 'The old fishing quarter by the city beach, with seafood restaurants and beach bars. Busy and sunny in summer.', tags: ['Beach', 'Food', 'Lively'] },
  ],
  'mexico city': [
    { name: 'Roma', aliases: ['Roma Norte', 'Colonia Roma'], blurb: 'Leafy streets of art deco buildings, cafés, mezcal bars and some of the city\'s best restaurants.', tags: ['Food', 'Nightlife', 'Local favourite', 'Walkable'] },
    { name: 'Condesa', aliases: ['Hipódromo', 'La Condesa'], blurb: 'Parks, tree-lined avenues, dog walkers and terraces. Green, relaxed and lively at night.', tags: ['Food', 'Laid-back', 'Walkable'] },
    { name: 'Centro Histórico', aliases: ['Zócalo', 'Centro'], blurb: 'The Zócalo, the cathedral, Aztec ruins and Diego Rivera murals. Grand and busy by day.', tags: ['Historic', 'Culture', 'First visit'] },
    { name: 'Coyoacán', blurb: 'A colonial village with cobbled plazas, markets and Frida Kahlo\'s Blue House. Best for a slow afternoon.', tags: ['Culture', 'Historic', 'Laid-back'] },
    { name: 'Polanco', blurb: 'Upmarket shopping, top restaurants and the Museo Soumaya, next to Chapultepec Park.', tags: ['Upscale', 'Food', 'Shopping'] },
  ],
  kyoto: [
    { name: 'Higashiyama', aliases: ['Gion', 'Kiyomizu'], blurb: 'Temples, stone lanes and wooden teahouses, from Kiyomizu-dera to the geisha district of Gion. Busiest early and late.', tags: ['Historic', 'Culture', 'First visit'] },
    { name: 'Arashiyama', aliases: ['Sagano'], blurb: 'The bamboo grove, river boats and mountain temples on the western edge of the city. Go early to beat crowds.', tags: ['Outdoors', 'Views', 'Culture'] },
    { name: 'Downtown Kyoto', aliases: ['Kawaramachi', 'Nishiki', 'Pontocho', 'Nakagyo'], blurb: 'Nishiki Market, shopping arcades and riverside restaurants in Pontocho. The easiest base for getting around.', tags: ['Food', 'Shopping', 'Walkable'] },
  ],
  copenhagen: [
    { name: 'Indre By', aliases: ['Nyhavn', 'City Centre', 'Strøget'], blurb: 'Nyhavn\'s colourful harbour, Strøget\'s shops and the royal palaces. Compact and walkable.', tags: ['First visit', 'Historic', 'Walkable'] },
    { name: 'Vesterbro', aliases: ['Meatpacking District', 'Kødbyen'], blurb: 'The old meatpacking district turned restaurants and bars, close to Tivoli and the station.', tags: ['Nightlife', 'Food', 'Lively'] },
    { name: 'Nørrebro', aliases: ['Jægersborggade'], blurb: 'Multicultural and young, with coffee shops, small restaurants and the lakes nearby.', tags: ['Local favourite', 'Food'] },
    { name: 'Christianshavn', aliases: ['Christiania'], blurb: 'Canals, houseboats and the free town of Christiania, with harbour swimming in summer.', tags: ['Laid-back', 'Local favourite', 'Outdoors'] },
  ],
  edinburgh: [
    { name: 'Old Town', aliases: ['Royal Mile', 'Grassmarket'], blurb: 'The castle, the Royal Mile and medieval closes, with pubs in the Grassmarket. Atmospheric and busy.', tags: ['Historic', 'First visit', 'Nightlife'] },
    { name: 'New Town', aliases: ['Stockbridge', 'Princes Street'], blurb: 'Elegant Georgian streets with shopping, cocktail bars and Stockbridge\'s Sunday market.', tags: ['Shopping', 'Food', 'Upscale'] },
    { name: 'Leith', aliases: ['The Shore'], blurb: 'The old port, now known for seafood restaurants, whisky bars and the Royal Yacht Britannia.', tags: ['Food', 'Local favourite'] },
  ],
  'cape town': [
    { name: 'City Bowl', aliases: ['Bo-Kaap', 'Gardens', 'City Centre', 'Bree Street'], blurb: 'The colourful Bo-Kaap, Bree Street restaurants and the cable car to Table Mountain.', tags: ['Food', 'Culture', 'First visit'] },
    { name: 'V&A Waterfront', aliases: ['Waterfront', 'De Waterkant'], blurb: 'Harbour shops, restaurants and the boats to Robben Island. Polished, safe and easy.', tags: ['Shopping', 'Family', 'Food'] },
    { name: 'Camps Bay', aliases: ['Clifton', 'Sea Point'], blurb: 'White-sand beaches under the Twelve Apostles, with sunset bars and the Sea Point promenade.', tags: ['Beach', 'Views', 'Upscale'] },
  ],
  porto: [
    { name: 'Ribeira', aliases: ['Baixa', 'Sé'], blurb: 'The riverfront old town of tiled houses and the Dom Luís bridge, with cafés by the water.', tags: ['Historic', 'Views', 'First visit'] },
    { name: 'Vila Nova de Gaia', aliases: ['Gaia'], blurb: 'Across the river: port wine cellars, tastings and the best view back over Porto.', tags: ['Food', 'Views'] },
    { name: 'Cedofeita', aliases: ['Miguel Bombarda', 'Boavista'], blurb: 'Galleries, concept stores and brunch spots in the arty quarter around Rua Miguel Bombarda.', tags: ['Shopping', 'Local favourite'] },
  ],
  chicago: [
    { name: 'The Loop', aliases: ['Loop', 'Millennium Park', 'Downtown'], blurb: 'Skyscrapers, the Bean, the Art Institute and architecture boat tours on the river.', tags: ['First visit', 'Culture', 'Views'] },
    { name: 'River North', aliases: ['Magnificent Mile', 'Streeterville'], blurb: 'Restaurants, galleries and nightlife next to the Magnificent Mile\'s shops.', tags: ['Food', 'Nightlife', 'Shopping'] },
    { name: 'Wicker Park', aliases: ['Bucktown', 'Logan Square'], blurb: 'Indie shops, music venues, cocktail bars and good brunch. Chicago\'s creative side.', tags: ['Nightlife', 'Local favourite', 'Food'] },
    { name: 'Lincoln Park', aliases: ['Old Town'], blurb: 'A big lakefront park with a free zoo, beaches and comedy clubs nearby. Leafy and relaxed.', tags: ['Outdoors', 'Family', 'Laid-back'] },
  ],
  'los angeles': [
    { name: 'Santa Monica', aliases: ['Venice', 'Venice Beach'], blurb: 'The pier, the beach path and Venice\'s boardwalk and canals. Sunny and easy without much driving.', tags: ['Beach', 'Outdoors', 'Lively'] },
    { name: 'Hollywood', aliases: ['West Hollywood', 'Los Feliz'], blurb: 'The Walk of Fame, the Hollywood sign hikes and Sunset Strip nightlife.', tags: ['Nightlife', 'First visit'] },
    { name: 'Downtown LA', aliases: ['Downtown', 'Arts District', 'Little Tokyo'], blurb: 'The Broad, Grand Central Market, the Arts District and rooftop bars.', tags: ['Culture', 'Food', 'Nightlife'] },
    { name: 'Silver Lake', aliases: ['Echo Park'], blurb: 'Hip and hilly, with coffee shops, vintage stores, the reservoir walk and small music venues.', tags: ['Local favourite', 'Food'] },
  ],
  'buenos aires': [
    { name: 'Palermo', aliases: ['Palermo Soho', 'Palermo Hollywood'], blurb: 'Leafy streets of restaurants, bars, boutiques and parks. The easiest base for food and nightlife.', tags: ['Food', 'Nightlife', 'Shopping'] },
    { name: 'San Telmo', blurb: 'Cobbled streets, antique shops, the Sunday market and tango in the squares.', tags: ['Historic', 'Culture', 'Local favourite'] },
    { name: 'Recoleta', blurb: 'Grand French-style buildings, the famous cemetery and art museums. Elegant and calm.', tags: ['Culture', 'Upscale', 'Quiet'] },
  ],
  istanbul: [
    { name: 'Sultanahmet', aliases: ['Fatih', 'Old City'], blurb: 'Hagia Sophia, the Blue Mosque, Topkapı Palace and the Grand Bazaar, all within walking distance.', tags: ['Historic', 'First visit', 'Culture'] },
    { name: 'Beyoğlu', aliases: ['Taksim', 'Galata', 'Karaköy', 'Cihangir'], blurb: 'İstiklal Avenue, the Galata Tower, rooftop bars and cafés. Lively day and night.', tags: ['Nightlife', 'Food', 'Lively'] },
    { name: 'Kadıköy', aliases: ['Moda'], blurb: 'On the Asian side by ferry: a big food market, bars and a relaxed seaside promenade.', tags: ['Food', 'Local favourite', 'Laid-back'] },
  ],
  seoul: [
    { name: 'Myeongdong', aliases: ['Jung-gu', 'Namsan'], blurb: 'Skincare shops, street food stalls and the cable car up Namsan. Central and busy.', tags: ['Shopping', 'Food', 'First visit'] },
    { name: 'Hongdae', aliases: ['Mapo', 'Yeonnam'], blurb: 'The university area: buskers, clubs, cafés and cheap eats. Young and lively.', tags: ['Nightlife', 'Lively', 'Food'] },
    { name: 'Insadong & Bukchon', aliases: ['Insadong', 'Bukchon', 'Jongno'], blurb: 'Traditional hanok houses, teahouses and craft shops near the palaces.', tags: ['Historic', 'Culture', 'Walkable'] },
    { name: 'Gangnam', aliases: ['Apgujeong', 'Sinsa'], blurb: 'Glossy shopping, K-pop agencies and upscale restaurants south of the river.', tags: ['Shopping', 'Upscale', 'Nightlife'] },
  ],
};
