/**
 * Travelpayouts partners beyond flights, stays and tickets: airport transfers, luggage storage, city passes,
 * tours and more rental car sites. Only programs Mark has joined (affiliates memory, 18 Dec 2026), because a
 * link that doesn't pay has no place here. Every link opens through /api/go (openPartner), so each brand's
 * host must be in BRANDS in api/go.ts.
 *
 * City pages only where the partner really has one: the city lists below were read off each partner's own
 * destinations page in December 2026 (welcomepickups.com/airport-taxi, radicalstorage.com/destinations-list,
 * gocity.com, localrent.com's country list). A city that isn't listed gets no link, or the partner's home page
 * where it works everywhere (Kiwitaxi, GetTransfer, QEEQ). Add cities by adding their slugs.
 */
import { placeInfo } from './places';

/** One partner's link: the words on it, whose it is, and where it opens. */
export type PartnerLink = { label: string; partner: string; url: string; note?: string };

/** "São Paulo" → "sao-paulo", "Kraków" → "krakow", "St. Louis" → "st-louis". */
export const slugOf = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const set = (list: string) => new Set(list.split(/\s+/).filter(Boolean));

/** Country names as our pages write them, the way partners' lists do. */
const COUNTRY_ALIASES: Record<string, string> = {
  usa: 'United States',
  'united states of america': 'United States',
  us: 'United States',
  uk: 'United Kingdom',
  england: 'United Kingdom',
  scotland: 'United Kingdom',
  wales: 'United Kingdom',
  'czech republic': 'Czechia',
  türkiye: 'Turkey',
  turkiye: 'Turkey',
  uae: 'United Arab Emirates',
  korea: 'South Korea',
  'republic of korea': 'South Korea',
  macedonia: 'North Macedonia',
  'cabo verde': 'Cape Verde',
};
const country = (c?: string) => (c ? (COUNTRY_ALIASES[c.trim().toLowerCase()] ?? c.trim()) : undefined);

/**
 * Picks a partner's city page. Some names are more than one city (Birmingham, Naples, San José…): for those,
 * `ambiguous` says which country each slug belongs to, and a city in another country gets nothing rather than
 * a page for the wrong place. Without a country we trust the name.
 */
function cityPicker(slugs: Set<string>, aliases: Record<string, string>, ambiguous: Record<string, Record<string, string>>) {
  return (city: string | undefined, inCountry?: string): string | undefined => {
    if (!city) return;
    const name = slugOf(city.split(',')[0]);
    const c = country(inCountry);
    const amb = ambiguous[name];
    if (amb) {
      if (!c) return amb[''] ?? Object.values(amb)[0];
      return amb[c];
    }
    const slug = aliases[name] ?? name;
    return slugs.has(slug) ? slug : undefined;
  };
}

// ---------------------------------------------------------------------------------------------------
// Airport transfers: Welcome Pickups (city pages, fixed price, driver waits), Kiwitaxi and GetTransfer
// (worldwide, you type the route on their site).

const WELCOME_PICKUPS = set(`
  a-coruna aarhus aberdeen abidjan abu-dhabi abuja acapulco accra adana addis-ababa adelaide agadir ahmedabad ajaccio
  aktion alanya albany albuquerque alexandria alexandroupoli algiers alicante almaty almeria amman amsterdam anchorage
  ankara antalya antananarivo antigua antwerp aqaba arequipa aruba arusha asheville astana asuncion athens atlanta
  auckland austin baghdad bahrain baku bali baltimore bamako bangalore bangkok banja-luka barbados barcelona bari
  barranquilla basel bastia beijing beirut belfast belgrade belize belo-horizonte bergen berlin bern biarritz bilbao
  billund birmingham bissau blantyre bodrum bogota boise bologna boracay bordeaux boston brasilia bratislava brest
  brindisi brisbane bristol brno brunei brussels bucharest budapest buenos-aires buffalo burgas burlington busan
  bydgoszcz cabo-san-lucas cagliari cairns cairo calgary cali calicut canberra cancun cape-town cappadocia caracas
  cardiff cartagena casablanca catania cebu changsha charleston charlotte chengdu chennai chiang-mai chicago chisinau
  chittagong chongqing christchurch cincinnati cleveland cluj cochabamba cochin cologne colombo colorado-springs
  columbus conakry copenhagen cordoba corfu cork cozumel crete curacao curitiba cusco cyprus da-nang dakar dalaman
  dallas dammam dar-es-salaam darwin davao debrecen denver des-moines detroit dhaka djerba djibouti doha dominica
  dortmund dubai dublin dubrovnik dunedin durban dusseldorf easter-island edinburgh eindhoven faro fes figari florence
  florianopolis fort-myers fortaleza foz-do-iguacu frankfurt freeport fuerteventura fukuoka gdansk geneva genoa
  georgetown girona glasgow goa gold-coast gothenburg gran-canaria granada grand-cayman graz grenada grenoble groningen
  guadalajara guadeloupe guangzhou guatemala guayaquil guilin guiyang halifax hamburg hamilton hammamet hangzhou
  hannover hanoi harare harbin hat-yai haugesund helsinki ho-chi-minh hobart hohhot hong-kong honolulu houston huatulco
  hurghada hyderabad ibiza iguazu iloilo indianapolis innsbruck inverness islamabad istanbul izmir jackson jacksonville
  jaipur jakarta jeddah jeju jerez jersey johannesburg johor-bahru kalamata kampala kano kansas-city kathmandu katowice
  kauai kaunas kavala kefalonia kelowna kerry kigali kingston kinshasa kiruna klagenfurt koh-samui kolkata kos kota-
  kinabalu kosice krabi krakow kuala-lumpur kuching kunming kutaisi kuwait la-palma la-paz la-romana lagos lahore
  lamezia-terme langkawi lanzarote las-vegas leeds lesvos lexington liberia lille lima limoges linz lisbon liverpool
  liege ljubljana lombok london los-angeles louisville luanda lublin lugano lulea luxembourg luxor lyon maastricht
  maceio madeira madinah madrid mahe makassar malaga male mallorca malmo malta managua manaus manchester manila maputo
  marrakech marsa-alam marseille martinique maui mauritius mazatlan medan medellin melbourne memphis mendoza menorca
  merida mexico-city miami milan milwaukee minneapolis minsk molde mombasa monastir moncton montego-bay monterrey
  montevideo montpellier montreal moscow mumbai munich murcia muscat mykonos mytilene nadi nador nagoya nairobi nanjing
  nantes naples nashville nassau naxos nelson delhi new-orleans new-york newcastle newcastle-upon-tyne nha-trang nice
  norfolk-usa nottingham nuremberg oakland oaxaca ohrid okinawa oklahoma olbia omaha orlando osaka oslo ottawa oviedo
  palermo palm-springs panama paris paros patras pattaya pau penang pereira perth philadelphia phnom-penh phoenix phu-
  quoc phuket pisa pittsburgh plovdiv podgorica ponce ponta-delgada port-elizabeth port-au-prince port-of-spain portland
  porto porto-alegre poznan prague providenciales puerto-escondido puerto-plata puerto-princesa puerto-vallarta pula
  pune punta-arenas punta-cana quebec queenstown quito rabat raleigh recife rennes reno reykjavik rhodes richmond riga
  rijeka rimini rio-de-janeiro riyadh rochester rome rotterdam rovaniemi sacramento saintmartin saint-petersburg salalah
  salt-lake-city salvador salzburg samos san-andres san-antonio san-diego san-francisco san-jose san-jose-ca san-juan
  san-salvador san-sebastian santa-cruz-de-la-sierra santa-marta santander santiago santiago-de-compostela santiago-de-
  los-caballeros santo-domingo santorini sanya sao-paulo sapporo sarajevo savannah scarborough seattle seoul seville
  shanghai shannon sharjah sharm-el-sheikh sheffield shenzhen siem-reap singapore sioux-falls skiathos skopje sofia
  southampton split spokane st-louis saint-lucia saint-thomas stavanger stockholm strasbourg stuttgart sunshine-coast
  surabaya surat-thani sydney syracuse szczecin tahiti taipei tallinn tampa tangier tarragona tashkent tawau tbilisi
  tehran tel-aviv tenerife thessaloniki tijuana tirana tivat tokyo toronto toulouse townsville trabzon tromso trondheim
  tulsa tunis turin udaipur ulaanbaatar umea valencia vancouver varna venice verona victoria victoria-falls vienna
  vientiane vigo vilnius volos warsaw washington waterloo wellington west-palm-beach windhoek winnipeg wroclaw wuhan
  xiamen xian yangon yerevan yogyakarta zadar zagreb zakynthos zanzibar zaragoza zhengzhou zurich
`);

const welcomeCity = cityPicker(
  WELCOME_PICKUPS,
  {
    'new-york-city': 'new-york',
    nyc: 'new-york',
    'washington-dc': 'washington',
    'washington-d-c': 'washington',
    'ho-chi-minh-city': 'ho-chi-minh',
    saigon: 'ho-chi-minh',
    'new-delhi': 'delhi',
    bengaluru: 'bangalore',
    kochi: 'cochin',
    'st-petersburg': 'saint-petersburg',
    'quebec-city': 'quebec',
    'panama-city': 'panama',
    'cluj-napoca': 'cluj',
    'saint-louis': 'st-louis',
    'oklahoma-city': 'oklahoma',
    'kuwait-city': 'kuwait',
    medina: 'madinah',
    'xi-an': 'xian',
    'jerez-de-la-frontera': 'jerez',
    'palma': 'mallorca',
    'palma-de-mallorca': 'mallorca',
    'funchal': 'madeira',
    'heraklion': 'crete',
    'chania': 'crete',
    'cartagena-de-indias': 'cartagena',
    'nadi': 'nadi',
    'papeete': 'tahiti',
  },
  {
    lagos: { Nigeria: 'lagos' },
    cordoba: {},
    'san-jose': { 'Costa Rica': 'san-jose', 'United States': 'san-jose-ca' },
    santiago: { Chile: 'santiago', '': 'santiago' },
    merida: { Mexico: 'merida' },
    victoria: {},
    hamilton: {},
    syracuse: {},
    scarborough: {},
    kingston: { Jamaica: 'kingston' },
    georgetown: { Guyana: 'georgetown' },
    alexandria: { Egypt: 'alexandria' },
    naples: { Italy: 'naples' },
    valencia: { Spain: 'valencia' },
    newcastle: { Australia: 'newcastle', 'United Kingdom': 'newcastle-upon-tyne' },
    birmingham: { 'United Kingdom': 'birmingham' },
    portland: { 'United States': 'portland' },
    richmond: { 'United States': 'richmond' },
    jackson: { 'United States': 'jackson' },
    columbus: { 'United States': 'columbus' },
    rochester: { 'United States': 'rochester' },
    albany: { 'United States': 'albany' },
    burlington: { 'United States': 'burlington' },
    liberia: { 'Costa Rica': 'liberia' },
    'san-juan': { 'Puerto Rico': 'san-juan', 'United States': 'san-juan' },
    pula: { Croatia: 'pula' },
    waterloo: { Canada: 'waterloo' },
    london: { 'United Kingdom': 'london' },
    paris: { France: 'paris' },
    athens: { Greece: 'athens' },
    rome: { Italy: 'rome' },
    boston: { 'United States': 'boston' },
    perth: { Australia: 'perth' },
    nelson: { 'New Zealand': 'nelson' },
    antigua: { 'Antigua and Barbuda': 'antigua' },
    granada: { Spain: 'granada' },
    cartagena: { Colombia: 'cartagena' },
    jersey: { Jersey: 'jersey', 'United Kingdom': 'jersey' },
  },
);

/** Welcome Pickups' page for a city's airport rides, or undefined where they don't drive. */
export function welcomePickupsUrl(city: string | undefined, inCountry?: string) {
  const slug = welcomeCity(city, inCountry);
  return slug ? `https://www.welcomepickups.com/${slug}/` : undefined;
}

/**
 * Ways to book a ride from the airport into town, best first: Welcome Pickups where they have the city
 * (a fixed price and a driver waiting with your name), then Kiwitaxi, then GetTransfer (drivers bid on the route).
 */
export function transferLinks(city: string | undefined, inCountry?: string): PartnerLink[] {
  const out: PartnerLink[] = [];
  const welcome = welcomePickupsUrl(city, inCountry);
  if (welcome) out.push({ label: 'Welcome Pickups', partner: 'Welcome Pickups', url: welcome, note: 'Fixed price, driver meets you' });
  out.push({ label: 'Kiwitaxi', partner: 'Kiwitaxi', url: 'https://kiwitaxi.com/en', note: 'Private transfers, pay ahead' });
  out.push({ label: 'GetTransfer', partner: 'GetTransfer', url: 'https://gettransfer.com/en', note: 'Drivers offer prices for your route' });
  return out;
}

/** The single best transfer link, for quiet one-link spots (a trip's arrival, a plan's book link). */
export const bestTransfer = (city: string | undefined, inCountry?: string): PartnerLink => transferLinks(city, inCountry)[0];

// ---------------------------------------------------------------------------------------------------
// Luggage storage: Radical Storage city pages (shops and hotels that keep your bags for the day).

const RADICAL_STORAGE = set(`
  alexandria-1 cairo giza luxor nairobi agadir casablanca marrakech cape-town johannesburg buenos-aires el-calafate
  mendoza puerto-iguazu salta san-carlos-de-bariloche ushuaia bridgetown la-paz santa-cruz-de-la-sierra belo-horizonte
  brasilia curitiba florianopolis fortaleza maceio natal paraty porto-alegre recife rio-de-janeiro salvador sao-paulo
  calgary montreal ottawa quebec-city toronto vancouver iquique santiago valparaiso barranquilla bogota cali cartagena-
  de-indias medellin pereira santa-marta puntarenas san-jose punta-cana santo-domingo guayaquil montanita quito antigua-
  guatemala guatemala cabo-san-lucas cancun guadalajara merida mexico-city monterrey oaxaca playa-del-carmen puebla
  puerto-vallarta san-cristobal-de-las-casas san-miguel-de-allende santiago-de-queretaro tijuana tulum veracruz bocas-
  del-toro panama-city arequipa cusco iquitos lima san-juan atlanta austin baltimore boston buffalo charleston charlotte
  chicago clearwater cleveland dallas denver destin detroit fort-lauderdale fort-myers houston jacksonville jersey-city
  las-vegas long-beach los-angeles miami minneapolis naples-us nashville new-orleans new-york newark orlando palm-
  springs philadelphia phoenix pittsburgh portland raleigh salt-lake-city san-antonio san-diego san-francisco santa-
  barbara sarasota savannah scottsdale seattle sedona tampa washington-dc west-palm-beach williamsburg montevideo punta-
  del-este yerevan baku phnom-penh tbilisi hong-kong ahmedabad bengaluru chennai hyderabad kochi mumbai new-delhi bali
  jakarta jerusalem tel-aviv fukuoka hiroshima kamakura kobe kyoto nagoya naha osaka sapporo tokyo yokohama george-town
  johor-bahru kota-kinabalu kuala-lumpur melaka penang kathmandu cebu manila doha singapore busan daegu gyeongju-si
  incheon jeju jeonju seoul colombo taipei bangkok chiang-mai chiang-rai koh-samui pattaya phuket abu-dhabi dubai
  sharjah hanoi ho-chi-minh hue reykjavik fuerteventura gran-canaria lanzarote tenerife adelaide brisbane byron-bay
  cairns canberra gold-coast hobart melbourne newcastle perth sydney berat gjirokaster sarande shkoder tirana vlore graz
  hallein innsbruck linz salzburg vienna antwerp brugge brussels gent leuven mostar sarajevo sofia varna dubrovnik hvar
  korcula pula rijeka rovinj split trogir zadar zagreb larnaca limassol nicosia paphos brno prague aarhus copenhagen
  odense tallinn helsinki rovaniemi tampere turku aix-en-provence ajaccio annecy antibes arles avignon bastia bayonne
  biarritz bordeaux brest caen cannes carcassonne chamonix colmar dijon grenoble la-rochelle le-havre lille lourdes lyon
  marseille menton metz montpellier nancy nantes nice nimes paris pau perpignan reims rennes rouen saint-malo strasbourg
  toulon toulouse tours versailles aachen berlin bonn bremen cologne dresden dortmund dusseldorf essen frankfurt-main
  hamburg hannover leipzig mainz munich nuremberg stuttgart trier athens chania corfu crete heraklion kos milos mykonos
  naxos-gr paros rhodes rethymno santorini skiathos thessaloniki zakynthos budapest cork dublin galway limerick
  alberobello amalfi bari bergamo bologna bolzano brindisi cagliari capri catania cefalu como cortina-d-ampezzo florence
  genoa ischia la-spezia lecce lucca manarola matera milan modena monterosso-al-mare naples olbia otranto padua palermo
  parma perugia pisa pompei positano ravenna rimini riomaggiore rome salerno san-gimignano sanremo siena sirmione
  sorrento syracuse taormina trapani trento trieste turin venice vernazza verona riga kaunas vilnius skopje malta monaco
  budva kotor podgorica tivat amsterdam eindhoven groningen haarlem rotterdam hague utrecht bergen oslo stavanger tromso
  trondheim alesund gdansk krakow lodz poznan sopot warsaw wroclaw zakopane albufeira aveiro braga cascais coimbra faro
  funchal guimaraes lagos lisbon nazare porto sintra tavira brasov bucharest cluj-napoca belgrade novi-sad bratislava
  bled ljubljana alicante barcelona benidorm bilbao cadiz cordoba girona granada ibiza madrid mallorca malaga marbella
  menorca palma pamplona ronda salamanca san-sebastian santander santiago-de-compostela segovia seville sitges toledo
  valencia zaragoza gothenburg malmo stockholm basel bern geneva grindelwald interlaken lausanne lucerne lugano montreux
  zermatt zurich ankara antalya cappadocia istanbul izmir kyiv lviv bath belfast birmingham brighton bristol cambridge
  canterbury cardiff edinburgh glasgow inverness liverpool london manchester newcastle-upon-tyne oxford york papeete
  auckland christchurch queenstown rotorua wellington honolulu
`);

const storageCity = cityPicker(
  RADICAL_STORAGE,
  {
    'new-york-city': 'new-york',
    nyc: 'new-york',
    washington: 'washington-dc',
    'washington-d-c': 'washington-dc',
    frankfurt: 'frankfurt-main',
    'frankfurt-am-main': 'frankfurt-main',
    delhi: 'new-delhi',
    bangalore: 'bengaluru',
    cochin: 'kochi',
    'the-hague': 'hague',
    'quebec': 'quebec-city',
    panama: 'panama-city',
    'ho-chi-minh-city': 'ho-chi-minh',
    saigon: 'ho-chi-minh',
    bruges: 'brugge',
    ghent: 'gent',
    'palma-de-mallorca': 'palma',
    'cluj': 'cluj-napoca',
    'kiev': 'kyiv',
    'lvov': 'lviv',
    'penang-island': 'penang',
    'george-town': 'george-town',
    'queretaro': 'santiago-de-queretaro',
    'antigua': 'antigua-guatemala',
  },
  {
    naples: { Italy: 'naples', 'United States': 'naples-us' },
    cordoba: { Spain: 'cordoba' },
    'san-jose': { 'Costa Rica': 'san-jose' },
    'san-juan': { 'Puerto Rico': 'san-juan', 'United States': 'san-juan' },
    merida: { Mexico: 'merida' },
    lagos: { Portugal: 'lagos' },
    birmingham: { 'United Kingdom': 'birmingham' },
    cambridge: { 'United Kingdom': 'cambridge' },
    portland: { 'United States': 'portland' },
    newcastle: { Australia: 'newcastle', 'United Kingdom': 'newcastle-upon-tyne' },
    christchurch: { 'New Zealand': 'christchurch' },
    alexandria: { Egypt: 'alexandria-1' },
    santiago: { Chile: 'santiago' },
    valencia: { Spain: 'valencia' },
    pula: { Croatia: 'pula' },
    london: { 'United Kingdom': 'london' },
    paris: { France: 'paris' },
    athens: { Greece: 'athens' },
    rome: { Italy: 'rome' },
    boston: { 'United States': 'boston' },
    perth: { Australia: 'perth' },
    bergen: { Norway: 'bergen' },
    granada: { Spain: 'granada' },
    syracuse: { Italy: 'syracuse' },
    georgetown: { Malaysia: 'george-town' },
    'george-town': { Malaysia: 'george-town' },
    'santa-barbara': { 'United States': 'santa-barbara' },
    bath: { 'United Kingdom': 'bath' },
    york: { 'United Kingdom': 'york' },
    victoria: {},
    kingston: {},
    hamilton: {},
  },
);

/** Radical Storage's page for a city, or undefined where they have no bag drops. */
export function luggageStorageUrl(city: string | undefined, inCountry?: string) {
  const slug = storageCity(city, inCountry);
  return slug ? `https://radicalstorage.com/luggage-storage/${slug}` : undefined;
}

/** The link for "leave your bags" lines: Radical Storage in that city. */
export function storageLink(city: string | undefined, inCountry?: string): PartnerLink | undefined {
  const url = luggageStorageUrl(city, inCountry);
  return url ? { label: 'Luggage storage', partner: 'Radical Storage', url, note: 'Leave your bags for the day' } : undefined;
}

// ---------------------------------------------------------------------------------------------------
// Tours and passes: Go City passes (one pass, many sights) where they sell one; KKday tours anywhere.

/** Go City's cities (gocity.com, December 2026), by our city name. Oahu's pass covers Honolulu. */
const GO_CITY: Record<string, string> = {
  'new-york': 'new-york',
  'new-york-city': 'new-york',
  paris: 'paris',
  'san-diego': 'san-diego',
  'las-vegas': 'las-vegas',
  london: 'london',
  honolulu: 'oahu',
  oahu: 'oahu',
  waikiki: 'oahu',
  chicago: 'chicago',
  boston: 'boston',
  'los-angeles': 'los-angeles',
  miami: 'miami',
  'new-orleans': 'new-orleans',
  orlando: 'orlando',
  philadelphia: 'philadelphia',
  'san-antonio': 'san-antonio',
  'san-francisco': 'san-francisco',
  barcelona: 'barcelona',
  dublin: 'dublin',
  madrid: 'madrid',
  rome: 'rome',
  stockholm: 'stockholm',
  dubai: 'dubai',
  'hong-kong': 'hong-kong',
  singapore: 'singapore',
  sydney: 'sydney',
};
/** Where the same name means another city (London, Ontario; Paris, Texas). */
const GO_CITY_COUNTRY: Record<string, string> = {
  london: 'United Kingdom',
  paris: 'France',
  rome: 'Italy',
  dublin: 'Ireland',
  madrid: 'Spain',
  barcelona: 'Spain',
  sydney: 'Australia',
  boston: 'United States',
  miami: 'United States',
  orlando: 'United States',
};

/** Go City's pass page for a city, or undefined where they don't sell one. */
export function goCityUrl(city: string | undefined, inCountry?: string) {
  if (!city) return;
  const name = slugOf(city.split(',')[0]);
  const slug = GO_CITY[name];
  if (!slug) return;
  const want = GO_CITY_COUNTRY[name];
  const c = country(inCountry);
  if (want && c && c !== want) return;
  return `https://gocity.com/en/${slug}`;
}

export function passLink(city: string | undefined, inCountry?: string): PartnerLink | undefined {
  const url = goCityUrl(city, inCountry);
  return url ? { label: 'Go City pass', partner: 'Go City', url, note: 'One pass, many top sights' } : undefined;
}

const plain = (q: string) => q.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

/** KKday tours and activities for a city or sight (KKday's own keyword search). */
export const kkdayUrl = (q: string) => `https://www.kkday.com/en/search?keyword=${encodeURIComponent(plain(q))}`;

export const kkdayLink = (city: string): PartnerLink => ({ label: 'Tours on KKday', partner: 'KKday', url: kkdayUrl(city), note: 'Day trips, tours and classes' });

// ---------------------------------------------------------------------------------------------------
// Rental cars beyond EconomyBookings (car-prices.ts): Localrent (local firms, often no deposit) in its
// countries, GetRentacar where it's strongest, Auto Europe in Europe, QEEQ everywhere.

/** Localrent's countries and their page slugs (localrent.com footer, December 2026). The US is left out: the big sites cover it better. */
const LOCALRENT: Record<string, string> = {
  Albania: 'albania', Argentina: 'argentina', Armenia: 'armenia', Austria: 'austria', Azerbaijan: 'azerbaijan',
  'Bosnia and Herzegovina': 'bosnia_and_herzegovina', Bulgaria: 'bulgaria', 'Cape Verde': 'cape_verde', Chile: 'chile',
  China: 'china', 'Costa Rica': 'costa_rica', Croatia: 'croatia', Cyprus: 'cyprus', Czechia: 'czech',
  'Dominican Republic': 'dominican_republic', Egypt: 'egypt', Fiji: 'fiji', Finland: 'finland', France: 'france',
  Georgia: 'georgia', Germany: 'germany', Greece: 'greece', Hungary: 'hungary', Iceland: 'iceland', India: 'india',
  Indonesia: 'indonesia', Italy: 'italy', Jamaica: 'jamaica', Jordan: 'jordan', Kazakhstan: 'kazakhstan',
  Kyrgyzstan: 'kyrgyzstan', Malaysia: 'malaysia', Malta: 'malta', Martinique: 'martinique', Mauritius: 'mauritius',
  Mexico: 'mexico', Moldova: 'moldova', Montenegro: 'montenegro', Morocco: 'morocco', 'New Zealand': 'new_zealand',
  'North Macedonia': 'macedonia', Oman: 'oman', Poland: 'poland', Portugal: 'portugal', Qatar: 'qatar',
  Réunion: 'reunion', Romania: 'romania', 'Saint Martin': 'saint_martin', Serbia: 'serbia', Seychelles: 'seychelles',
  Slovenia: 'slovenia', 'South Africa': 'south_africa', 'South Korea': 'korea', Spain: 'spain', 'Sri Lanka': 'sri_lanka',
  Tanzania: 'tanzania', Thailand: 'thailand', Tunisia: 'tunisia', Turkey: 'turkey', 'United Arab Emirates': 'uae',
  'United Kingdom': 'united_kingdom', Uzbekistan: 'uzbekistan', Vietnam: 'vietnam',
};

/** Where GetRentacar is strongest (Europe and the Middle East, mostly its local firms). */
const GETRENTACAR = new Set(['Turkey', 'Cyprus', 'Georgia', 'Montenegro', 'Greece', 'United Arab Emirates', 'Albania', 'Armenia', 'Azerbaijan', 'Serbia']);

/**
 * More places to compare car prices in a country, best first, after EconomyBookings:
 * Localrent in its countries, GetRentacar where it's strong, Auto Europe in Europe, then QEEQ anywhere.
 */
export function moreCarLinks(inCountry: string | undefined): PartnerLink[] {
  const c = country(inCountry);
  const out: PartnerLink[] = [];
  if (c && LOCALRENT[c]) out.push({ label: 'Localrent', partner: 'Localrent', url: `https://www.localrent.com/en/${LOCALRENT[c]}/`, note: 'Local firms, often no deposit' });
  if (c && GETRENTACAR.has(c)) out.push({ label: 'GetRentacar', partner: 'GetRentacar', url: 'https://getrentacar.com/en-US', note: 'Local firms' });
  if (c && placeInfo(c).continent === 'Europe') out.push({ label: 'Auto Europe', partner: 'Auto Europe', url: 'https://www.autoeurope.eu/', note: 'Big brands across Europe' });
  out.push({ label: 'QEEQ', partner: 'QEEQ', url: 'https://www.qeeq.com/', note: 'Compares big and local brands' });
  return out;
}
