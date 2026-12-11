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
  Uzbekistan: 'Asia', Georgia: 'Europe', Azerbaijan: 'Asia', Bhutan: 'Asia', Macau: 'Asia', Armenia: 'Asia', Kazakhstan: 'Asia',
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
  Bermuda: 'North America', Nicaragua: 'North America', 'El Salvador': 'North America', Honduras: 'North America',
  'Cayman Islands': 'North America', 'Turks and Caicos': 'North America', Aruba: 'North America', Barbados: 'North America',
  'Antigua and Barbuda': 'North America', 'Saint Lucia': 'North America', Dominica: 'North America',
  // South America
  Brazil: 'South America', Argentina: 'South America', Chile: 'South America', Peru: 'South America',
  Colombia: 'South America', Ecuador: 'South America', Bolivia: 'South America', Uruguay: 'South America',
  // Africa
  Morocco: 'Africa', Egypt: 'Africa', 'South Africa': 'Africa', Kenya: 'Africa', Tanzania: 'Africa', Namibia: 'Africa',
  Botswana: 'Africa', Rwanda: 'Africa', Uganda: 'Africa', Ghana: 'Africa', Senegal: 'Africa', Tunisia: 'Africa',
  Mauritius: 'Africa', Seychelles: 'Africa', Madagascar: 'Africa', Zimbabwe: 'Africa', Zambia: 'Africa',
  Mozambique: 'Africa', Ethiopia: 'Africa', "Côte d'Ivoire": 'Africa', Nigeria: 'Africa', 'Cape Verde': 'Africa',
  // Oceania
  Australia: 'Oceania', 'New Zealand': 'Oceania', Fiji: 'Oceania', 'French Polynesia': 'Oceania', Samoa: 'Oceania',
  'Cook Islands': 'Oceania', Vanuatu: 'Oceania', 'New Caledonia': 'Oceania',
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

// Towns used by the globe sample trips.
add('Puerto Rico', 'Vieques');
add('United States', 'Alta,Bend,Big Sky,Borrego Springs,Breckenridge,Capitol Reef National Park,Carlsbad,Charlottesville,Clarksdale,Crater Lake National Park,Duluth,Ely,Galveston,Gatlinburg,Gettysburg,Grand Marais,Grand Teton National Park,Hood River,Hudson,Jackson,Joshua Tree National Park,Baileys Harbor,Kalaloch,Lake Powell,Mackinac Island,Miami Beach,Mount Rainier,Ojo Caliente,Olympic National Park,Paso Robles,Pismo Beach,Seward,Shenandoah National Park,Springdale,St. Augustine,St. George,Sun Valley,Taos,Taos Ski Valley,Telluride,Three Sisters Wilderness,Williamsburg');
add('Canada', 'Baie-Saint-Paul,Kelowna,Lake O\'Hara,Mont-Tremblant,Niagara-on-the-Lake,Tadoussac,Thunder Bay,Waterton Park,Yellowknife');
add('Mexico', 'Copper Canyon,Creel,Cozumel,Guanajuato,Holbox,Huatulco,Mazatlán,Mazunte,Palenque,Puebla,Puerto Escondido,San Cristóbal de las Casas,San Ignacio Lagoon,Sayulita');
add('Belize', 'Caye Caulker,San Ignacio,San Pedro');
add('Guatemala', 'Flores');
add('Costa Rica', 'Guanacaste,La Fortuna,Osa Peninsula');
add('Panama', 'Bocas del Toro');
add('Nicaragua', 'Ometepe');
add('El Salvador', 'El Tunco');
add('Honduras', 'Roatán');
add('Dominican Republic', 'Las Terrenas,Samaná');
add('Bahamas', 'Great Exuma');
add('Cayman Islands', 'Grand Cayman');
add('Turks and Caicos', 'Providenciales');
add('Aruba', 'Aruba');
add('Barbados', 'Barbados');
add('Antigua and Barbuda', 'Antigua');
add('Saint Lucia', 'Soufrière');
add('Dominica', 'Dominica');
add('Colombia', 'Barichara,Minca,Tayrona National Park,Villa de Leyva');
add('Ecuador', 'Cuenca,Mindo,Otavalo');
add('Peru', 'Amazon,Huacachina,Huaraz,Máncora,Paracas,Puno');
add('Bolivia', 'Madidi National Park,Sucre');
add('Brazil', 'Anavilhanas,Barreirinhas,Bonito,Búzios,Fernando de Noronha,Jericoacoara,Pantanal,Paraty,Trancoso');
add('Argentina', 'Cafayate,Iguazú,Puerto Madryn,Salta,San Martín de los Andes,Uco Valley');
add('Chile', 'Chiloé,Easter Island,Elqui Valley,Portillo,Pucón,Puerto Río Tranquilo,Puyuhuapi,Valle Nevado');
add('Uruguay', 'José Ignacio');
add('France', 'Beaune,Biarritz,Bonifacio,Colmar,Dinard,Marne-la-Vallée,Reims,Saint-Malo,Sarlat-la-Canéda');
add('Spain', 'Arcos de la Frontera,Cádiz,Cangas de Onís,Deià,Fuerteventura,Lanzarote,Menorca,Oviedo,Tenerife');
add('Portugal', 'Comporta,Sagres');
add('Italy', 'Costa Smeralda,Lago di Braies,Matera,Portofino,Vernazza,Vulcano');
add('United Kingdom', 'Betws-y-Coed,Bushmills,Grasmere,Islay,Isle of Mull');
add('Ireland', 'Donegal,Kilkenny,Westport');
add('Germany', 'Bad Schandau,Dresden,Garmisch-Partenkirchen');
add('Switzerland', 'Grindelwald');
add('Austria', 'Dürnstein,Kitzbühel');
add('Czechia', 'Český Krumlov');
add('Poland', 'Wrocław');
add('Hungary', 'Tihany');
add('Slovenia', 'Piran');
add('Croatia', 'Rovinj');
add('Montenegro', 'Žabljak');
add('Romania', 'Sibiu');
add('Denmark', 'Bornholm,Skagen');
add('Sweden', 'Sandhamn');
add('Norway', 'Geiranger,Longyearbyen,Reine,Stavanger,Trysil,Ålesund');
add('Finland', 'Saariselkä');
add('Iceland', 'Höfn');
add('Georgia', 'Gudauri,Stepantsminda');
add('Armenia', 'Yerevan');
add('Kazakhstan', 'Almaty');
add('Uzbekistan', 'Bukhara,Samarkand');
add('Saudi Arabia', 'AlUla');
add('United Arab Emirates', 'Ras Al Khaimah');
add('Oman', 'Musandam');
add('India', 'Amritsar,Coorg,Darjeeling,Havelock Island,Jaisalmer,Kalpa,Kaza,Kaziranga,Leh,Manali,Mysuru,Pangong Lake,Puducherry,Rishikesh,Shimla');
add('Nepal', 'Khumbu');
add('China', 'Hangzhou,Harbin,Lijiang,Tiger Leaping Gorge,Xi\'an,Yangshuo,Zhangjiajie');
add('Taiwan', 'Tainan,Taroko');
add('South Korea', 'Gangneung,Gyeongju,Sokcho');
add('Japan', 'Beppu,Furano,Hakuba,Ishigaki,Kawaguchiko,Kinosaki Onsen,Koyasan,Nagasaki,Naoshima,Nozawa Onsen,Yakushima,Yufuin');
add('Thailand', 'Cheow Lan Lake,Chiang Khong,Chiang Rai,Khao Sok,Koh Lipe,Koh Phangan,Pai');
add('Laos', 'Pakbeng');
add('Vietnam', 'Con Dao,Da Lat,Mui Ne,Phu Quoc');
add('Malaysia', 'Cameron Highlands,Kota Kinabalu,Mabul,Malacca,Mount Kinabalu');
add('Indonesia', 'Bromo,Kuta,Nusa Lembongan,Raja Ampat,Sumba');
add('Philippines', 'Bohol');
add('Australia', 'Airlie Beach,Barossa Valley,Cape Le Grand National Park,Cooktown,Cradle Mountain,Daylesford,Jervis Bay,K\'gari,Kakadu,Kangaroo Island,Lady Elliot Island,Lakefield National Park,Lord Howe Island,Margaret River,Monkey Mia,Moreton Island,Mornington Peninsula,Ningaloo,Noosa,Thredbo,Whitsunday Islands,Broome');
add('New Zealand', 'Abel Tasman National Park,Akaroa,Aoraki Mount Cook,Blenheim,Fiordland National Park,Hanmer Springs,Methven,Otago Peninsula,Queen Charlotte Sound,Rakiura National Park,Routeburn Track,South Island,Stewart Island,Tongariro National Park,Waiheke Island,Whanganui National Park');
add('Cook Islands', 'Aitutaki');
add('Fiji', 'Malolo Island');
add('Vanuatu', 'Port Vila,Tanna');
add('New Caledonia', 'Isle of Pines,Nouméa');
add('Morocco', 'Dakhla,Skoura,Taghazout,Tangier');
add('Tunisia', 'Djerba,Sidi Bou Said');
add('Egypt', 'Dahab');
add('Senegal', 'Dakar,Saint-Louis');
add('Ghana', 'Elmina,Mole National Park');
add("Côte d'Ivoire", 'Abidjan');
add('Nigeria', 'Victoria Island');
add('Cape Verde', 'Sal');
add('Ethiopia', 'Gondar,Simien Mountains National Park');
add('Kenya', 'Amboseli,Diani Beach,Lamu,Samburu');
add('Uganda', 'Bwindi,Entebbe');
add('Rwanda', 'Gisenyi');
add('Seychelles', 'La Digue,Praslin');
add('Madagascar', 'Andasibe,Antananarivo,Morondava');
add('Mozambique', 'Bazaruto Island,Tofo');
add('Zambia', 'Livingstone,South Luangwa');
add('Botswana', 'Kasane,Makgadikgadi Pans,Okavango Delta');
add('Namibia', 'Etosha National Park,Sesriem');
add('South Africa', 'Cederberg,Drakensberg,Kruger National Park,Madikwe Game Reserve,Sun City');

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
