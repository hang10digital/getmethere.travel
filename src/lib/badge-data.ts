/**
 * Hand-kept lists the travel badges match plans and places against (src/lib/badges.ts): high places with
 * their height, named deserts, national parks known by their short name, and the words that say a plan is a
 * castle, a show, a dive... Matching is on a plan's title and the place it's at, never its notes.
 */

/** Cities and peaks high above the sea: "CC Name" with height in metres. Cities match the trip's places, peaks the plans. */
export const HIGH_CITIES: [string, number][] = [
  ['BO El Alto', 4150], ['BO Potosí', 4090], ['PE Puno', 3827], ['BO Uyuni', 3656], ['CN Lhasa', 3656], ['BO La Paz', 3640],
  ['IN Leh', 3500], ['NP Namche Bazaar', 3440], ['PE Cusco', 3399], ['CN Shangri-La', 3160], ['US Leadville', 3094], ['PE Huaraz', 3052],
  ['US Breckenridge', 2926], ['EC Quito', 2850], ['BO Sucre', 2810], ['PE Cajamarca', 2750], ['US Telluride', 2667], ['MX Toluca', 2660],
  ['CO Bogotá', 2640], ['EC Cuenca', 2560], ['US Vail', 2476], ['US Aspen', 2405], ['US Mammoth Lakes', 2400], ['CL San Pedro de Atacama', 2407],
  ['ET Addis Ababa', 2355], ['PE Arequipa', 2335], ['BT Thimphu', 2334], ['ER Asmara', 2325], ['IN Shimla', 2276], ['CN Xining', 2275],
  ['YE Sanaa', 2250], ['MX Mexico City', 2240], ['IN Ooty', 2240], ['MX San Cristóbal de las Casas', 2200], ['US Park City', 2134],
  ['US Taos', 2124], ['US Flagstaff', 2106], ['IN Manali', 2050], ['IN Darjeeling', 2042], ['US Santa Fe', 1940], ['US Jackson', 1901],
  ['US South Lake Tahoe', 1900], ['LK Nuwara Eliya', 1868], ['CH St. Moritz', 1822], ['KE Nairobi', 1795], ['ZA Johannesburg', 1753],
  ['MA Ifrane', 1665], ['CH Zermatt', 1620], ['US Denver', 1609], ['MX Oaxaca', 1555], ['GT Antigua Guatemala', 1530], ['GT Guatemala City', 1500],
];

/** Peaks, passes and lookouts people go up on a trip, matched in plan names. */
export const HIGH_SIGHTS: { name: string; m: number; match: RegExp }[] = [
  { name: 'Kilimanjaro', m: 5895, match: /\bkilimanjaro\b/ },
  { name: 'Everest Base Camp', m: 5364, match: /\beverest base camp\b/ },
  { name: 'Rainbow Mountain', m: 5200, match: /\b(rainbow mountain|vinicunca)\b/ },
  { name: 'Pikes Peak', m: 4302, match: /\bpikes? peak\b/ },
  { name: 'Mauna Kea', m: 4207, match: /\bmauna kea\b/ },
  { name: 'Aiguille du Midi', m: 3842, match: /\baiguille du midi\b/ },
  { name: 'Matterhorn Glacier Paradise', m: 3883, match: /\b(matterhorn glacier paradise|klein matterhorn)\b/ },
  { name: 'Mount Fuji', m: 3776, match: /\b(mount fuji|mt\.? fuji|fuji ?san) (summit|climb|hike)\b/ },
  { name: 'Teide', m: 3715, match: /\b(teide cable car|teide summit|pico del teide)\b/ },
  { name: 'Jungfraujoch', m: 3454, match: /\bjungfraujoch\b/ },
  { name: 'Haleakalā', m: 3055, match: /\bhaleakal[aā]\b/ },
  { name: 'Titlis', m: 3020, match: /\b(mount )?titlis\b/ },
  { name: 'Zugspitze', m: 2962, match: /\bzugspitze\b/ },
  { name: 'Machu Picchu', m: 2430, match: /\bmachu picchu\b/ },
];

/** The world's named deserts, each with the places in it people name in plans. */
export const DESERTS: { name: string; match: RegExp }[] = [
  { name: 'Sahara', match: /\b(sahara|merzouga|erg chebbi|siwa)\b/ },
  { name: 'Arabian', match: /\b(wadi rum|empty quarter|rub al khali|wahiba|desert safari|liwa)\b/ },
  { name: 'Mojave', match: /\b(mojave|death valley|joshua tree)\b/ },
  { name: 'Sonoran', match: /\b(sonoran|anza[- ]borrego|saguaro|organ pipe)\b/ },
  { name: 'Chihuahuan', match: /\b(chihuahuan|white sands|big bend)\b/ },
  { name: 'Atacama', match: /\b(atacama|valle de la luna|moon valley)\b/ },
  { name: 'Gobi', match: /\bgobi\b/ },
  { name: 'Namib', match: /\b(namib|sossusvlei|deadvlei)\b/ },
  { name: 'Kalahari', match: /\bkalahari\b/ },
  { name: 'Thar', match: /\b(thar|jaisalmer|sam sand dunes)\b/ },
  { name: 'Negev', match: /\b(negev|ramon crater|makhtesh ramon)\b/ },
  { name: 'Australian outback', match: /\b(uluru|kata tjuta|simpson desert|great victoria desert|red centre)\b/ },
  { name: 'Taklamakan', match: /\btaklamakan\b/ },
  { name: 'Sinai', match: /\b(sinai|mount sinai)\b/ },
  { name: 'Great Basin', match: /\b(great basin|black rock desert)\b/ },
];

/** National parks often named without the words "national park". */
export const PARK_NAMES =
  'yosemite,yellowstone,zion,grand canyon,arches,bryce canyon,joshua tree,death valley,glacier national,banff,jasper,sequoia,kings canyon,' +
  'rocky mountain national,acadia,great smoky,everglades,kruger,serengeti,torres del paine,redwood,denali,grand teton,canyonlands,' +
  'capitol reef,mesa verde,saguaro,big bend,shenandoah,white sands,olympic national,mount rainier,crater lake,haleakala,hawaii volcanoes,' +
  'sossusvlei,etosha,chobe,masai mara,ngorongoro,fiordland,tongariro,kakadu,plitvice,cinque terre,lake district,snowdonia,peak district';

/** Kinds of things to do, told by the words in a plan's name or place. `not` rules out look-alikes. */
export const EXPERIENCES: { id: string; match: RegExp; not?: RegExp }[] = [
  { id: 'theme-parks', match: /\b(theme park|amusement park|disney\w*|universal studios|legoland|six flags|water ?park|tivoli|knott'?s berry farm|cedar point|europa.park|port ?aventura)\b/ },
  { id: 'wineries', match: /\b(winer(y|ies)|vineyards?|wine tasting|wine estate|bodegas?|cellar door|champagne house|wine country)\b/ },
  { id: 'hot-springs', match: /\b(hot springs?|onsen|thermal (baths?|springs?|pools?)|hammam|banya|bath ?house|blue lagoon|sky lagoon|spa)\b/ },
  { id: 'castles', match: /\b(castles?|ch[aâ]teau|schloss|castillo|alc[aá]zar|palaces?|palacio|palazzo|fortress|citadel|kremlin)\b/ },
  { id: 'volcanoes', match: /\b(volcan\w*|crater|caldera|etna|vesuvius|kilauea|stromboli|teide|bromo|cotopaxi|arenal|haleakal[aā]|mauna (loa|kea)|krakatoa|mount st\.? helens)\b/ },
  { id: 'waterfalls', match: /(waterfalls?|\bfalls\b|\bcascadas?\b|\bcataratas\b|foss\b|\bcascade falls\b)/ },
  { id: 'markets', match: /\b(markets?|mercado|march[eé]|bazaars?|souks?|flea market|night market|markthalle|food hall)\b/, not: /\b(stock market|supermarket|market street)\b/ },
  { id: 'shows', match: /\b(concerts?|theat(re|er)|opera|musicals?|ballet|broadway|west end|gigs?|symphony|philharmonic|comedy club|cabaret|flamenco show|live music)\b/ },
  { id: 'sports', match: /\b(stadium|ballpark|arena|grand prix|world cup|olympics?|baseball|football|soccer|basketball|hockey|cricket|rugby|tennis|nfl|nba|mlb|nhl|formula ?1|f1|sumo|bullfight)\b/ },
  { id: 'gardens', match: /\b(gardens?|botanic(al)?|arboretum|jard[ií]n|giardino|kew)\b/, not: /\b(beer garden|square garden|olive garden)\b/ },
  { id: 'zoos', match: /\b(zoo|aquarium|safari park|wildlife park|oceanarium|sea ?world|sanctuary)\b/ },
  { id: 'diving', match: /\b(scuba|div(e|es|ing)|snorkel\w*|freediv\w*)\b/, not: /\b(dive bar|deep dive|sky ?div\w*)\b/ },
  { id: 'ski', match: /\b(ski(ing)?|snowboard\w*|slopes|ski resort|apr[eè]s)\b/, not: /\b(jet ski\w*|water ?ski\w*)\b/ },
  { id: 'surf', match: /\b(surf\w*)\b/, not: /\b(surf (and|&|n) turf|surfside)\b/ },
  { id: 'sacred', match: /\b(temples?|cathedral|mosque|basilica|shrines?|monaster(y|ies)|church|pagoda|synagogue|abbey|chapel|stupa|wat|duomo|sagrada)\b/ },
  { id: 'paddling', match: /\b(kayak\w*|canoe\w*|paddle ?board\w*|sup|raft(ing)?|white ?water)\b/ },
  { id: 'wildlife', match: /\b(safari|whales?|whale watching|wildlife|game drives?|penguins?|gorillas?|sea turtles?|bird ?watching|dolphins?|orcas?|elephants?)\b/, not: /\b(zoo|aquarium|safari park|wildlife park|sea ?world)\b/ },
  { id: 'festivals', match: /\b(festivals?|\w+fest|carnival|carnaval|mardi gras|fiesta|feria|coachella|burning man|day of the dead|songkran|diwali|hanami)\b/ },
  { id: 'cooking', match: /\b(cooking (class|classes|lesson|school)|cookery|culinary class|pasta making|sushi making|dumpling making)\b/ },
  { id: 'scenic-flights', match: /\b(helicopter|heli ?tour|seaplane|floatplane|hot ?air balloon|balloon (ride|flight)|scenic flight|glider|gliding)\b/ },
  { id: 'cable-cars', match: /\b(cable ?car|gondola|funicular|cog railway|rack railway|aerial tram(way)?|telef[eé]rico|seilbahn|ropeway|tramway to)\b/, not: /\b(gondola (ride|tour)|venice)\b/ },
  { id: 'cycling', match: /\b(bike (tour|ride|rental|hire)|cycling|cycle (tour|path|route)|bicycle|e-?bikes?|mountain bik\w*|velo)\b/ },
  { id: 'coffee', match: /\b(coffee|espresso|roaster(y|ies)|tea ?house|tea ceremony|matcha|high tea|afternoon tea|tea room)\b/ },
  { id: 'breweries', match: /\b(brewer(y|ies)|brewpub|taproom|tap room|distiller(y|ies)|whisk(e)?y tasting|beer tasting|sake (brewery|tasting)|cider(y| house)|mezcaler[ií]a)\b/ },
  { id: 'bookshops', match: /\b(book ?shops?|book ?stores?|librar(y|ies)|librer[ií]a|livraria|bouquinistes)\b/ },
  { id: 'caves', match: /\b(caves?|caverns?|grotto|grotte|cueva|lava tube|glowworm)\b/, not: /\b(cenote|ice cave|cave (bar|restaurant|hotel))\b/ },
  { id: 'glaciers', match: /\b(glaciers?|ice ?cave|icefields?|ice field|glacier hike|gletscher)\b/ },
  { id: 'canyons', match: /\b(canyons?|gorges?|ca[ñn][oó]n|slot canyon|ravine)\b/, not: /\b(canyoning|grand canyon village)\b/ },
  { id: 'lighthouses', match: /\b(lighthouses?|light ?house|faro|phare|leuchtturm)\b/ },
  { id: 'viewpoints', match: /\b(observation deck|viewpoints?|lookouts?|sky ?deck|mirador|belvedere|top of the rock|summit one|the edge|the shard|sky ?tree|tokyo tower|cn tower|space needle|observatory deck|view from)\b/ },
  { id: 'ruins', match: /\b(ruins?|archaeolog\w*|ancient|acropolis|roman forum|pompeii|herculaneum|ephesus|delphi|tikal|teotihuac[aá]n|chichen|palenque|angkor|bagan|hampi|ollantaytambo|knossos|amphitheat(re|er))\b/ },
  { id: 'street-art', match: /\b(street art|graffiti|murals?|wynwood walls|east side gallery)\b/ },
  { id: 'golf', match: /\b(golf|tee time|driving range|links course)\b/, not: /\b(mini ?golf|crazy golf|golf cart)\b/ },
  { id: 'climbing', match: /\b(climbing|bouldering|via ferrata|klettersteig|abseil\w*|rappel\w*|rock climb\w*)\b/, not: /\b(bridge ?climb|stair climb)\b/ },
  { id: 'adrenaline', match: /\b(sky ?div\w*|bungee|bungy|zip ?lin(e|ing)|paraglid\w*|hang ?glid\w*|canyoning|cliff jump\w*|base jump\w*|wing ?suit|bridge ?climb|edgewalk|sky ?swing)\b/ },
  { id: 'horses', match: /\b(horse ?riding|horseback|trail ride|pony trek\w*|equestrian|horse trek\w*|ride horses)\b/ },
  { id: 'fishing', match: /\b(fishing|fly fish\w*|angling|deep sea fish\w*|fishing charter)\b/ },
  { id: 'sailing', match: /\b(sailing|catamaran|yacht|sunset cruise|boat (tour|trip|ride)|junk boat|dhow|felucca|gulet|harbou?r cruise|river cruise|longtail boat)\b/ },
  { id: 'northern-lights', match: /\b(northern lights|aurora (borealis|australis|hunt\w*|tour)|southern lights|aurora)\b/ },
  { id: 'stargazing', match: /\b(stargazing|star ?gazing|stars? tour|dark ?sky|night sky|observatory|astro ?tour)\b/, not: /\b(observatory deck|griffith observatory)\b/ },
  { id: 'workshops', match: /\b(pottery|ceramics class|painting class|dance (class|lesson)|salsa (class|lesson)|tango (class|lesson)|calligraphy|glass ?blowing|perfume making|craft workshop|weaving|language (class|lesson)|workshop|art class|jewell?ery making)\b/, not: /\b(cooking|surf|ski)\b/ },
  { id: 'snow-days', match: /\b(dog ?sled\w*|husky (ride|safari|sled\w*)|snowshoe\w*|snowmobile|ice skating|sledg?ing|tobogg?an\w*|ice fishing|reindeer)\b/ },
  { id: 'jungle', match: /\b(jungle|rain ?forest|cloud forest|canopy walk|amazon (tour|lodge|trip)|mangroves?)\b/ },
  { id: 'island-days', match: /\b(island|isla|isle|ilha|[iî]le|insel|nusa|koh|ko|gili)\b/, not: /\b(rhode island|long island city|island (hotel|resort|inn))\b/ },
  { id: 'volunteering', match: /\b(volunteer\w*|beach clean\w*|charity|community project|conservation project|animal shelter)\b/ },
  { id: 'shopping', match: /\b(shopping|outlets?|department store|boutiques|souvenirs?|galleries lafayette|harrods|mall)\b/ },
  { id: 'karaoke', match: /\b(karaoke|noraebang|sing ?along)\b/ },
  { id: 'wild-swimming', match: /\b(cenotes?|natural pools?|swimming hole|rock pools?|wild swim\w*|sea pool|ocean pool|tidal pool|lagoon swim|piscinas? naturales?|giola)\b/ },
  { id: 'off-road', match: /\b(atv|quad bik\w*|jeep (tour|safari)|4x4|dune bash\w*|dune buggy|buggy (tour|ride)|off-?road\w*|side ?by ?side)\b/ },
  { id: 'tastings', match: /\b(chocolate|cheese|olive oil|honey|truffle (hunt\w*|tasting)|patisserie|pastry class|gelato)\b/, not: /\b(cheesecake factory)\b/ },
  { id: 'farms', match: /\b(farms?|orchards?|ranch|berry picking|apple picking|fruit picking|lavender (fields?|farm)|tea plantation|coffee (plantation|farm|finca)|finca|agriturismo)\b/, not: /\b(farmers'? market|farm to table)\b/ },
  { id: 'race-day', match: /\b(marathon|half marathon|10 ?k|5 ?k|parkrun|triathlon|fun run|ironman|trail race|ultra ?run)\b/ },
  { id: 'wellness', match: /\b(yoga|retreat|meditation|wellness|pilates|breathwork|sound bath|tai chi|qigong)\b/ },
  { id: 'film-locations', match: /\b(filming locations?|film locations?|movie locations?|studio tour|harry potter|warner bros\.?|hobbiton|game of thrones|star wars|sex and the city|friends apartment|lord of the rings)\b/ },
  { id: 'ghost-tours', match: /\b(ghost (tour|walk|hunt\w*)|haunted|catacombs?|vampire|crypts?|underground city|ossuary|bone church)\b/ },
  { id: 'bridges', match: /\b(bridges?|ponte|puente|pont neuf|pont des arts|stari most|charles bridge)\b/, not: /\b(bridge ?climb|bridgerton|bridge (street|road|hotel|club|inn))\b/ },
  { id: 'cemeteries', match: /\b(cemeter(y|ies)|necropolis|graveyard|mausoleum|p[eè]re lachaise|recoleta)\b/ },
  { id: 'golden-hours', match: /\b(sunrise|sunset)\b/, not: /\b(sunset (blvd|boulevard|strip|cliffs|beach)|sunrise (hotel|inn))\b/ },
  { id: 'lakes', match: /\b(lakes?|lago|loch|lac)\b/, not: /\b(lake (city|forest|tahoe resort|placid club)|lakeview|salt lake city|lake street)\b/ },
  { id: 'city-parks', match: /\b(park|parque|parc|jardin du luxembourg|tiergarten|central park|hyde park|retiro)\b/, not: /\b(park (hyatt|plaza|hotel|inn|lane|avenue|ave|street|st|road|rd|royal|place|terrace)|parkside|national|theme|water|amusement|car|parking|safari|state|skate|trampoline|ball ?park|wildlife|holiday|business|retail|caravan|rv|trailer|marine|regional|provincial|forest|nature|disney\w*|universal)\b/ },
];

/** Countries with no coastline (UN members and observers). */
export const LANDLOCKED = 'AF AD AM AT AZ BY BT BO BW BF BI CF TD CZ SZ ET HU KZ KG LA LS LI LU MW ML MD MN NP NE MK PY RW SM RS SK SS CH TJ TM UG UZ VA ZM ZW';

/** Countries with a monarch as head of state, the Commonwealth realms included. */
export const MONARCHIES =
  'AD AG AU BS BH BZ BE BT BN KH CA DK SZ GD JP JO KW LS LI LU MY MC MA NL NZ NO OM PG QA KN LC VC SA SB ES SE TH TO TV AE GB JM VA';

/** Where they drive on the left. */
export const LEFT_DRIVING =
  'GB IE MT CY JP AU NZ ZA IN TH MY SG ID LK BD NP PK BT KE TZ UG ZM ZW BW NA MZ MW LS SZ JM BS BB TT GY SR MU MV BN FJ PG WS TO AG DM GD KN LC VC SC SB TL KI TV NR';

/** The ten busiest airports for passengers (2024). */
export const MEGA_HUBS = 'ATL DXB DFW LHR HND DEN IST LAX ORD DEL';

/** Nature's wonders: the Seven Natural Wonders and the New 7 Wonders of Nature, by the words plans use. */
export const NATURAL_WONDERS: { name: string; match: RegExp }[] = [
  { name: 'Grand Canyon', match: /\bgrand canyon\b/ },
  { name: 'Great Barrier Reef', match: /\bgreat barrier reef\b/ },
  { name: 'Rio de Janeiro harbour', match: /\b(sugarloaf|p[aã]o de a[çc][uú]car|guanabara bay)\b/ },
  { name: 'Mount Everest', match: /\b(everest|sagarmatha)\b/ },
  { name: 'Victoria Falls', match: /\b(victoria falls|mosi-oa-tunya)\b/ },
  { name: 'Parícutin', match: /\bpar[ií]cutin\b/ },
  { name: 'Amazon', match: /\bamazon (rainforest|river|jungle|lodge|tour|cruise)\b/ },
  { name: 'Ha Long Bay', match: /\bha ?long bay\b/ },
  { name: 'Iguazu Falls', match: /\bigua[zç]u\b/ },
  { name: 'Jeju Island', match: /\bjeju\b/ },
  { name: 'Komodo', match: /\bkomodo\b/ },
  { name: 'Puerto Princesa Underground River', match: /\b(puerto princesa|underground river)\b/ },
  { name: 'Table Mountain', match: /\btable mountain\b/ },
];

/** Below sea level: the lowest places people visit. */
export const LOW_PLACES = /\b(dead sea|death valley|badwater|danakil|lake assal|turpan|qattara|salton sea|jericho)\b/;

/** The world's great railway journeys, by name. */
export const GREAT_RAILWAYS: { name: string; match: RegExp }[] = [
  { name: 'Glacier Express', match: /\bglacier express\b/ },
  { name: 'Bernina Express', match: /\bbernina\b/ },
  { name: 'Orient Express', match: /\borient express\b/ },
  { name: 'Trans-Siberian', match: /\btrans-?siberian\b/ },
  { name: 'Rocky Mountaineer', match: /\brocky mountaineer\b/ },
  { name: 'The Ghan', match: /\bthe ghan\b/ },
  { name: 'Indian Pacific', match: /\bindian pacific\b/ },
  { name: 'Blue Train', match: /\bblue train\b/ },
  { name: 'Rovos Rail', match: /\brovos\b/ },
  { name: 'Flåm Railway', match: /\bfl[åa]m (railway|line|railroad|train)\b/ },
  { name: 'California Zephyr', match: /\bcalifornia zephyr\b/ },
  { name: 'Coast Starlight', match: /\bcoast starlight\b/ },
  { name: 'TranzAlpine', match: /\btranz ?alpine\b/ },
  { name: 'Hiram Bingham', match: /\bhiram bingham\b/ },
  { name: 'Andean Explorer', match: /\bandean explorer\b/ },
  { name: 'Darjeeling Himalayan Railway', match: /\b(darjeeling himalayan|toy train)\b/ },
  { name: 'GoldenPass', match: /\bgolden ?pass\b/ },
  { name: 'Eastern and Oriental Express', match: /\beastern (and|&) oriental\b/ },
  { name: 'Royal Scotsman', match: /\broyal scotsman\b/ },
  { name: 'Seven Stars', match: /\bseven stars in kyushu\b/ },
];

/** High-speed trains, by name. */
export const HIGH_SPEED = /\b(shinkansen|bullet train|tgv|inoui|ouigo|avlo|iryo|eurostar|acela|frecciarossa|italo|ktx|thsr|high[- ]speed|thalys|railjet|fuxing|cr400|nozomi|hikari|kodama|hayabusa)\b/;

/** Steam and heritage railways. */
export const STEAM_TRAINS = /\b(steam (train|railway|engine|locomotive)|heritage (railway|railroad|train)|jacobite|durango|historic railway|narrow gauge|vintage train|tourist railway)\b/;

/** The world's famous drives, by the words trips and plans use. */
export const FAMOUS_DRIVES: { name: string; match: RegExp }[] = [
  { name: 'Route 66', match: /\broute ?66\b/ },
  { name: 'Pacific Coast Highway', match: /\b(pacific coast highway|pch|highway 1|big sur)\b/ },
  { name: 'Iceland Ring Road', match: /\bring road\b/ },
  { name: 'Great Ocean Road', match: /\bgreat ocean road\b/ },
  { name: 'Amalfi Coast', match: /\bamalfi (coast|drive)\b/ },
  { name: 'North Coast 500', match: /\b(north coast 500|nc ?500)\b/ },
  { name: 'Garden Route', match: /\bgarden route\b/ },
  { name: 'Road to Hana', match: /\b(road to hana|hana highway)\b/ },
  { name: 'Icefields Parkway', match: /\bicefields parkway\b/ },
  { name: 'Blue Ridge Parkway', match: /\bblue ridge parkway\b/ },
  { name: 'Going-to-the-Sun Road', match: /\bgoing[- ]to[- ]the[- ]sun\b/ },
  { name: 'Wild Atlantic Way', match: /\bwild atlantic way\b/ },
  { name: 'Ruta 40', match: /\bruta ?40\b/ },
  { name: 'Transfăgărășan', match: /\btransf[aă]g[aă]r[aă][sș]an\b/ },
  { name: 'Trollstigen', match: /\btrollstigen\b/ },
  { name: 'Atlantic Ocean Road', match: /\batlantic (ocean )?road\b/ },
  { name: 'Stelvio Pass', match: /\bstelvio\b/ },
  { name: 'Overseas Highway', match: /\boverseas highway\b/ },
  { name: 'Million Dollar Highway', match: /\bmillion dollar highway\b/ },
  { name: 'Chapman’s Peak', match: /\bchapman'?s peak\b/ },
  { name: 'Causeway Coastal Route', match: /\bcauseway coast\w*\b/ },
  { name: 'Cabot Trail', match: /\bcabot trail\b/ },
];

/** Stays that are a story in themselves, by kind. */
export const UNUSUAL_STAYS: { name: string; match: RegExp }[] = [
  { name: 'Treehouse', match: /\btree ?house\b/ },
  { name: 'Igloo or ice hotel', match: /\b(igloo|ice ?hotel|snow ?hotel|glass igloo)\b/ },
  { name: 'Houseboat', match: /\b(house ?boat|boat ?hotel|liveaboard)\b/ },
  { name: 'Glamping', match: /\b(glamping|yurt|safari tent|tented camp|bell tent|geodesic dome)\b/ },
  { name: 'Ryokan', match: /\b(ryokan|minshuku|shukubo|temple stay)\b/ },
  { name: 'Capsule', match: /\bcapsule\b/ },
  { name: 'Overwater villa', match: /\b(overwater|over-water|water villa|water bungalow)\b/ },
  { name: 'Cave hotel', match: /\b(cave (hotel|house|suite|room)|trullo|trulli|sassi)\b/ },
  { name: 'Castle', match: /\b(castle|ch[aâ]teau|schloss|parador)\b/ },
  { name: 'Lighthouse', match: /\blighthouse\b/ },
  { name: 'Farm stay', match: /\b(farm ?stay|agriturismo|finca|ranch)\b/ },
  { name: 'Riad', match: /\briads?\b/ },
  { name: 'Tiny house or cabin', match: /\b(tiny house|a-frame|shepherd'?s hut|cabin)\b/ },
];

/** Big occasions, said in a trip's name or its plans. */
export const CELEBRATION_WORDS = /\b(honeymoon|anniversary|birthday|bday|bachelor(ette)?|hen (do|party|weekend)|stag (do|party|weekend)|wedding|babymoon|graduation|retirement|reunion|engagement|proposal)\b/;

/** Work trips, said in a trip's name or its plans. */
export const WORK_WORDS = /\b(conference|business trip|work trip|offsite|off-site|summit|trade ?show|expo|client (visit|meeting)|sales trip|convention|kick-?off|on-?site)\b/;


/** Family trips: said in the trip's name or its plans. */
export const FAMILY_WORDS = /\b(famil(y|ies)|kids?|children|toddlers?|grandparents?|grandkids|grandma|grandpa|mum|mom|dad)\b/;
