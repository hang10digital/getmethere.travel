/**
 * A small built-in gazetteer so the trip explorer can group places by country and continent.
 * Places are typed freely for now, so this matches common cities, countries and airport codes.
 * Unknown places still work in search; they just don't get a country or continent.
 * When we add Google Places, each item will carry its real country and this can go.
 */

export type Continent = 'Africa' | 'Asia' | 'Europe' | 'North America' | 'South America' | 'Oceania' | 'Antarctica';

const COUNTRIES: Record<string, Continent> = {
  // Asia
  Japan: 'Asia', China: 'Asia', 'South Korea': 'Asia', Taiwan: 'Asia', 'Hong Kong': 'Asia', Thailand: 'Asia',
  Vietnam: 'Asia', Cambodia: 'Asia', Laos: 'Asia', Malaysia: 'Asia', Singapore: 'Asia', Indonesia: 'Asia',
  Philippines: 'Asia', India: 'Asia', 'Sri Lanka': 'Asia', Nepal: 'Asia', Maldives: 'Asia', 'United Arab Emirates': 'Asia',
  Qatar: 'Asia', Jordan: 'Asia', Israel: 'Asia', Turkey: 'Europe', Oman: 'Asia', 'Saudi Arabia': 'Asia', Mongolia: 'Asia',
  Uzbekistan: 'Asia', Georgia: 'Europe', Azerbaijan: 'Asia', Bhutan: 'Asia', Macau: 'Asia',
  // Europe
  Portugal: 'Europe', Spain: 'Europe', France: 'Europe', Italy: 'Europe', Germany: 'Europe', 'United Kingdom': 'Europe',
  Ireland: 'Europe', Iceland: 'Europe', Netherlands: 'Europe', Belgium: 'Europe', Switzerland: 'Europe', Austria: 'Europe',
  Czechia: 'Europe', Poland: 'Europe', Hungary: 'Europe', Croatia: 'Europe', Greece: 'Europe', Norway: 'Europe',
  Sweden: 'Europe', Denmark: 'Europe', Finland: 'Europe', Slovenia: 'Europe', Montenegro: 'Europe', Albania: 'Europe',
  Malta: 'Europe', Monaco: 'Europe', Romania: 'Europe', Bulgaria: 'Europe', Estonia: 'Europe', Latvia: 'Europe', Lithuania: 'Europe',
  Serbia: 'Europe', Slovakia: 'Europe', 'Bosnia and Herzegovina': 'Europe', Cyprus: 'Europe', 'Faroe Islands': 'Europe',
  // North America
  'United States': 'North America', Canada: 'North America', Mexico: 'North America', 'Costa Rica': 'North America',
  Panama: 'North America', Guatemala: 'North America', Belize: 'North America', Cuba: 'North America',
  'Dominican Republic': 'North America', Jamaica: 'North America', Bahamas: 'North America', 'Puerto Rico': 'North America',
  Bermuda: 'North America',
  // South America
  Brazil: 'South America', Argentina: 'South America', Chile: 'South America', Peru: 'South America',
  Colombia: 'South America', Ecuador: 'South America', Bolivia: 'South America', Uruguay: 'South America',
  // Africa
  Morocco: 'Africa', Egypt: 'Africa', 'South Africa': 'Africa', Kenya: 'Africa', Tanzania: 'Africa', Namibia: 'Africa',
  Botswana: 'Africa', Rwanda: 'Africa', Uganda: 'Africa', Ghana: 'Africa', Senegal: 'Africa', Tunisia: 'Africa',
  Mauritius: 'Africa', Seychelles: 'Africa', Madagascar: 'Africa', Zimbabwe: 'Africa',
  // Oceania
  Australia: 'Oceania', 'New Zealand': 'Oceania', Fiji: 'Oceania', 'French Polynesia': 'Oceania', Samoa: 'Oceania',
  'Cook Islands': 'Oceania',
  // Antarctica
  Antarctica: 'Antarctica',
};

/** City (or airport code) → country. Lower-case keys. */
const CITIES: Record<string, string> = {};
const add = (country: string, names: string) => names.split(',').forEach((n) => (CITIES[n.trim().toLowerCase()] = country));

add('Italy', 'Positano,Ravello,Capri,Sorrento,Amalfi Coast,Naples');
add('Morocco', 'Imlil,Atlas Mountains');
add('Canada', 'Lake Louise,Jasper,Revelstoke');
add('Argentina', 'El Chaltén,El Chalten,Ushuaia');
add('Chile', 'Puerto Natales,Punta Arenas');
add('Indonesia', 'Uluwatu,Kintamani,Canggu,Seminyak');
add('Mexico', 'Teotihuacán,Teotihuacan');
add('South Africa', 'Stellenbosch,Knysna,Plettenberg Bay,Tsitsikamma,Garden Route');
add('New Zealand', 'Milford Sound,Wanaka,Glenorchy,Te Anau');
add('Peru', 'Aguas Calientes,Ollantaytambo,Pisac,Rainbow Mountain');
add('Japan', 'Tokyo,Kyoto,Osaka,Hiroshima,Nara,Sapporo,Fukuoka,Okinawa,Nagoya,Hakone,Nikko,Kanazawa,Hachiōji,Hachioji,HND,NRT,KIX,ITM');
add('South Korea', 'Seoul,Busan,Jeju,ICN');
add('China', 'Beijing,Shanghai,Xian,Chengdu,Guilin,PEK,PVG');
add('Hong Kong', 'HKG');
add('Taiwan', 'Taipei,TPE');
add('Thailand', 'Bangkok,Chiang Mai,Phuket,Krabi,Koh Samui,BKK');
add('Vietnam', 'Hanoi,Ho Chi Minh City,Saigon,Hoi An,Da Nang,Ha Long Bay,SGN,HAN');
add('Cambodia', 'Siem Reap,Phnom Penh');
add('Singapore', 'SIN');
add('Malaysia', 'Kuala Lumpur,Penang,Langkawi,KUL');
add('Indonesia', 'Bali,Jakarta,Ubud,Lombok,Yogyakarta,DPS');
add('Philippines', 'Manila,Palawan,El Nido,Cebu,Boracay');
add('India', 'Delhi,New Delhi,Mumbai,Goa,Jaipur,Agra,Kerala,Udaipur,DEL,BOM');
add('Nepal', 'Kathmandu,Pokhara');
add('United Arab Emirates', 'Dubai,Abu Dhabi,DXB');
add('Turkey', 'Istanbul,Cappadocia,Antalya,IST');
add('Jordan', 'Amman,Petra,Wadi Rum');
add('Portugal', 'Douro Valley,Vila Nova de Gaia,Lisbon,Porto,Sintra,Cascais,Lagos,Faro,Madeira,Azores,Ericeira,Algarve,LIS,OPO');
add('Spain', 'Madrid,Barcelona,Seville,Granada,Valencia,Malaga,Ibiza,Mallorca,San Sebastian,Bilbao,MAD,BCN');
add('France', 'Paris,Nice,Lyon,Marseille,Bordeaux,Provence,Chamonix,CDG,ORY');
add('Italy', 'Rome,Florence,Venice,Milan,Naples,Amalfi,Positano,Cinque Terre,Sicily,Tuscany,Lake Como,FCO,MXP');
add('Germany', 'Berlin,Munich,Hamburg,Frankfurt,Cologne,FRA,MUC,BER');
add('United Kingdom', 'London,Edinburgh,Manchester,Liverpool,Glasgow,Bath,Oxford,Cambridge,LHR,LGW');
add('Ireland', 'Dublin,Galway,Cork,DUB');
add('Iceland', 'Reykjavík,Reykjavik,Keflavík,Keflavik,Keflavík Airport,Vík,Vik,Skaftafell,Jökulsárlón,Seyðisfjörður,Mývatn,Húsavík,Akureyri,Grindavík,Þingvellir,KEF');
add('Netherlands', 'Amsterdam,Rotterdam,AMS');
add('Belgium', 'Brussels,Bruges,Ghent');
add('Switzerland', 'Zurich,Geneva,Zermatt,Interlaken,Lucerne,ZRH');
add('Austria', 'Vienna,Salzburg,Innsbruck,Hallstatt,VIE');
add('Czechia', 'Prague,PRG');
add('Hungary', 'Budapest');
add('Croatia', 'Dubrovnik,Split,Zagreb,Hvar');
add('Greece', 'Athens,Santorini,Mykonos,Crete,Corfu,Naxos,ATH');
add('Norway', 'Oslo,Bergen,Tromsø,Tromso,Lofoten');
add('Sweden', 'Stockholm,Gothenburg');
add('Denmark', 'Copenhagen,CPH');
add('Finland', 'Helsinki,Rovaniemi');
add('Poland', 'Krakow,Warsaw');
add('Morocco', 'Marrakech,Fes,Chefchaouen,Casablanca,Essaouira');
add('Egypt', 'Cairo,Luxor,Aswan');
add('South Africa', 'Cape Town,Johannesburg,Kruger');
add('Kenya', 'Nairobi,Maasai Mara');
add('Tanzania', 'Zanzibar,Serengeti,Kilimanjaro,Arusha');
add('United States', 'San Diego,Sacramento,Orange County,Palm Springs,Santa Barbara,Minneapolis,Detroit,Philadelphia,Pittsburgh,Charlotte,Raleigh,Tampa,Orlando,Fort Lauderdale,Kansas City,St. Louis,Baltimore,Albuquerque,Tucson,Boise,Oakland,San Jose CA,Los Angeles,New York,New York City,San Francisco,Denver,Chicago,Seattle,Boston,Miami,Las Vegas,Austin,Nashville,New Orleans,Honolulu,Maui,Hawaii,San Diego,Portland,Washington,Atlanta,Dallas,Houston,Phoenix,Salt Lake City,Yosemite,Yellowstone,Grand Canyon,Anchorage,LAX,JFK,SFO,DEN,ORD,SEA,BOS,MIA,LAS,EWR,ATL,DFW,SAN,HNL,SMF,SNA,MSP,DTW,PHL,PHX,CLT,MCO,TPA,FLL,BWI,IAD,DCA,AUS,BNA,MSY,PDX,SLC');
add('Canada', 'Toronto,Vancouver,Montreal,Quebec City,Banff,Calgary,Whistler,YYZ,YVR');
add('Mexico', 'Mexico City,Cancun,Tulum,Oaxaca,Playa del Carmen,Puerto Vallarta,Cabo San Lucas,Guadalajara,MEX,CUN');
add('Costa Rica', 'San José,San Jose,Arenal,Monteverde,Manuel Antonio');
add('Peru', 'Lima,Cusco,Machu Picchu,Sacred Valley');
add('Brazil', 'Rio de Janeiro,São Paulo,Sao Paulo,Florianópolis,Salvador,Iguazu');
add('Argentina', 'Buenos Aires,Mendoza,Bariloche,Patagonia,El Calafate');
add('Chile', 'Santiago,Valparaíso,Atacama,Torres del Paine');
add('Colombia', 'Bogotá,Bogota,Medellín,Medellin,Cartagena');
add('Ecuador', 'Quito,Galápagos,Galapagos');
add('Australia', 'Blue Mountains,Palm Beach,Hunter Valley,Manly,Bondi,Katoomba,Byron Bay,Sydney,Melbourne,Brisbane,Cairns,Perth,Adelaide,Gold Coast,Uluru,SYD,MEL');
add('New Zealand', 'Auckland,Queenstown,Wellington,Christchurch,Rotorua,AKL');
// Towns and regions used by the sample trips.
add('Japan', 'Niseko,Takayama,Shirakawa-go');
add('Taiwan', 'Jiufen');
add('Thailand', 'Koh Lanta');
add('Vietnam', 'Hue,Ninh Binh');
add('Indonesia', 'Sanur,Nusa Penida,Gili Air,Gili Trawangan');
add('Philippines', 'Coron');
add('India', 'Kochi,Munnar,Alleppey');
add('Sri Lanka', 'Colombo,Kandy,Ella,Sigiriya,Yala,Mirissa');
add('Nepal', 'Nayapul,Ghandruk,Chhomrong,Dovan,Bamboo,Jhinu Danda,Machapuchare Base Camp,Annapurna Base Camp');
add('Maldives', 'Malé,Male,Baa Atoll');
add('Oman', 'Muscat,Nizwa,Wadi Shab,Wahiba Sands,Jebel Shams');
add('Jordan', 'Aqaba,Dead Sea');
add('Georgia', 'Tbilisi,Kazbegi,Sighnaghi');
add('France', 'Versailles,Disneyland Paris,Avignon,Gordes,Roussillon,Valensole,Saint-Paul-de-Vence,Normandy,Bayeux,Mont-Saint-Michel');
add('Monaco', 'Monte Carlo');
add('United Kingdom', 'Glencoe,Fort William,Isle of Skye,Inverness');
add('Ireland', 'Connemara,Doolin,Cliffs of Moher,Dingle,Killarney,Howth');
add('Italy', 'Palermo,Cefalù,Taormina,Mount Etna,Syracuse,Noto,Catania,Pienza,Montalcino,Montepulciano,Val d’Orcia,Siena,Dolomites,Cortina d’Ampezzo,Val Gardena');
add('Spain', 'Costa Brava,Figueres,Córdoba,Cordoba,Ronda,Palma');
add('Portugal', 'Ponta Delgada');
add('Netherlands', 'Lisse');
add('Croatia', 'Plitvice');
add('Greece', 'Paros');
add('Norway', 'Flåm,Bodø,Svolvær');
add('Switzerland', 'Lauterbrunnen,St. Moritz');
add('Morocco', 'Aït Benhaddou,Dades Gorge,Merzouga');
add('Egypt', 'Edfu');
add('Tanzania', 'Ngorongoro,Stone Town,Paje');
add('South Africa', 'Franschhoek,Hermanus,Gansbaai');
add('Namibia', 'Windhoek,Sossusvlei,Swakopmund,Damaraland,Etosha');
add('United States', 'Monterey,Carmel,Big Sur,Santa Barbara,Zion,Bryce Canyon,Moab,Arches,Big Island,Kona,Bozeman,Grand Teton');
add('Mexico', 'Valladolid,Chichén Itzá,Bacalar');
add('Cuba', 'Havana,Viñales,Trinidad');
add('Colombia', 'Guatapé');
add('Ecuador', 'Santa Cruz Island,Isabela Island');
add('Chile', 'Calama,San Pedro de Atacama,Pudeto');
add('Bolivia', 'Uyuni,La Paz,Eduardo Avaroa Reserve');
add('Australia', 'Alice Springs,Kings Canyon,Great Ocean Road,Port Douglas,Daintree');
add('New Zealand', 'Coromandel,Matamata,Taupo,Tongariro');
add('Fiji', 'Nadi,Mamanuca Islands,Yasawa Islands');
add('French Polynesia', 'Tahiti,Papeete,Moorea,Bora Bora');
// Towns and regions used by the world sample trips.
add('United States', 'Anaheim,Asheville,Bar Harbor,Big Bear Lake,Catalina Island,Charleston,Crater Lake,Death Valley,Denali,Estes Park,Fredericksburg,Friday Harbor,Glacier National Park,Jackson Hole,Joshua Tree,Julian,Juneau,Kauai,Key Largo,Key West,Lake Tahoe,Mammoth Lakes,Marfa,Memphis,Nantucket,Napa,North Shore,Ojai,Park City,Provincetown,San Antonio,Santa Fe,Savannah,Scottsdale,Sedona,Sequoia National Park,Stowe,Temecula');
add('Puerto Rico', 'San Juan');
add('Canada', 'Baddeck,Halifax,Tofino,Victoria');
add('Mexico', 'Ensenada,Isla Mujeres,Los Cabos,Mérida,Merida,San Miguel de Allende,Todos Santos,Valle de Guadalupe');
add('Guatemala', 'Antigua Guatemala,Lake Atitlán,Lake Atitlan');
add('Costa Rica', 'Tamarindo');
add('Panama', 'Panama City,Guna Yala');
add('Bahamas', 'Nassau');
add('Jamaica', 'Negril');
add('Peru', 'Arequipa,Colca Canyon');
add('Colombia', 'Salento');
add('Uruguay', 'Montevideo,Colonia del Sacramento');
add('United Kingdom', 'Belfast,St Ives,York');
add('France', 'Annecy');
add('Belgium', 'Antwerp');
add('Italy', 'Alba,Puglia,Turin,Verona');
add('Malta', 'Valletta');
add('Greece', 'Chania,Heraklion,Thessaloniki');
add('Slovenia', 'Bled,Ljubljana');
add('Slovakia', 'Bratislava');
add('Austria', 'St. Anton');
add('Romania', 'Bucharest,Brașov,Brasov');
add('Bulgaria', 'Sofia');
add('Serbia', 'Belgrade');
add('Bosnia and Herzegovina', 'Sarajevo,Mostar');
add('Montenegro', 'Kotor');
add('Albania', 'Tirana,Berat,Ksamil');
add('Poland', 'Gdańsk,Gdansk');
add('Estonia', 'Tallinn');
add('Latvia', 'Riga');
add('Lithuania', 'Vilnius');
add('Faroe Islands', 'Tórshavn,Torshavn');
add('Cyprus', 'Polis');
add('Azerbaijan', 'Baku');
add('Qatar', 'Doha');
add('Oman', 'Salalah');
add('India', 'Hampi,Jodhpur,Varanasi');
add('Sri Lanka', 'Galle');
add('Bhutan', 'Paro,Thimphu');
add('Laos', 'Luang Prabang');
add('Vietnam', 'Sapa');
add('Philippines', 'Siargao');
add('Indonesia', 'Labuan Bajo');
add('Japan', 'Takijiri,Chikatsuyu,Takahara,Yunomine');
add('Ghana', 'Accra');
add('Rwanda', 'Kigali,Volcanoes National Park');
add('Zimbabwe', 'Victoria Falls');
add('Australia', 'Hobart,Freycinet,Apollo Bay,Lorne,Port Fairy');
add('New Zealand', 'Kaikōura,Kaikoura,Paihia,Wānaka');
add('Fiji', 'Coral Coast');
// Towns used by the Europe sample trips.
add('France', 'Amboise,Strasbourg');
add('Germany', 'Berchtesgaden,Nuremberg');
add('Italy', 'Bologna,Bolzano,Lake Garda,Ortisei');
add('Poland', 'Kraków,Zakopane');
add('Spain', 'San Sebastián');
add('Cook Islands', 'Rarotonga');
add('Antarctica', 'Antarctic Peninsula');

export type PlaceInfo = { country?: string; continent?: Continent };

/** Looks a typed place up: "Kyoto" → Japan, Asia. Accepts "City, Country" too. */
export function placeInfo(place: string): PlaceInfo {
  const raw = place.trim();
  if (!raw) return {};
  const parts = raw.split(',').map((p) => p.trim());
  for (const part of [...parts].reverse()) {
    const country = Object.keys(COUNTRIES).find((c) => c.toLowerCase() === part.toLowerCase());
    if (country) return { country, continent: COUNTRIES[country] };
  }
  for (const part of parts) {
    const country = CITIES[part.toLowerCase()];
    if (country) return { country, continent: COUNTRIES[country] };
  }
  return {};
}
