/**
 * "Where to go": hand-picked cities for each month of the year, plus a few collections (honeymoons, families,
 * travelling on a budget). Every pick is a city in our catalog (its city_key), so each shows as a city card that
 * opens the city page. Reasons are about weather, seasons and annual events that happen in that month every year;
 * no prices or one-off dates, so the pages stay right year after year. Written December 2026.
 * Ask AI reads these through whereText() (api/ask.ts, tool where_to_go).
 */

export type WherePick = { key: string; why: string };

export type WhereList = {
  slug: string;
  /** 1–12 for month pages. */
  month?: number;
  title: string;
  /** Short label for tiles and chips. */
  label: string;
  intro: string;
  picks: WherePick[];
  tips: string[];
};

export const MONTHS: WhereList[] = [
  {
    slug: 'january',
    month: 1,
    title: 'Where to go in January',
    label: 'January',
    intro: 'Summer in the southern half of the world, dry season in the tropics, and the best snow in the north. Flights and hotels are cheap after New Year’s week.',
    picks: [
      { key: 'cape town', why: 'Peak summer: long sunny days, beaches and wine country at their best.' },
      { key: 'buenos aires', why: 'Summer in the city; locals head to the coast, so it’s calmer than usual.' },
      { key: 'torres del paine', why: 'Patagonia’s short summer season, when the trails and refugios are open.' },
      { key: 'queenstown', why: 'New Zealand summer: hiking, lakes and long evenings.' },
      { key: 'niseko', why: 'Some of the most reliable deep powder snow in the world.' },
      { key: 'cartagena', why: 'The dry season: sunny, breezy and perfect for the walled old town.' },
      { key: 'palm springs', why: 'Warm, dry desert days while most of the US is cold.' },
      { key: 'siem reap', why: 'Cool, dry season for Angkor’s temples, before the heat builds.' },
    ],
    tips: ['The first week of January is expensive everywhere; from the second week, prices drop.', 'Southern-hemisphere summer is school-holiday season there, so book beach towns early.'],
  },
  {
    slug: 'february',
    month: 2,
    title: 'Where to go in February',
    label: 'February',
    intro: 'Carnival season, snow festivals and the last of the tropical dry season. A short month with some of the year’s best festivals.',
    picks: [
      { key: 'rio de janeiro', why: 'Carnival usually falls in February (it moves with Easter): parades, street parties and summer beaches.' },
      { key: 'new orleans', why: 'Mardi Gras season, with parades almost every day in the run-up.' },
      { key: 'venice', why: 'Carnival masks and costumes fill the city for about two weeks.' },
      { key: 'sapporo', why: 'The Sapporo Snow Festival, with huge snow and ice sculptures, in early February.' },
      { key: 'hoi an', why: 'Dry and mild, often with Lunar New Year lanterns in the old town.' },
      { key: 'tulum', why: 'Dry season on the Caribbean coast: warm sea, cenotes and ruins.' },
      { key: 'maui', why: 'Humpback whale season peaks between January and March.' },
      { key: 'whistler', why: 'Deep mid-winter snow on one of North America’s biggest ski areas.' },
    ],
    tips: ['Carnival and Lunar New Year move each year: check the dates before you book.', 'Festival weeks sell out months ahead and hotels often set minimum stays.'],
  },
  {
    slug: 'march',
    month: 3,
    title: 'Where to go in March',
    label: 'March',
    intro: 'Spring starts in the north, the tropics are still dry, and spring-break crowds arrive in the US mid-month.',
    picks: [
      { key: 'mexico city', why: 'Jacaranda trees bloom purple across the city, and it’s warm and dry.' },
      { key: 'washington', why: 'Cherry blossoms usually peak in late March or early April.' },
      { key: 'dublin', why: 'St. Patrick’s Day on March 17, with a festival around it.' },
      { key: 'austin', why: 'SXSW music, film and tech festival in mid-March.' },
      { key: 'marrakech', why: 'Warm, sunny days before the summer heat.' },
      { key: 'seville', why: 'Orange blossom season; Easter week processions when Easter falls in March.' },
      { key: 'banff', why: 'Spring skiing with longer, sunnier days.' },
      { key: 'oaxaca', why: 'Dry, warm and quiet, the best time for markets and mezcal country.' },
    ],
    tips: ['US spring break (mid-March to mid-April) fills beach towns and theme parks.', 'Easter moves between late March and late April and pushes up prices in Europe.'],
  },
  {
    slug: 'april',
    month: 4,
    title: 'Where to go in April',
    label: 'April',
    intro: 'Cherry blossoms, tulips and wildflowers: spring at its peak across the northern half of the world.',
    picks: [
      { key: 'kyoto', why: 'Cherry blossoms usually peak in early April along the canals and temples.' },
      { key: 'tokyo', why: 'Blossom picnics in the parks at the start of the month.' },
      { key: 'amsterdam', why: 'Tulip season in the bulb fields, and King’s Day on April 27.' },
      { key: 'seoul', why: 'Spring blossoms and mild days before the summer humidity.' },
      { key: 'istanbul', why: 'Tulip festival in the parks and comfortable sightseeing weather.' },
      { key: 'seville', why: 'The April Fair (Feria): flamenco, horses and casetas, usually two weeks after Easter.' },
      { key: 'death valley', why: 'Last good month before extreme heat; wildflowers in wet years.' },
      { key: 'bali', why: 'The start of the dry season, with green rice fields.' },
    ],
    tips: ['Japan’s Golden Week (late April to early May) fills trains and hotels across the country.', 'Blossom dates shift by a week or two each year: watch the forecasts.'],
  },
  {
    slug: 'may',
    month: 5,
    title: 'Where to go in May',
    label: 'May',
    intro: 'Warm weather in Europe before the summer crowds and prices. One of the best months of the year to travel.',
    picks: [
      { key: 'lisbon', why: 'Warm, sunny days and long evenings, before July’s heat and crowds.' },
      { key: 'positano', why: 'The Amalfi Coast is open for the season but not yet packed.' },
      { key: 'santorini', why: 'Warm enough for the beaches, quieter than summer.' },
      { key: 'barcelona', why: 'Beach weather starts; outdoor terraces everywhere.' },
      { key: 'paris', why: 'Gardens in bloom and pleasant days for walking.' },
      { key: 'grand canyon', why: 'The North Rim opens in mid-May; the South Rim is warm but not yet hot.' },
      { key: 'kraków', why: 'Spring in the old town, warm enough for outdoor cafés.' },
      { key: 'moab', why: 'Warm days for Arches and Canyonlands before summer heat.' },
    ],
    tips: ['Late May is the sweet spot in Southern Europe: warm sea, open everything, lower prices than July.', 'Memorial Day weekend is busy in US national parks.'],
  },
  {
    slug: 'june',
    month: 6,
    title: 'Where to go in June',
    label: 'June',
    intro: 'The longest days in the north, festival season in Europe, and the start of the dry season in Bali and East Africa.',
    picks: [
      { key: 'copenhagen', why: 'Light until almost midnight, harbour swimming and outdoor everything.' },
      { key: 'porto', why: 'São João on the night of June 23–24, the city’s biggest street party.' },
      { key: 'lisbon', why: 'Santo António festivities in mid-June: grilled sardines and street parties.' },
      { key: 'montreal', why: 'Summer festival season starts, including the jazz festival around the end of June.' },
      { key: 'edinburgh', why: 'Long, mild days, before August’s festival crowds.' },
      { key: 'banff', why: 'Lakes thaw to their famous turquoise and trails open.' },
      { key: 'bali', why: 'Dry season: sunny days and calm seas.' },
      { key: 'yellowstone', why: 'All the park roads are open and wildlife is out with young.' },
    ],
    tips: ['Midsummer weekends (around June 21) are holidays in the Nordic countries.', 'National parks get busy as US schools finish: book lodges early.'],
  },
  {
    slug: 'july',
    month: 7,
    title: 'Where to go in July',
    label: 'July',
    intro: 'Peak summer: go north for long cool days, to East Africa for the migration, or to the mountains.',
    picks: [
      { key: 'nairobi', why: 'Start of the safari high season: the Great Migration reaches the Masai Mara around July.' },
      { key: 'oaxaca', why: 'The Guelaguetza festival of dance and music, on the last two Mondays of July.' },
      { key: 'queenstown', why: 'Ski season in New Zealand’s Southern Alps.' },
      { key: 'zermatt', why: 'Alpine hiking under the Matterhorn, with summer skiing on the glacier.' },
      { key: 'helsinki', why: 'Warm, endless days by the sea and on the islands.' },
      { key: 'quebec city', why: 'Summer festival season in the old town.' },
      { key: 'zanzibar', why: 'Dry season: sunny beaches and calm water.' },
      { key: 'chamonix', why: 'The mountain trails and high lifts are all open.' },
    ],
    tips: ['July and August are the most expensive months in Europe; book early or go to the mountains.', 'Southern Europe can pass 100°F (38°C): plan indoor afternoons.'],
  },
  {
    slug: 'august',
    month: 8,
    title: 'Where to go in August',
    label: 'August',
    intro: 'Festival month in Edinburgh, holiday month across Europe, and great weather in the mountains and the far north.',
    picks: [
      { key: 'edinburgh', why: 'The Edinburgh Festival Fringe, the world’s biggest arts festival, runs most of the month.' },
      { key: 'tórshavn', why: 'The Faroe Islands at their mildest, with puffins on the cliffs.' },
      { key: 'banff', why: 'Warm days and all the high trails open.' },
      { key: 'tbilisi', why: 'Late summer in the Caucasus, before the wine harvest.' },
      { key: 'nairobi', why: 'Peak migration season in the Masai Mara.' },
      { key: 'seattle', why: 'The driest, sunniest month in the Pacific Northwest.' },
      { key: 'lake tahoe', why: 'Warm lake, mountain hikes and long evenings.' },
      { key: 'san sebastián', why: 'Beach weather and the best pintxos bars in Spain.' },
    ],
    tips: ['Many Paris and Rome restaurants close for a few weeks in August.', 'Ferragosto (August 15) is Italy’s biggest summer holiday.'],
  },
  {
    slug: 'september',
    month: 9,
    title: 'Where to go in September',
    label: 'September',
    intro: 'Summer weather without the summer crowds. Prices fall as schools go back.',
    picks: [
      { key: 'munich', why: 'Oktoberfest starts in the second half of September.' },
      { key: 'santorini', why: 'Warm sea and fewer people than August.' },
      { key: 'split', why: 'Still beach weather on the Adriatic, with quieter islands.' },
      { key: 'napa', why: 'Harvest season in the vineyards.' },
      { key: 'positano', why: 'Warm, calmer and a little cheaper than summer.' },
      { key: 'puglia', why: 'Late-summer beaches and the olive harvest coming.' },
      { key: 'yellowstone', why: 'Fewer crowds, elk season and early autumn colour.' },
      { key: 'zanzibar', why: 'Dry, sunny and good diving.' },
    ],
    tips: ['Early September is the best value month for a Mediterranean beach trip.', 'Hurricane season peaks in the Caribbean: buy travel insurance.'],
  },
  {
    slug: 'october',
    month: 10,
    title: 'Where to go in October',
    label: 'October',
    intro: 'Autumn colour in the north, spring in the south, and comfortable weather in places too hot in summer.',
    picks: [
      { key: 'kyoto', why: 'Mild days; the autumn leaves start late in the month.' },
      { key: 'seoul', why: 'Crisp, clear autumn days and red leaves in the palaces.' },
      { key: 'quebec city', why: 'Fall colours around the city and the countryside.' },
      { key: 'marrakech', why: 'The heat breaks: perfect for the souks and the Atlas mountains.' },
      { key: 'sedona', why: 'Warm days and cool nights for hiking the red rocks.' },
      { key: 'buenos aires', why: 'Spring, with jacarandas starting to bloom.' },
      { key: 'tbilisi', why: 'Wine harvest season (Rtveli) in the vineyards.' },
      { key: 'istanbul', why: 'Pleasant autumn weather and fewer crowds.' },
    ],
    tips: ['Fall foliage peaks at different times by height and latitude: check local leaf reports.', 'October is shoulder season across Southern Europe: still warm, much cheaper.'],
  },
  {
    slug: 'november',
    month: 11,
    title: 'Where to go in November',
    label: 'November',
    intro: 'Day of the Dead in Mexico, autumn leaves in Japan, and the start of the dry season in Southeast Asia.',
    picks: [
      { key: 'oaxaca', why: 'Día de Muertos on November 1–2: altars, marigolds and parades.' },
      { key: 'mexico city', why: 'Day of the Dead parade and altars across the city.' },
      { key: 'kyoto', why: 'Peak autumn leaves, usually in the second half of the month.' },
      { key: 'chiang mai', why: 'Yi Peng lantern festival at the November full moon, and the cool season begins.' },
      { key: 'hong kong', why: 'Cooler, drier days for hiking and the harbour.' },
      { key: 'death valley', why: 'Comfortable temperatures return to the desert.' },
      { key: 'ushuaia', why: 'Spring at the end of the world, as the Antarctic season starts.' },
      { key: 'cape town', why: 'Early summer, before the holiday crowds.' },
    ],
    tips: ['Thanksgiving week is one of the busiest for US flights: fly on the day itself to save.', 'Most of Europe is quiet and cheap in November, apart from Christmas markets from the end of the month.'],
  },
  {
    slug: 'december',
    month: 12,
    title: 'Where to go in December',
    label: 'December',
    intro: 'Christmas markets, northern lights, summer beaches in the south and fireworks to end the year.',
    picks: [
      { key: 'strasbourg', why: 'One of Europe’s oldest and most famous Christmas markets.' },
      { key: 'vienna', why: 'Christmas markets in front of the palaces, and concerts every night.' },
      { key: 'rovaniemi', why: 'Northern lights, snow and the Arctic Circle.' },
      { key: 'lyon', why: 'The Festival of Lights around December 8.' },
      { key: 'sydney', why: 'Summer beaches and the New Year’s Eve fireworks over the harbour.' },
      { key: 'cape town', why: 'Summer starts: beaches, wine country and Table Mountain.' },
      { key: 'mérida', why: 'The cool, dry season in the Yucatán: cenotes and colonial streets.' },
      { key: 'maui', why: 'Whale season begins, with warm winter sunshine.' },
    ],
    tips: ['Christmas markets usually run from the end of November to December 23 or 24.', 'Flights between December 20 and January 3 cost the most of the year: book early or travel just after.'],
  },
];

export const COLLECTIONS: WhereList[] = [
  {
    slug: 'honeymoon',
    title: 'Honeymoon ideas',
    label: 'Honeymoons',
    intro: 'Romantic places for after the wedding, from overwater villas to food-and-wine trips. Check the best months for each before you set the date.',
    picks: [
      { key: 'baa atoll', why: 'The Maldives: overwater villas and reefs; best December to April.' },
      { key: 'santorini', why: 'Clifftop sunsets and white villages; May to October.' },
      { key: 'positano', why: 'The Amalfi Coast by boat, lemon groves and long lunches; May to September.' },
      { key: 'kauai', why: 'Quiet beaches, the Na Pali coast and rainforest; any time of year.' },
      { key: 'mauritius', why: 'Beach resorts with mountains behind; May to December.' },
      { key: 'kyoto', why: 'Temples, gardens and ryokan stays; spring and autumn.' },
      { key: 'bali', why: 'Villas with private pools, rice terraces and beaches; April to October.' },
      { key: 'napa', why: 'Wine country, spas and great restaurants; best in autumn.' },
      { key: 'rarotonga', why: 'The Cook Islands: a calm lagoon and no crowds; May to October.' },
      { key: 'paris', why: 'The classic, especially in spring or September.' },
    ],
    tips: ['Tell hotels it’s your honeymoon: many add a small extra.', 'Points and miles go furthest on long-haul premium seats: see our rewards guides.'],
  },
  {
    slug: 'family',
    title: 'Family-friendly cities',
    label: 'With kids',
    intro: 'Easy, safe cities with lots for children to do, good transport and places to stay with room to spread out.',
    picks: [
      { key: 'san diego', why: 'Zoo, beaches, Legoland nearby and mild weather all year.' },
      { key: 'orlando', why: 'Theme parks, of course, plus springs and pools.' },
      { key: 'anaheim', why: 'Disneyland and California Adventure.' },
      { key: 'copenhagen', why: 'Tivoli Gardens, playgrounds everywhere and safe bike lanes.' },
      { key: 'tokyo', why: 'Super safe, spotless, and full of things kids love.' },
      { key: 'london', why: 'Free museums, parks and the double-decker buses.' },
      { key: 'singapore', why: 'Gardens by the Bay, the zoo and easy, clean public transport.' },
      { key: 'big island', why: 'Volcanoes, black-sand beaches and snorkelling.' },
      { key: 'gold coast', why: 'Beaches and theme parks in Australia’s sunshine state.' },
      { key: 'vancouver', why: 'Stanley Park, beaches and mountains close to town.' },
    ],
    tips: ['Apartments or suites with a kitchen and a separate room make long stays much easier.', 'See our how-to on travelling with kids for documents, car seats and seats together.'],
  },
  {
    slug: 'budget',
    title: 'Great trips on a budget',
    label: 'On a budget',
    intro: 'Cities where food, stays and getting around cost much less than at home, without giving anything up.',
    picks: [
      { key: 'hanoi', why: 'Street food for a few dollars a meal and cheap, comfortable hotels.' },
      { key: 'mexico city', why: 'World-class food and museums for much less than US cities.' },
      { key: 'lisbon', why: 'Still one of Western Europe’s better-value capitals.' },
      { key: 'budapest', why: 'Grand thermal baths and architecture at Central European prices.' },
      { key: 'tbilisi', why: 'Great wine, food and hospitality, cheaply.' },
      { key: 'chiang mai', why: 'Night markets, temples and cooking classes for little.' },
      { key: 'kraków', why: 'A beautiful old town and good-value food and stays.' },
      { key: 'medellín', why: 'Spring-like weather all year and low prices.' },
      { key: 'penang', why: 'Some of Asia’s best street food in George Town.' },
      { key: 'buenos aires', why: 'Steak, wine and tango at good prices for visitors.' },
    ],
    tips: ['Flights are usually the biggest cost: watch our flight deals from your home airport.', 'Use a card with no foreign transaction fee and say no to paying in dollars abroad.'],
  },
];

export const WHERE_LISTS = [...MONTHS, ...COLLECTIONS];
export const whereBySlug = (slug: string) => WHERE_LISTS.find((w) => w.slug === slug) ?? null;
export const wherePath = (w: WhereList) => `/resources/where-to-go/${w.slug}`;

/** This month's page and the next two, for Home rows. */
export function upcomingMonths(from = new Date(), count = 3): WhereList[] {
  return Array.from({ length: count }, (_, i) => MONTHS[(from.getMonth() + i) % 12]);
}

/** A list as plain text for Ask AI. */
export function whereText(w: WhereList): string {
  return [`${w.title}. ${w.intro}`, ...w.picks.map((p) => `- ${p.key}: ${p.why}`), ...w.tips.map((t) => `Tip: ${t}`)].join('\n');
}
