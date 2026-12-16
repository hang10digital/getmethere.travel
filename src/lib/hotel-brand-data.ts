/**
 * The hotel brand guide: about 20 of the big hotel groups, each with its loyalty program, best-known
 * brands, a short summary and the words that pick its hotels out of a name ("Park Hyatt Tokyo" →
 * Hyatt). Written by hand in December 2026 from public sources; it is a light guide, nothing live.
 *
 * `match` patterns are tested, in list order, against the lower-case hotel name, so put the groups
 * with the most specific names first. `program` is a wallet.ts program id where the wallet has one.
 */
export type HotelBrandRow = {
  id: string;
  name: string;
  /** Loyalty program's name. */
  loyalty?: string;
  /** wallet.ts PROGRAMS id, so the page can show your status. */
  program?: string;
  /** Its brands people know, best known first. */
  brands: string[];
  summary: string;
  match: RegExp[];
  /** Words to ask the database for, when the match patterns don't make plain words. */
  search?: string[];
};

const w = (words: string) => new RegExp(`\\b(${words})\\b`);

export const HOTEL_BRANDS: HotelBrandRow[] = [
  {
    id: 'four-seasons',
    name: 'Four Seasons',
    brands: ['Four Seasons Hotels and Resorts'],
    summary: 'A Canadian-born luxury group with around 130 hotels and resorts, known for consistent, warm service. There is no points program; perks come through its Preferred Partner travel advisers.',
    match: [w('four seasons')],
  },
  {
    id: 'mandarin-oriental',
    name: 'Mandarin Oriental',
    loyalty: 'Fans of M.O.',
    brands: ['Mandarin Oriental'],
    summary: 'A Hong Kong luxury group with about 40 hotels, famous for its spas and its fan logos picked for each city.',
    match: [w('mandarin oriental')],
  },
  {
    id: 'aman',
    name: 'Aman',
    brands: ['Aman', 'Janu'],
    summary: 'Small, quiet, very expensive retreats in remote places and a few cities, many with an Aman-something name (Amanpuri, Amangiri). Janu is its warmer, more social sister brand.',
    match: [/^aman([a-z]{3,})?\b/, w('janu')],
  },
  {
    id: 'rosewood',
    name: 'Rosewood',
    brands: ['Rosewood', 'KHOS'],
    summary: 'A Hong Kong-owned luxury group with about 30 hotels, each designed to feel like its place, from the Hôtel de Crillon in Paris to Rosewood Hong Kong.',
    match: [w('rosewood|crillon')],
  },
  {
    id: 'peninsula',
    name: 'The Peninsula',
    brands: ['The Peninsula'],
    summary: 'A small Hong Kong luxury group, about a dozen grand hotels in big cities, famous for afternoon tea and green Rolls-Royces.',
    search: ['peninsula'],
    match: [/\bthe peninsula\b/, /^peninsula (hong kong|tokyo|paris|london|new york|chicago|beverly hills|shanghai|beijing|bangkok|manila|istanbul)/],
  },
  {
    id: 'shangri-la',
    name: 'Shangri-La',
    loyalty: 'Shangri-La Circle',
    brands: ['Shangri-La', 'Kerry', 'JEN'],
    summary: 'A Hong Kong group with around 100 hotels, mostly in Asia, from grand city hotels to beach resorts.',
    match: [w('shangri-la|shangri la|kerry hotel|hotel jen|jen by shangri-la')],
  },
  {
    id: 'belmond',
    name: 'Belmond',
    brands: ['Belmond', 'Cipriani', 'Copacabana Palace', 'Venice Simplon-Orient-Express'],
    summary: 'Part of LVMH: historic hotels like the Cipriani in Venice and the Copacabana Palace in Rio, plus luxury trains such as the Venice Simplon-Orient-Express.',
    match: [w('belmond|cipriani|copacabana palace|hotel caruso|splendido')],
  },
  {
    id: 'kempinski',
    name: 'Kempinski',
    loyalty: 'Kempinski DISCOVERY',
    brands: ['Kempinski'],
    summary: "Europe's oldest luxury hotel group, from Berlin, with about 80 grand hotels in Europe, the Middle East, Africa and Asia.",
    match: [w('kempinski|adlon')],
  },
  {
    id: 'jumeirah',
    name: 'Jumeirah',
    loyalty: 'Jumeirah One',
    brands: ['Jumeirah', 'Burj Al Arab'],
    summary: "Dubai's luxury group, owner of the sail-shaped Burj Al Arab, with hotels around the Gulf and in a few cities beyond.",
    match: [w('jumeirah|burj al arab')],
  },
  {
    id: 'minor',
    name: 'Minor Hotels',
    loyalty: 'Minor DISCOVERY',
    brands: ['Anantara', 'NH Collection', 'NH Hotels', 'Tivoli', 'Avani', 'nhow', 'Oaks'],
    summary: 'A Thai group with more than 640 hotels in 59 countries: Anantara resorts in Asia and the Middle East, Tivoli in Portugal and NH city hotels across Europe.',
    match: [w('anantara|avani|tivoli|nh collection|nh hotel|nhow')],
  },
  {
    id: 'melia',
    name: 'Meliá',
    loyalty: 'MeliáRewards',
    brands: ['Gran Meliá', 'Meliá', 'ME by Meliá', 'Paradisus', 'INNSiDE', 'Sol'],
    summary: 'Spain\'s biggest hotel group, with more than 380 hotels in over 40 countries, many of them beach resorts in Spain, the Caribbean and Asia.',
    match: [w('meliá|melia|paradisus|innside|me by meli[aá]')],
  },
  {
    id: 'marriott',
    name: 'Marriott',
    loyalty: 'Marriott Bonvoy',
    program: 'marriott',
    // Element and Four Points come before Westin and Sheraton, so "Four Points by Sheraton" is Four Points.
    brands: ['The Ritz-Carlton', 'St. Regis', 'W Hotels', 'EDITION', 'JW Marriott', 'The Luxury Collection', 'Element', 'Four Points', 'Westin', 'Sheraton', 'Le Méridien', 'Autograph Collection', 'Renaissance', 'Marriott Hotels', 'Delta Hotels', 'Gaylord Hotels', 'Tribute Portfolio', 'Design Hotels', 'Courtyard', 'SpringHill Suites', 'AC Hotels', 'Aloft', 'Moxy', 'citizenM', 'Fairfield', 'Residence Inn', 'TownePlace Suites'],
    summary: "The world's biggest hotel company, with 10,000 hotels across more than 30 brands, from Ritz-Carlton and St. Regis down to Courtyard, Moxy and Fairfield.",
    match: [/^w /, w('marriott|ritz-carlton|ritz carlton|st\\. regis|st regis|w hotel|westin|sheraton|le m[ée]ridien|edition hotel|the [a-z ]+ edition|autograph collection|luxury collection|renaissance|courtyard|aloft|moxy|fairfield inn|springhill suites|residence inn|four points|gaylord|element by westin|element hotel|ac hotel|citizenm|bulgari hotel|delta hotel|tribute portfolio|towneplace|protea hotel')],
  },
  {
    id: 'hilton',
    name: 'Hilton',
    loyalty: 'Hilton Honors',
    program: 'hilton',
    brands: ['Waldorf Astoria', 'Conrad', 'LXR', 'Hilton', 'Curio Collection', 'Canopy', 'Tapestry Collection', 'DoubleTree', 'Embassy Suites', 'Hilton Garden Inn', 'Hampton', 'Homewood Suites', 'Home2 Suites', 'Motto', 'Graduate', 'Tru', 'Spark'],
    summary: 'The second-biggest hotel company, with more than 9,600 hotels: Waldorf Astoria and Conrad at the top, Hilton and DoubleTree in the middle, Hampton for the road.',
    match: [w('hilton|waldorf astoria|conrad|lxr|doubletree|hampton inn|hampton by hilton|curio collection|canopy by hilton|tapestry collection|embassy suites|homewood suites|home2 suites|tru by hilton|motto by hilton|signia')],
  },
  {
    id: 'hyatt',
    name: 'Hyatt',
    loyalty: 'World of Hyatt',
    program: 'hyatt',
    brands: ['Park Hyatt', 'Alila', 'Andaz', 'Thompson', 'Grand Hyatt', 'Hyatt Regency', 'Hyatt Centric', 'Hyatt Place', 'Hyatt House', 'Caption', 'Destination by Hyatt', 'The Unbound Collection', 'Secrets', 'Dreams'],
    summary: 'A Chicago group with more than 1,450 hotels, fewer than its rivals, but World of Hyatt is often called the best-value hotel program. Park Hyatt is its flagship.',
    match: [/^thompson /, w('hyatt|andaz|alila|thompson hotel|caption by|dreams resort|secrets resort|zoëtry|zoetry')],
  },
  {
    id: 'ihg',
    name: 'IHG',
    loyalty: 'IHG One Rewards',
    program: 'ihg',
    brands: ['Six Senses', 'Regent', 'InterContinental', 'Vignette Collection', 'Kimpton', 'Hotel Indigo', 'voco', 'EVEN Hotels', 'Crowne Plaza', 'Holiday Inn', 'Holiday Inn Express', 'avid', 'Garner', 'Staybridge Suites', 'Atwell Suites', 'Candlewood Suites'],
    summary: 'A British group with more than 7,000 hotels, from Six Senses and InterContinental to Holiday Inn Express, one of the most common hotel names anywhere.',
    match: [/^regent (?!seven)/, w('intercontinental|holiday inn|kimpton|crowne plaza|six senses|hotel indigo|staybridge|candlewood|voco|vignette collection|even hotel|avid hotel|garner|atwell suites')],
  },
  {
    id: 'accor',
    name: 'Accor',
    loyalty: 'ALL Accor',
    program: 'accor',
    brands: ['Raffles', 'Fairmont', 'Sofitel', 'MGallery', 'Pullman', 'Swissôtel', 'Mövenpick', 'Novotel', 'Mercure', 'ibis', '25hours', 'Rixos'],
    summary: "Europe's biggest hotel group, from Paris, with more than 5,600 hotels, from Raffles and Fairmont to Novotel and ibis.",
    match: [w('raffles|fairmont|sofitel|mgallery|pullman|swissôtel|swissotel|mövenpick|movenpick|novotel|mercure|ibis|25hours|rixos|adagio|orient express')],
  },
  {
    id: 'radisson',
    name: 'Radisson',
    loyalty: 'Radisson Rewards',
    brands: ['Radisson Collection', 'Radisson Blu', 'Radisson', 'Radisson RED', 'Park Plaza', 'Park Inn'],
    summary: 'A Brussels-based group with about 1,600 hotels open or on the way in Europe, the Middle East, Africa and Asia. In the Americas, Radisson hotels belong to Choice Hotels.',
    match: [w('radisson|park plaza|park inn')],
  },
  {
    id: 'wyndham',
    name: 'Wyndham',
    loyalty: 'Wyndham Rewards',
    brands: ['Registry Collection', 'Wyndham Grand', 'Wyndham', 'La Quinta', 'Ramada', 'Days Inn', 'Super 8', 'Microtel'],
    summary: "The world's biggest hotel franchiser by number of hotels, about 9,000, mostly simple, good-value roadside and city hotels.",
    match: [w('wyndham|ramada|days inn|super 8|la quinta|microtel|baymont|dolce hotel')],
  },
  {
    id: 'choice',
    name: 'Choice Hotels',
    loyalty: 'Choice Privileges',
    brands: ['Cambria', 'Ascend Collection', 'Comfort', 'Quality Inn', 'Sleep Inn', 'Clarion', 'Econo Lodge', 'Country Inn & Suites'],
    summary: 'An American franchiser with about 7,500 hotels, from Cambria in the cities to Comfort and Quality Inn by the highway.',
    match: [w('comfort inn|comfort suites|quality inn|sleep inn|clarion|econo lodge|rodeway|cambria|ascend hotel collection|country inn & suites|mainstay suites')],
  },
  {
    id: 'best-western',
    name: 'Best Western',
    loyalty: 'Best Western Rewards',
    brands: ['WorldHotels', 'Best Western Premier', 'Best Western Plus', 'Best Western', 'Sure Hotels', 'Aiden'],
    summary: 'About 4,000 independently owned hotels in more than 100 countries, from SureStay roadside hotels to WorldHotels luxury hotels. In 2026 the company took WorldHotels as its main name; the hotels keep their Best Western signs.',
    match: [w('best western|worldhotels|sure hotel|aiden by best western')],
  },
  {
    id: 'omni',
    name: 'Omni',
    loyalty: 'Select Guest',
    brands: ['Omni Hotels & Resorts'],
    summary: 'A Texas group with about 50 upscale hotels and resorts in the US, Canada and Mexico, many of them big downtown and golf hotels.',
    match: [/^omni /],
  },
];
