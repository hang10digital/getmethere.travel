/**
 * The short facts a country page leads with, for every country travellers have cities in: the capital, what
 * you'll hear spoken (and how far English gets you), the best months to go with the reason, and one line on
 * what the country is like. Hand-written from encyclopaedic sources in December 2026; things that don't change
 * year to year (no prices, no entry rules: those come from entry-check.ts and the live advisory feed).
 *
 * `best` is months, 1 = January. Where a country is big enough that seasons differ by region, `why` says so.
 */
export type CountryFacts = {
  capital: string;
  /** Main languages, then a word on English, e.g. "Japanese · English on signs, less in conversation". */
  language: string;
  best: number[];
  why: string;
  blurb: string;
};

const f = (capital: string, language: string, best: number[], why: string, blurb: string): CountryFacts => ({ capital, language, best, why, blurb });

export const COUNTRY_FACTS: Record<string, CountryFacts> = {
  AL: f('Tirana', 'Albanian · English among younger people', [5, 6, 9], 'Warm sea and quiet beaches before and after the August crowds.', 'Mountains, Ottoman towns and a Riviera of clear water, still far less busy than its neighbours.'),
  AQ: f('None', 'English on expedition ships', [12, 1, 2], 'The only season ships sail: the southern summer, with near-endless daylight.', 'Ice, penguins and the wildest landscapes on earth, reached by expedition ship from South America.'),
  AG: f('St. John’s', 'English', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'A Caribbean pair of islands said to have a beach for every day of the year, plus English Harbour’s sailing history.'),
  AR: f('Buenos Aires', 'Spanish · English in tourist areas', [3, 4, 10, 11], 'Mild autumn and spring in Buenos Aires and wine country; Patagonia is best Nov–Mar.', 'Tango and steak in Buenos Aires, Malbec in Mendoza, Iguazú Falls and the glaciers and peaks of Patagonia.'),
  AM: f('Yerevan', 'Armenian, Russian · some English in Yerevan', [5, 6, 9, 10], 'Warm days without the high-summer heat.', 'Ancient monasteries on mountain ledges, a lively café capital and views of Mount Ararat.'),
  AW: f('Oranjestad', 'Dutch, Papiamento · English everywhere', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'Dry and sunny all year, and south of the usual hurricane track.', 'A dry, breezy Caribbean island of white beaches and calm water, easy for first-timers.'),
  AU: f('Canberra', 'English', [3, 4, 5, 9, 10, 11], 'Autumn and spring suit the south; the tropical north is best in its dry season, May–Oct.', 'A continent of a country: Sydney’s harbour, the Great Barrier Reef, the Outback and Uluru, and wine regions near every city.'),
  AT: f('Vienna', 'German · English widely spoken', [5, 6, 9, 12, 1, 2], 'Late spring and early autumn for cities and lakes; December for Christmas markets; winter for skiing.', 'Imperial Vienna, Salzburg’s music, Alpine lakes and some of Europe’s best skiing.'),
  AZ: f('Baku', 'Azerbaijani, Russian · some English in Baku', [4, 5, 6, 9, 10], 'Spring and autumn are warm without summer’s heat.', 'A Caspian capital of medieval walls and glass towers, with mud volcanoes and mountain villages nearby.'),
  BS: f('Nassau', 'English', [12, 1, 2, 3, 4], 'The dry, mild season, before the summer heat and hurricane months.', 'Seven hundred islands and cays of shallow turquoise water, a short flight from Florida.'),
  BB: f('Bridgetown', 'English', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'Calm west-coast beaches, Atlantic surf on the east, rum distilleries and cricket.'),
  BE: f('Brussels', 'Dutch, French, German · English widely spoken', [4, 5, 6, 9], 'Mild weather for walking the old towns; December brings Christmas markets.', 'Medieval Bruges and Ghent, Brussels’ grand squares, and a serious country for beer, chocolate and frites.'),
  BZ: f('Belmopan', 'English, Spanish, Kriol', [12, 1, 2, 3, 4], 'The dry season, best for diving and ruins.', 'The Western Hemisphere’s longest barrier reef, the Blue Hole, Maya ruins and jungle lodges.'),
  BM: f('Hamilton', 'English', [5, 6, 7, 8, 9, 10], 'Warm enough to swim; winters are mild but too cool for the beach for most.', 'Pink-sand beaches, pastel towns and a very British island a short flight from the US East Coast.'),
  BT: f('Thimphu', 'Dzongkha · English widely used', [3, 4, 5, 10, 11], 'Clear spring and autumn skies for the Himalaya and the big festivals.', 'A Himalayan kingdom of fortress monasteries and prayer flags, where tourism is kept small on purpose.'),
  BO: f('La Paz (government), Sucre (constitutional)', 'Spanish, Quechua, Aymara · little English', [5, 6, 7, 8, 9, 10], 'The dry season: clear skies for the altiplano and the salt flats.', 'The Uyuni salt flats, Lake Titicaca and La Paz’s cable cars, at breathtaking altitude.'),
  BA: f('Sarajevo', 'Bosnian, Serbian, Croatian · English among younger people', [5, 6, 9, 10], 'Warm days and fewer people than midsummer.', 'Sarajevo’s mix of mosques, churches and coffee houses, and Mostar’s famous old bridge.'),
  BW: f('Gaborone', 'English, Setswana', [5, 6, 7, 8, 9, 10], 'The dry season, when animals gather at the water.', 'The Okavango Delta, Chobe’s elephants and the Kalahari: low-numbers, high-quality safari.'),
  BR: f('Brasília', 'Portuguese · little English outside hotels', [4, 5, 6, 9, 10], 'Between the summer rains and heat; Carnival (Feb or Mar) is its own reason to go.', 'Rio’s beaches and Carnival, the Amazon, Iguaçu Falls and a long coast of beach towns.'),
  BG: f('Sofia', 'Bulgarian · English among younger people', [5, 6, 9], 'Warm and green for the mountains; the Black Sea is best Jun–Sep.', 'Painted monasteries, Roman ruins in Plovdiv, mountain hiking and an inexpensive Black Sea coast.'),
  KH: f('Phnom Penh', 'Khmer · English in tourist areas', [11, 12, 1, 2], 'The cool, dry season, best for Angkor.', 'The temples of Angkor, riverside Phnom Penh and quiet southern islands.'),
  CA: f('Ottawa', 'English, French (Quebec)', [6, 7, 8, 9], 'Summer for the Rockies, lakes and coast; September for autumn colour; winter for skiing.', 'The Rockies and Banff, Vancouver and Montreal, Quebec’s old town and huge, empty wilderness.'),
  CV: f('Praia', 'Portuguese, Cape Verdean Creole', [11, 12, 1, 2, 3, 4, 5, 6], 'Dry and warm through the winter, with steady trade winds for kitesurfing.', 'Atlantic islands off West Africa: beaches on Sal, volcano hikes on Fogo and morna music everywhere.'),
  KY: f('George Town', 'English', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'Seven Mile Beach, Stingray City and some of the Caribbean’s clearest diving.'),
  CL: f('Santiago', 'Spanish · English in tourist areas', [11, 12, 1, 2, 3], 'Summer for Patagonia and the south; the Atacama is good all year.', 'A ribbon of a country from the Atacama desert to Patagonia’s Torres del Paine, with wine valleys in between.'),
  CN: f('Beijing', 'Mandarin (and Cantonese in the south) · little English', [4, 5, 9, 10], 'Mild spring and autumn; avoid the national holiday weeks in early May and early October.', 'The Great Wall, Beijing’s palaces, Xi’an’s warriors, Shanghai’s skyline and the karst hills of Guilin.'),
  CO: f('Bogotá', 'Spanish · English in tourist areas', [12, 1, 2, 3, 7, 8], 'The drier months; the climate depends more on altitude than season.', 'Caribbean Cartagena, Medellín’s spring weather, coffee country and the Andes.'),
  CK: f('Avarua', 'English, Cook Islands Māori', [5, 6, 7, 8, 9, 10], 'The drier, cooler season.', 'South Pacific lagoons, Rarotonga’s mountains and Aitutaki’s famously blue water.'),
  CR: f('San José', 'Spanish · English in tourist areas', [12, 1, 2, 3, 4], 'The dry season on the Pacific side; the Caribbean coast is often driest Sep–Oct.', 'Cloud forest, volcanoes, wildlife and two coasts of surf beaches in a small, easy country.'),
  HR: f('Zagreb', 'Croatian · English widely spoken', [5, 6, 9, 10], 'Warm sea without the peak-summer crowds.', 'Dubrovnik’s walls, Split’s Roman palace, island-hopping on the Adriatic and the lakes of Plitvice.'),
  CU: f('Havana', 'Spanish · little English', [11, 12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'Havana’s old streets and music, tobacco valleys in Viñales and colonial Trinidad.'),
  CY: f('Nicosia', 'Greek, Turkish · English widely spoken', [4, 5, 6, 9, 10], 'Warm sea and hiking weather without midsummer heat.', 'A sunny island of beaches, Roman mosaics and Troodos mountain villages.'),
  CZ: f('Prague', 'Czech · English in Prague', [4, 5, 6, 9, 12], 'Mild weather for walking; December for Christmas markets.', 'Prague’s old town and castle, spa towns and Český Krumlov, and very good beer.'),
  CI: f('Yamoussoukro', 'French', [11, 12, 1, 2], 'The main dry season.', 'Abidjan’s lagoon city, beaches at Assinie and Grand-Bassam’s colonial old town.'),
  DK: f('Copenhagen', 'Danish · English widely spoken', [5, 6, 7, 8, 9], 'Long, mild days; summer evenings stay light very late.', 'Copenhagen’s canals and design, cycling everywhere, castles and windswept beaches.'),
  DM: f('Roseau', 'English, Creole', [1, 2, 3, 4, 5], 'The drier months, best for hiking.', 'The Caribbean’s nature island: rainforest, hot springs, the Boiling Lake and whale watching.'),
  DO: f('Santo Domingo', 'Spanish · English in resorts', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'Punta Cana’s beaches, the Americas’ oldest colonial city and humpback whales in Samaná.'),
  EC: f('Quito', 'Spanish · English in tourist areas', [6, 7, 8, 9, 12, 1], 'The dry months in the Andes; the Galápagos is good all year.', 'The Galápagos Islands, Quito’s old town, Andean volcanoes and the Amazon.'),
  EG: f('Cairo', 'Arabic · English in tourist areas', [10, 11, 12, 1, 2, 3, 4], 'The cooler months; summer is very hot, especially in the south.', 'The Pyramids, Luxor’s temples, cruises on the Nile and Red Sea diving.'),
  SV: f('San Salvador', 'Spanish · little English', [11, 12, 1, 2, 3, 4], 'The dry season.', 'Pacific surf breaks, volcanoes and the colonial towns of the Ruta de las Flores.'),
  EE: f('Tallinn', 'Estonian · English widely spoken', [5, 6, 7, 8, 9], 'Long, mild days; December for Tallinn’s Christmas market.', 'Tallinn’s medieval old town, bogs and forests, and a very digital little country.'),
  ET: f('Addis Ababa', 'Amharic · English in hotels', [10, 11, 12, 1, 2, 3], 'The dry season, after the rains turn the highlands green.', 'Lalibela’s rock-cut churches, the Simien Mountains and its own calendar and coffee culture.'),
  FO: f('Tórshavn', 'Faroese, Danish · English widely spoken', [5, 6, 7, 8], 'The mildest, lightest months; weather changes fast all year.', 'Sheer sea cliffs, grass-roofed villages and waterfalls straight into the North Atlantic.'),
  FJ: f('Suva', 'English, Fijian, Fiji Hindi', [5, 6, 7, 8, 9, 10], 'The drier, cooler season.', 'Hundreds of islands of reef, palm-fringed beaches and famously warm welcomes.'),
  FI: f('Helsinki', 'Finnish, Swedish · English widely spoken', [6, 7, 8, 12, 1, 2, 3], 'Summer for the midnight sun and lakes; winter for Lapland snow and northern lights.', 'Helsinki’s design, thousands of lakes, saunas and Lapland’s snow and northern lights.'),
  FR: f('Paris', 'French · English in tourist areas', [4, 5, 6, 9, 10], 'Spring and early autumn; August is hot and busy on the coast.', 'Paris, the Riviera, Provence, wine regions and the Alps: the most visited country in the world.'),
  PF: f('Papeete', 'French, Tahitian · English in resorts', [5, 6, 7, 8, 9, 10], 'The drier, cooler season.', 'Tahiti, Bora Bora and Moorea: overwater bungalows on blue lagoons.'),
  GE: f('Tbilisi', 'Georgian · Russian and some English', [5, 6, 9, 10], 'Warm days, with the grape harvest in September and October.', 'Tbilisi’s old town and sulphur baths, the high Caucasus and one of the oldest wine cultures on earth.'),
  DE: f('Berlin', 'German · English widely spoken', [5, 6, 7, 8, 9, 12], 'Late spring to early autumn; December for the Christmas markets.', 'Berlin’s history and nightlife, Bavaria’s castles and Alps, the Rhine and Christmas markets.'),
  GH: f('Accra', 'English', [11, 12, 1, 2, 3], 'The dry season.', 'Accra’s energy, the coastal castles of Cape Coast and a warm welcome.'),
  GR: f('Athens', 'Greek · English widely spoken', [5, 6, 9, 10], 'Warm sea and fewer crowds than July and August.', 'The Acropolis, island-hopping in the Aegean, Crete and mainland mountain monasteries.'),
  GT: f('Guatemala City', 'Spanish, Mayan languages · little English', [11, 12, 1, 2, 3, 4], 'The dry season.', 'Colonial Antigua, Lake Atitlán’s volcanoes and the Maya city of Tikal.'),
  HN: f('Tegucigalpa', 'Spanish · English on the Bay Islands', [2, 3, 4, 5], 'The drier months, best for diving.', 'The Bay Islands’ cheap diving, the Maya ruins of Copán and cloud forest.'),
  HK: f('', 'Cantonese, English', [10, 11, 12], 'Clear, dry autumn days; summer is hot, humid and the typhoon season.', 'A skyline on the harbour, dim sum, night markets and green hiking trails minutes from the city.'),
  HU: f('Budapest', 'Hungarian · English in Budapest', [4, 5, 6, 9, 10, 12], 'Mild weather for the city and the baths; December for Christmas markets.', 'Budapest’s thermal baths and Danube views, Lake Balaton and Tokaj wine country.'),
  IS: f('Reykjavík', 'Icelandic · English widely spoken', [6, 7, 8, 9], 'Summer for open roads and midnight sun; Oct–Mar for the northern lights.', 'Waterfalls, glaciers, black-sand beaches and hot springs, mostly along one ring road.'),
  IN: f('New Delhi', 'Hindi, English and many regional languages', [10, 11, 12, 1, 2, 3], 'The cooler, dry months; the monsoon runs roughly June to September.', 'The Taj Mahal, Rajasthan’s forts, Kerala’s backwaters, Goa’s beaches and food that changes every few hundred miles.'),
  ID: f('Jakarta', 'Indonesian · English in Bali and tourist areas', [4, 5, 6, 7, 8, 9, 10], 'The dry season for Bali and Java.', 'Bali’s temples and rice terraces, Komodo dragons, volcanoes and thousands of islands.'),
  IE: f('Dublin', 'English, Irish', [5, 6, 7, 8, 9], 'The longest, mildest days; expect rain any time.', 'Dublin’s pubs, the Wild Atlantic Way, the Cliffs of Moher and green, rolling countryside.'),
  IT: f('Rome', 'Italian · English in tourist areas', [4, 5, 6, 9, 10], 'Spring and early autumn; August is hot and many locals are on holiday.', 'Rome, Florence and Venice, the Amalfi Coast, Tuscany and some of the world’s best food.'),
  JM: f('Kingston', 'English, Jamaican Patois', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'Beaches at Negril and Montego Bay, waterfalls, Blue Mountain coffee and reggae.'),
  JP: f('Tokyo', 'Japanese · English on signs, less in conversation', [3, 4, 5, 10, 11], 'Spring blossom and autumn colour; summer is hot and humid.', 'Tokyo, Kyoto’s temples, hot-spring towns, snow in Hokkaido and food worth the trip on its own.'),
  JO: f('Amman', 'Arabic · English in tourist areas', [3, 4, 5, 9, 10, 11], 'Warm days and cool nights in Petra and Wadi Rum.', 'Petra, the desert of Wadi Rum, floating in the Dead Sea and Roman Jerash.'),
  KZ: f('Astana', 'Kazakh, Russian · little English', [5, 6, 9], 'Mild weather for the mountains near Almaty.', 'Almaty’s mountains and lakes, Astana’s futuristic skyline and endless steppe.'),
  KE: f('Nairobi', 'English, Swahili', [7, 8, 9, 10, 1, 2], 'The dry seasons; the great migration reaches the Maasai Mara Jul–Oct.', 'Safari in the Maasai Mara and Amboseli, under Kilimanjaro, plus Indian Ocean beaches.'),
  LA: f('Vientiane', 'Lao · English in tourist areas', [11, 12, 1, 2], 'The cool, dry season.', 'Luang Prabang’s temples and monks, the Mekong and karst country around Vang Vieng.'),
  LV: f('Riga', 'Latvian · English and Russian widely spoken', [5, 6, 7, 8, 9], 'Long, mild days.', 'Riga’s art nouveau and old town, forests, and a long, empty Baltic coast.'),
  LT: f('Vilnius', 'Lithuanian · English widely spoken', [5, 6, 7, 8, 9], 'Long, mild days.', 'Vilnius’ baroque old town, castles and the Curonian Spit’s dunes.'),
  MG: f('Antananarivo', 'Malagasy, French', [4, 5, 9, 10, 11], 'The dry season, before and after the coolest months.', 'Lemurs, baobabs and wildlife found nowhere else, on a huge island off Africa.'),
  MY: f('Kuala Lumpur', 'Malay · English widely spoken', [3, 4, 5, 6, 7, 8, 9], 'Drier on the west coast and Borneo; the east coast’s islands close for the monsoon around Nov–Feb.', 'Kuala Lumpur’s towers and street food, Penang, tea hills, islands and the Borneo rainforest.'),
  MV: f('Malé', 'Dhivehi · English in resorts', [12, 1, 2, 3, 4], 'The dry season, with the calmest seas.', 'One island, one resort: overwater villas, house reefs, manta rays and whale sharks.'),
  MT: f('Valletta', 'Maltese, English', [4, 5, 6, 9, 10], 'Warm sea and sightseeing weather without midsummer heat.', 'A tiny island country of knights’ fortresses, prehistoric temples and swimming in clear coves.'),
  MU: f('Port Louis', 'English, French, Mauritian Creole', [5, 6, 7, 8, 9, 10, 11], 'The cooler, drier months.', 'Lagoon beaches, mountains and a mix of Indian, African, French and Chinese cultures.'),
  MX: f('Mexico City', 'Spanish · English in resort areas', [11, 12, 1, 2, 3, 4], 'The dry season; the coasts are hot and humid in summer, with hurricanes possible Jun–Nov.', 'Mexico City, Oaxaca’s food, Maya ruins and cenotes in the Yucatán, and two coasts of beaches.'),
  ME: f('Podgorica', 'Montenegrin · English in tourist areas', [5, 6, 9, 10], 'Warm sea and fewer crowds than midsummer.', 'The Bay of Kotor’s fjord-like mountains, walled old towns and Durmitor’s peaks.'),
  MA: f('Rabat', 'Arabic, Tamazight, French · English in tourist areas', [3, 4, 5, 10, 11], 'Spring and autumn; summer inland is very hot, and desert nights are cold in winter.', 'Marrakech’s souks, Fes’ medina, the Atlas Mountains, Sahara dunes and blue Chefchaouen.'),
  MZ: f('Maputo', 'Portuguese · English in resorts', [5, 6, 7, 8, 9, 10, 11], 'The dry season.', 'Indian Ocean islands, coral diving and whale sharks along a long, quiet coast.'),
  NA: f('Windhoek', 'English, Afrikaans, German', [5, 6, 7, 8, 9, 10], 'The dry season, best for Etosha’s wildlife.', 'Red dunes at Sossusvlei, the Skeleton Coast and self-drive safari in Etosha.'),
  NP: f('Kathmandu', 'Nepali · English in tourist areas', [3, 4, 5, 10, 11], 'Clear mountain views after the monsoon, and spring rhododendrons.', 'Himalayan treks to Everest and Annapurna, Kathmandu’s temples and wildlife in Chitwan.'),
  NL: f('Amsterdam', 'Dutch · English widely spoken', [4, 5, 6, 9], 'Spring for the tulips (mid-April peak); mild summers.', 'Amsterdam’s canals and museums, cycling everywhere, windmills and tulip fields.'),
  NC: f('Nouméa', 'French', [9, 10, 11, 12], 'Warm and dry, between the cool season and the cyclone months.', 'One of the world’s largest lagoons, French food and Kanak culture in the South Pacific.'),
  NZ: f('Wellington', 'English, Māori', [11, 12, 1, 2, 3, 4], 'Summer and autumn for hiking and road trips; Jun–Sep for skiing.', 'Fiords, glaciers, volcanoes and great walks, with Queenstown’s adventure sports.'),
  NI: f('Managua', 'Spanish · little English', [12, 1, 2, 3, 4], 'The dry season.', 'Colonial Granada and León, volcanoes, and Pacific surf beaches.'),
  NG: f('Abuja', 'English', [11, 12, 1, 2], 'The dry season.', 'Lagos’ music, art and food scene, and the largest city in Africa.'),
  NO: f('Oslo', 'Norwegian · English widely spoken', [6, 7, 8, 12, 1, 2, 3], 'Summer for the fjords and midnight sun; winter for the northern lights in the Arctic.', 'Fjords, mountain railways, the Lofoten Islands and northern lights above the Arctic Circle.'),
  OM: f('Muscat', 'Arabic · English widely spoken', [10, 11, 12, 1, 2, 3], 'The cooler months; summer is extremely hot.', 'Desert dunes, wadis, mountain villages and forts, and a calm, traditional capital.'),
  PA: f('Panama City', 'Spanish · English in tourist areas', [12, 1, 2, 3, 4], 'The dry season.', 'The Panama Canal, a modern capital, the San Blas islands and Bocas del Toro.'),
  PE: f('Lima', 'Spanish, Quechua · English in tourist areas', [5, 6, 7, 8, 9], 'The dry season in the Andes, best for Machu Picchu and the Inca Trail.', 'Machu Picchu and the Sacred Valley, Lima’s food scene, Lake Titicaca and the Amazon.'),
  PH: f('Manila', 'Filipino, English', [12, 1, 2, 3, 4, 5], 'The dry season, before the typhoon months.', 'Seven thousand islands: Palawan’s lagoons, Boracay’s beach, rice terraces and diving.'),
  PL: f('Warsaw', 'Polish · English among younger people', [5, 6, 7, 8, 9, 12], 'Late spring to early autumn; December for Kraków’s Christmas market.', 'Kraków’s old town, rebuilt Warsaw, the Tatra mountains and some of Europe’s best-value city breaks.'),
  PT: f('Lisbon', 'Portuguese · English widely spoken', [4, 5, 6, 9, 10], 'Spring and early autumn; summer is busy on the Algarve.', 'Lisbon and Porto, the Algarve’s cliffs and beaches, Douro wine country and the islands of Madeira and the Azores.'),
  PR: f('San Juan', 'Spanish, English', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'Old San Juan’s colours, El Yunque rainforest and bioluminescent bays, with no passport needed from the US.'),
  QA: f('Doha', 'Arabic · English widely spoken', [11, 12, 1, 2, 3], 'The cooler months; summer is extremely hot.', 'Doha’s museums and souq, desert dunes and an easy stopover between continents.'),
  RO: f('Bucharest', 'Romanian · English among younger people', [5, 6, 9], 'Warm, green months for the mountains and villages.', 'Transylvania’s castles and Saxon towns, painted monasteries and the Carpathians.'),
  RW: f('Kigali', 'Kinyarwanda, English, French', [6, 7, 8, 9, 12, 1, 2], 'The dry seasons, best for gorilla treks.', 'Mountain gorillas in Volcanoes National Park, chimps in Nyungwe and a tidy, hilly capital.'),
  LC: f('Castries', 'English, Kwéyòl', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'The Piton peaks above the sea, rainforest and a favourite for honeymoons.'),
  WS: f('Apia', 'Samoan, English', [5, 6, 7, 8, 9, 10], 'The drier season.', 'Traditional villages, the To Sua ocean trench and quiet, uncrowded beaches.'),
  SA: f('Riyadh', 'Arabic · English widely spoken', [11, 12, 1, 2, 3], 'The cooler months; summer is extremely hot.', 'AlUla’s ancient tombs and desert, Jeddah’s old town and Red Sea reefs, newly open to tourists.'),
  SN: f('Dakar', 'French, Wolof', [11, 12, 1, 2, 3, 4, 5], 'The dry season.', 'Dakar’s music and surf, the island of Gorée and the Sine-Saloum delta.'),
  RS: f('Belgrade', 'Serbian · English among younger people', [5, 6, 9, 10], 'Warm days without midsummer heat.', 'Belgrade’s nightlife on the rivers, monasteries and the mountains of Zlatibor and Tara.'),
  SC: f('Victoria', 'Seychellois Creole, English, French', [4, 5, 10, 11], 'The calm months between the trade-wind seasons.', 'Granite boulders on white beaches, giant tortoises and some of the world’s most beautiful islands.'),
  SG: f('Singapore', 'English, Malay, Mandarin, Tamil', [2, 3, 4, 5, 6, 7, 8, 9], 'Hot and humid all year; Feb–Apr is often drier and sunnier.', 'A garden city-state of hawker food, futuristic architecture and easy hops across Southeast Asia.'),
  SK: f('Bratislava', 'Slovak · English among younger people', [5, 6, 9], 'Warm, green months for hiking the Tatras.', 'A compact capital on the Danube, castles and the High Tatras.'),
  SI: f('Ljubljana', 'Slovene · English widely spoken', [5, 6, 9], 'Warm days for the lakes and mountains, fewer people than midsummer.', 'Lake Bled, the Julian Alps, caves and a small, green capital.'),
  ZA: f('Pretoria (executive), Cape Town (legislative), Bloemfontein (judicial)', 'English, Afrikaans, Zulu, Xhosa and others', [3, 4, 5, 9, 10, 11], 'Spring and autumn for Cape Town and the Winelands; May–Sep is the dry season for safari.', 'Cape Town and Table Mountain, the Winelands, the Garden Route and safari in Kruger.'),
  KR: f('Seoul', 'Korean · English on signs and transit', [4, 5, 9, 10, 11], 'Spring blossom and autumn colour; summer is hot and rainy, winter cold.', 'Seoul’s palaces, food and late nights, Busan’s beaches, temples and Jeju island.'),
  ES: f('Madrid', 'Spanish, Catalan, Basque, Galician · English in tourist areas', [4, 5, 6, 9, 10], 'Spring and autumn; July and August are very hot inland.', 'Barcelona and Madrid, Andalucía’s Moorish palaces, the islands and late-night tapas.'),
  LK: f('Sri Jayawardenepura Kotte (official), Colombo (largest city)', 'Sinhala, Tamil · English widely spoken', [12, 1, 2, 3, 4], 'The dry season on the west and south coasts; the east coast is best May–Sep.', 'Ancient cities, tea country by train, leopards in Yala and long beaches.'),
  SE: f('Stockholm', 'Swedish · English widely spoken', [5, 6, 7, 8, 9], 'Long summer days and the archipelago; winter for Lapland’s snow and northern lights.', 'Stockholm on its islands, the archipelago, forests and lakes, and Arctic Lapland.'),
  CH: f('Bern', 'German, French, Italian, Romansh · English widely spoken', [6, 7, 8, 9, 12, 1, 2, 3], 'Summer for hiking and lakes; Dec–Mar for skiing.', 'The Alps and the Matterhorn, mountain railways, lakes and spotless cities.'),
  TW: f('Taipei', 'Mandarin · English on signs and transit', [3, 4, 5, 10, 11], 'Spring and autumn; summer is hot with typhoons possible.', 'Taipei’s night markets, Taroko Gorge, tea hills and high mountains on an easy island.'),
  TZ: f('Dodoma', 'Swahili, English', [6, 7, 8, 9, 10, 1, 2], 'The dry seasons; the migration is in the Serengeti most of the year.', 'Safari in the Serengeti and Ngorongoro, Kilimanjaro and Zanzibar’s spice-island beaches.'),
  TH: f('Bangkok', 'Thai · English in tourist areas', [11, 12, 1, 2, 3], 'The cool, dry season for most of the country; the Gulf islands are drier Feb–Aug.', 'Bangkok’s temples and street food, Chiang Mai’s mountains and islands on two seas.'),
  TN: f('Tunis', 'Arabic, French', [4, 5, 6, 9, 10], 'Warm and dry, without midsummer heat.', 'Carthage’s ruins, blue-and-white Sidi Bou Said, Saharan oases and Mediterranean beaches.'),
  TR: f('Ankara', 'Turkish · English in tourist areas', [4, 5, 6, 9, 10], 'Spring and autumn; summer is hot inland and busy on the coast.', 'Istanbul, Cappadocia’s balloons and cave hotels, ancient Ephesus and the Turquoise Coast.'),
  TC: f('Cockburn Town', 'English', [12, 1, 2, 3, 4], 'The dry season, outside the hurricane months.', 'Grace Bay’s white sand and some of the clearest water in the Caribbean.'),
  UG: f('Kampala', 'English, Swahili, Luganda', [6, 7, 8, 9, 12, 1, 2], 'The dry seasons, best for gorilla treks.', 'Mountain gorillas in Bwindi, the source of the Nile and savannah parks.'),
  AE: f('Abu Dhabi', 'Arabic · English everywhere', [11, 12, 1, 2, 3], 'The cooler months; summer is extremely hot.', 'Dubai’s towers and beaches, Abu Dhabi’s mosque and museums, and desert camps.'),
  GB: f('London', 'English', [5, 6, 7, 8, 9], 'The longest, mildest days; expect rain any time.', 'London, Edinburgh and the Highlands, the Cotswolds, castles, pubs and a lot of history in a small space.'),
  US: f('Washington, D.C.', 'English · Spanish widely spoken', [4, 5, 6, 9, 10], 'Spring and autumn suit most of the country; it’s big enough to have a good season somewhere all year.', 'National parks, big cities, road trips and two oceans, with a different country in every region.'),
  UY: f('Montevideo', 'Spanish · English in tourist areas', [12, 1, 2, 3], 'Summer on the beaches; spring and autumn for Montevideo and wine country.', 'Colonia’s old town, Montevideo’s waterfront, wineries and Punta del Este’s beaches.'),
  UZ: f('Tashkent', 'Uzbek, Russian · little English', [4, 5, 9, 10], 'Spring and autumn; summer is very hot.', 'The Silk Road cities of Samarkand, Bukhara and Khiva, with blue-tiled domes and madrasas.'),
  VU: f('Port Vila', 'Bislama, English, French', [5, 6, 7, 8, 9, 10], 'The cooler, drier season.', 'A live volcano you can stand above on Tanna, blue holes and South Pacific diving.'),
  VN: f('Hanoi', 'Vietnamese · English in tourist areas', [2, 3, 4, 10, 11], 'Spring and autumn suit the whole country; the centre has heavy rain Oct–Dec.', 'Ha Long Bay, Hanoi and Hoi An’s old towns, Ho Chi Minh City’s energy and some of the world’s best street food.'),
  ZM: f('Lusaka', 'English', [5, 6, 7, 8, 9, 10], 'The dry season, best for safari and Victoria Falls views.', 'Victoria Falls, walking safaris in South Luangwa and canoeing the Zambezi.'),
  ZW: f('Harare', 'English, Shona, Ndebele', [5, 6, 7, 8, 9, 10], 'The dry season, best for safari.', 'Victoria Falls, Hwange’s elephants and the ruins of Great Zimbabwe.'),
};

export const factsFor = (code: string): CountryFacts | undefined => COUNTRY_FACTS[code.toUpperCase()];

/**
 * Capitals for the countries without a written facts entry yet (every country is listed on World → Countries,
 * Mark 2026-12-17). From Wikidata (P36, capital, current statements only) in December 2026, with the few
 * split or disputed capitals spelled out by hand. When a country gets its full COUNTRY_FACTS line in the weekly
 * write-up slot, drop it from here.
 */
const CAPITALS: Record<string, string> = Object.fromEntries(
  `DZ Algiers|AO Luanda|BJ Porto-Novo (official), Cotonou (seat of government)|BF Ouagadougou|BI Gitega|CM Yaoundé|CF Bangui|TD N’Djamena|KM Moroni|CG Brazzaville|CD Kinshasa|DJ Djibouti|GQ Malabo|ER Asmara|SZ Mbabane (administrative), Lobamba (royal and legislative)|GA Libreville|GM Banjul|GN Conakry|GW Bissau|LS Maseru|LR Monrovia|LY Tripoli|MW Lilongwe|ML Bamako|MR Nouakchott|NE Niamey|RE Saint-Denis|ST São Tomé|SL Freetown|SO Mogadishu|SS Juba|SD Khartoum|TG Lomé|AF Kabul|BH Manama|BD Dhaka|BN Bandar Seri Begawan|IR Tehran|IQ Baghdad|IL Jerusalem (most embassies are in Tel Aviv)|KW Kuwait City|KG Bishkek|LB Beirut|MO Macau|MN Ulaanbaatar|MM Naypyidaw|KP Pyongyang|PK Islamabad|PS Ramallah (administrative)|SY Damascus|TJ Dushanbe|TL Dili|TM Ashgabat|YE Sanaa (Aden is the government’s temporary seat)|AD Andorra la Vella|BY Minsk|GI Gibraltar|GL Nuuk|XK Pristina|LI Vaduz|LU Luxembourg|MD Chișinău|MC Monaco|MK Skopje|RU Moscow|SM San Marino|UA Kyiv|VA Vatican City|CW Willemstad|GD St. George’s|GP Basse-Terre|HT Port-au-Prince|MQ Fort-de-France|KN Basseterre|VC Kingstown|TT Port of Spain|VI Charlotte Amalie|VG Road Town|GF Cayenne|GY Georgetown|PY Asunción|SR Paramaribo|VE Caracas|GU Hagåtña|KI South Tarawa|MH Majuro|FM Palikir|NR Yaren|PW Ngerulmud|PG Port Moresby|SB Honiara|TO Nukuʻalofa|TV Funafuti`.split('|').map((e) => [e.slice(0, 2), e.slice(3)]),
);

/** A country's capital: from its facts entry, else the Wikidata list above. */
export const capitalOf = (code: string): string | undefined => factsFor(code)?.capital ?? CAPITALS[code.toUpperCase()];

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Best months as short runs: [4,5,6,9,10] → "Apr–Jun, Sep–Oct"; runs wrap round the new year ([11,12,1,2] →
 * "Nov–Feb"); every month → "All year".
 */
export function monthsLabel(months: number[]): string {
  const on = new Set(months);
  if (on.size >= 12) return 'All year';
  if (!on.size) return '';
  // Start each run at a month whose previous month is off, walking from January.
  const runs: [number, number][] = [];
  for (let m = 1; m <= 12; m++) {
    if (!on.has(m) || on.has(m === 1 ? 12 : m - 1)) continue;
    let end = m;
    while (on.has(end === 12 ? 1 : end + 1) && (end === 12 ? 1 : end + 1) !== m) end = end === 12 ? 1 : end + 1;
    runs.push([m, end]);
  }
  return runs.map(([a, b]) => (a === b ? MONTH_SHORT[a - 1] : `${MONTH_SHORT[a - 1]}–${MONTH_SHORT[b - 1]}`)).join(', ');
}
