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
];

/** Family trips: said in the trip's name or its plans. */
export const FAMILY_WORDS = /\b(famil(y|ies)|kids?|children|toddlers?|grandparents?|grandkids|grandma|grandpa|mum|mom|dad)\b/;
