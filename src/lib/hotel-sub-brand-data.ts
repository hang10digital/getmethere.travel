/**
 * The brands inside each hotel group (W Hotels in Marriott, Hampton in Hilton…): what kind of hotel
 * each is, one or two plain sentences, and the words that pick its hotels out of a name. Written by
 * hand in December 2026 from public sources; a light guide, nothing live.
 *
 * Key = the brand's name as in hotel-brand-data.ts `brands`. Value = [kind, summary, match words].
 * Match words are tested, as whole words, against the folded hotel name (lower case, no accents).
 * Within a group the brands are tried in list order, except `fallback` brands (the group's own name,
 * like "Hilton"), which are tried last so "Hampton by Hilton" is Hampton, not Hilton.
 */
export type BrandKind = 'Luxury' | 'Lifestyle' | 'Upscale' | 'Midscale' | 'Economy' | 'Extended stay' | 'Collection' | 'Resorts' | 'Trains';

type Row = [kind: BrandKind, summary: string, match: string, fallback?: true];

export const SUB_BRANDS: Record<string, Row> = {
  // Aman
  Aman: ['Luxury', 'Small, very private retreats in remote places and a few cities, most with an Aman- name like Amanpuri or Amangiri.', '^aman[a-z]*', true],
  Janu: ['Lifestyle', "Aman's warmer, more social sister brand, with bigger hotels made for meeting people. The first opened in Tokyo in 2024.", 'janu'],
  // Rosewood
  Rosewood: ['Luxury', 'Hotels designed to feel like their place, from the Hôtel de Crillon in Paris to Rosewood Hong Kong.', 'rosewood|crillon', true],
  KHOS: ['Lifestyle', "Rosewood's newer, simpler brand for longer stays, with apartments as well as rooms.", 'khos'],
  // Shangri-La
  'Shangri-La': ['Luxury', 'Grand city hotels and beach resorts, mostly in Asia, known for warm service and big breakfasts.', 'shangri-la|shangri la', true],
  Kerry: ['Upscale', 'Shangri-La\'s modern business hotels in a few big Chinese cities, plus Hong Kong.', 'kerry hotel'],
  JEN: ['Midscale', 'Simple, bright city hotels by Shangri-La in Asia and the Maldives.', 'hotel jen|jen by shangri-la'],
  // Belmond
  Belmond: ['Luxury', 'Historic hotels and resorts owned by LVMH, from Mount Nelson in Cape Town to La Residencia in Mallorca.', 'belmond|splendido|hotel caruso', true],
  Cipriani: ['Luxury', 'The Belmond Hotel Cipriani in Venice, on Giudecca island across from St Mark\'s, with its own boat and pool.', 'cipriani'],
  'Copacabana Palace': ['Luxury', 'Rio de Janeiro\'s grand 1923 beach hotel on Copacabana, run by Belmond.', 'copacabana palace'],
  'Venice Simplon-Orient-Express': ['Trains', 'Belmond\'s restored 1920s train, mostly between Paris and Venice, with sleeper cabins and dinner in the dining car.', 'orient-express|orient express'],
  // Jumeirah
  Jumeirah: ['Luxury', 'Dubai\'s luxury group, with beach hotels like Jumeirah Beach Hotel and city hotels from London to the Maldives.', 'jumeirah', true],
  'Burj Al Arab': ['Luxury', 'The sail-shaped Dubai hotel on its own island, all suites, often called the most famous hotel in the world.', 'burj al arab'],
  // Minor
  Anantara: ['Luxury', 'Resorts with a sense of place in Asia, the Middle East, Africa and Europe, from desert camps to the Maldives.', 'anantara'],
  'NH Collection': ['Upscale', 'NH\'s nicer city hotels in Europe and Latin America, often in historic buildings.', 'nh collection'],
  'NH Hotels': ['Midscale', 'Reliable city hotels across Spain, Italy, Germany and Latin America.', 'nh hotel|^nh'],
  Tivoli: ['Upscale', 'Portuguese hotels and resorts, from Lisbon\'s Avenida da Liberdade to the Algarve.', 'tivoli'],
  Avani: ['Upscale', 'Easy-going, modern hotels and resorts, mostly in Asia and Australia.', 'avani'],
  nhow: ['Lifestyle', 'Bold, design-led hotels in big cities like Berlin, Amsterdam and London.', 'nhow'],
  Oaks: ['Extended stay', 'Apartment hotels across Australia and New Zealand, good for families and longer stays.', 'oaks'],
  // Meliá
  'Gran Meliá': ['Luxury', 'Meliá\'s top hotels, often in palaces or on the best beaches, with a club floor called RedLevel.', 'gran melia'],
  'Meliá': ['Upscale', 'Meliá\'s main brand: city hotels and beach resorts, especially in Spain and the Caribbean.', 'melia', true],
  'ME by Meliá': ['Lifestyle', 'Meliá\'s nightlife-and-design hotels, like ME London and ME Ibiza.', 'me by melia|^me (london|ibiza|madrid|barcelona|milan|dubai|lisbon|malta|mallorca|miami|sitges|cabo)'],
  Paradisus: ['Resorts', 'All-inclusive resorts in Mexico, the Dominican Republic and Cuba.', 'paradisus'],
  INNSiDE: ['Lifestyle', 'Relaxed, modern city hotels in Europe for work and play.', 'innside'],
  Sol: ['Resorts', 'Simple, lively beach hotels for families and groups, mostly in Spain.', '^sol'],
  // Marriott
  'The Ritz-Carlton': ['Luxury', 'Marriott\'s classic luxury brand, with formal service, club lounges and grand city and resort hotels.', 'ritz-carlton|ritz carlton'],
  'St. Regis': ['Luxury', 'Old-New-York luxury with a butler for every room and a signature Bloody Mary in each hotel\'s bar.', 'st\\. regis|st regis'],
  'W Hotels': ['Lifestyle', 'Bold, loud design hotels with a lobby bar scene. Rooms are called Wonderful, Spectacular and so on.', '^w|w hotel'],
  EDITION: ['Lifestyle', 'Ian Schrager\'s minimalist luxury hotels, like The London EDITION and The Tokyo EDITION.', 'edition'],
  'JW Marriott': ['Luxury', 'Marriott\'s own luxury line, big and polished, often with spas and conference space.', 'jw marriott'],
  'The Luxury Collection': ['Collection', 'Landmark luxury hotels that keep their own names and character, like the Hotel Danieli in Venice.', 'luxury collection|hotel danieli|gritti palace'],
  Westin: ['Upscale', 'Wellness-minded hotels, known for the Heavenly Bed and running maps at the front desk.', 'westin'],
  Sheraton: ['Upscale', 'One of the oldest hotel brands, with big, central hotels in almost every major city.', 'sheraton'],
  'Le Méridien': ['Upscale', 'Mid-century European style, with coffee and art in the lobby.', 'le meridien'],
  'Autograph Collection': ['Collection', 'Independent hotels with their own names that join Marriott for its booking and points.', 'autograph collection'],
  Renaissance: ['Upscale', 'Business hotels with a local twist and a Navigator at the desk to suggest things to do nearby.', 'renaissance'],
  Courtyard: ['Midscale', 'Practical, comfortable hotels for work trips, with The Bistro for breakfast and dinner.', 'courtyard'],
  Aloft: ['Lifestyle', 'Colourful, techy hotels with a W.XYZ bar, aimed at younger travellers.', 'aloft'],
  Moxy: ['Lifestyle', 'Small, playful rooms and a big social bar where you check in.', 'moxy'],
  Fairfield: ['Economy', 'Simple, good-value hotels with free breakfast, mostly by US highways.', 'fairfield'],
  'Marriott Hotels': ['Upscale', "Marriott's own name brand: big full-service hotels and resorts, including the Marquis convention hotels.", '(?<!by )marriott(?! vacation)', true],
  // Hilton
  'Waldorf Astoria': ['Luxury', 'Hilton\'s grandest hotels, named after the New York original, with Peacock Alley bars and personal concierges.', 'waldorf'],
  Conrad: ['Luxury', 'Hilton\'s modern luxury brand, sleek city hotels and resorts like Conrad Maldives.', 'conrad'],
  LXR: ['Luxury', 'Independent luxury hotels and resorts that join Hilton, each with its own name and style.', 'lxr'],
  Hilton: ['Upscale', 'The original brand: full-service hotels with restaurants, gyms and meeting rooms almost everywhere.', '(?<!by )hilton', true],
  'Curio Collection': ['Collection', 'Independent hotels with their own names and style that join Hilton for its booking and points.', 'curio collection'],
  Canopy: ['Lifestyle', 'Relaxed neighbourhood hotels with a local feel and a free evening tasting.', 'canopy'],
  'Tapestry Collection': ['Collection', 'Independent, mid-priced hotels with their own personality, in Hilton\'s system.', 'tapestry collection'],
  DoubleTree: ['Upscale', 'Friendly full-service hotels, famous for the warm chocolate chip cookie at check-in.', 'doubletree'],
  'Embassy Suites': ['Upscale', 'All-suite hotels with free cooked breakfast and an evening reception, good for families.', 'embassy suites'],
  Hampton: ['Midscale', 'Reliable, good-value hotels with free hot breakfast, from US highways to city centres abroad.', 'hampton'],
  'Homewood Suites': ['Extended stay', 'Suites with kitchens for longer stays, with free breakfast.', 'homewood suites'],
  Motto: ['Lifestyle', 'Small, smartly designed rooms in central city spots, some that connect for groups.', 'motto'],
  Spark: ['Economy', 'Hilton\'s newest, simplest brand: clean, basic rooms and a free breakfast at a low price.', 'spark by hilton'],
  // Hyatt
  'Park Hyatt': ['Luxury', 'Hyatt\'s flagship: calm, residential-feeling luxury hotels, like Park Hyatt Tokyo from Lost in Translation.', 'park hyatt'],
  Alila: ['Luxury', 'Eco-minded resorts in striking places, from Bali\'s cliffs to California\'s coast.', 'alila'],
  Andaz: ['Lifestyle', 'Relaxed luxury with no front desk; hosts check you in with a drink in the lounge.', 'andaz'],
  Thompson: ['Lifestyle', 'Stylish hotels with destination restaurants and rooftop bars in US and European cities.', '^thompson|thompson hotel'],
  'Grand Hyatt': ['Upscale', 'Big, grand city hotels with lots of restaurants and event space.', 'grand hyatt'],
  'Hyatt Regency': ['Upscale', 'Hyatt\'s main full-service hotels, often with large atriums, for business and families.', 'hyatt regency'],
  'Hyatt Centric': ['Lifestyle', 'Central city hotels for exploring, with tips on local spots.', 'hyatt centric'],
  'Hyatt Place': ['Midscale', 'Modern, good-value hotels with free breakfast and bigger rooms than most.', 'hyatt place'],
  Caption: ['Lifestyle', 'Small, social hotels built around a café-bar called Talk Shop.', 'caption by hyatt|caption by'],
  'Destination by Hyatt': ['Collection', 'Independent resorts and hotels in leisure places, from ski towns to beaches.', 'destination by hyatt'],
  'The Unbound Collection': ['Collection', 'Historic and one-of-a-kind hotels under Hyatt, each with its own name.', 'unbound collection'],
  // IHG
  'Six Senses': ['Luxury', 'Wellness resorts in remote, beautiful places, with big spas and sustainability at their heart.', 'six senses'],
  Regent: ['Luxury', 'A storied Asian luxury brand, revived by IHG, with Regent Hong Kong on the harbour.', '^regent(?! seven)'],
  InterContinental: ['Luxury', 'IHG\'s classic luxury hotels, the first international hotel brand, with club lounges.', 'intercontinental'],
  Kimpton: ['Lifestyle', 'Boutique hotels with personality, free evening wine hour and pets welcome.', 'kimpton'],
  'Hotel Indigo': ['Lifestyle', 'Small, design-led hotels that reflect their neighbourhood.', 'hotel indigo'],
  voco: ['Upscale', 'Relaxed, upscale hotels, often converted from existing ones, with a small welcome treat.', 'voco'],
  'Crowne Plaza': ['Upscale', 'Business hotels with flexible work spaces, often near airports and city centres.', 'crowne plaza'],
  'Holiday Inn': ['Midscale', 'One of the best-known hotel names, with restaurants and pools, and kids eat free in many.', 'holiday inn(?! express)', true],
  'Holiday Inn Express': ['Midscale', 'Simple, good-value hotels with free breakfast, without a restaurant.', 'holiday inn express'],
  'Staybridge Suites': ['Extended stay', 'Suites with kitchens for longer stays, with free breakfast and evening socials.', 'staybridge'],
  // Accor
  Raffles: ['Luxury', 'Named after the 1887 Raffles Singapore, home of the Singapore Sling, with butlers in every hotel.', 'raffles'],
  Fairmont: ['Luxury', 'Grand landmark hotels like The Plaza in New York, the Savoy in London and Banff Springs.', 'fairmont|the savoy'],
  Sofitel: ['Luxury', 'French luxury hotels around the world, mixing French style with the local.', 'sofitel'],
  MGallery: ['Collection', 'Boutique hotels with stories, often in historic buildings.', 'mgallery'],
  Pullman: ['Upscale', 'Modern hotels for business travellers, with good gyms and meeting spaces.', 'pullman'],
  'Swissôtel': ['Upscale', 'Swiss-run hotels with a focus on wellbeing, from Zurich to Singapore.', 'swissotel'],
  'Mövenpick': ['Upscale', 'Swiss-born hotels with a free chocolate hour every afternoon.', 'movenpick'],
  Novotel: ['Midscale', 'Practical, family-friendly hotels where kids stay free.', 'novotel'],
  Mercure: ['Midscale', 'Midscale hotels with a local flavour, often in city centres.', 'mercure'],
  ibis: ['Economy', 'Simple, low-cost hotels everywhere, with ibis Styles and ibis budget as cheaper versions.', 'ibis'],
  '25hours': ['Lifestyle', 'Playful design hotels in German-speaking cities, Paris and Dubai.', '25hours'],
  Rixos: ['Resorts', 'All-inclusive resorts in Türkiye, the Gulf and Egypt.', 'rixos'],
  // Radisson
  'Radisson Collection': ['Luxury', 'Radisson\'s top hotels in landmark buildings, like the Royal Hotel in Copenhagen.', 'radisson collection'],
  'Radisson Blu': ['Upscale', 'Upscale city and resort hotels across Europe, the Middle East and Africa.', 'radisson blu'],
  Radisson: ['Upscale', 'Radisson\'s main brand of comfortable full-service hotels.', '(?<!by )radisson', true],
  'Radisson RED': ['Lifestyle', 'Playful hotels with art and a social bar, for younger travellers.', 'radisson red'],
  'Park Plaza': ['Upscale', 'Upscale city hotels, especially in London around Westminster Bridge.', 'park plaza'],
  'Park Inn': ['Midscale', 'Simple, colourful hotels for good-value stays.', 'park inn'],
  // Wyndham
  'Registry Collection': ['Collection', 'Wyndham\'s top tier: independent luxury hotels and resorts.', 'registry collection'],
  'Wyndham Grand': ['Upscale', 'Wyndham\'s full-service upscale hotels and resorts.', 'wyndham grand'],
  Wyndham: ['Upscale', 'Wyndham\'s main brand of full-service hotels.', '(?<!by )wyndham', true],
  'La Quinta': ['Midscale', 'Practical hotels with free breakfast, mostly in the US South and West.', 'la quinta'],
  Ramada: ['Midscale', 'Simple, mid-priced hotels around the world.', 'ramada'],
  'Days Inn': ['Economy', 'Budget hotels by US highways, with the yellow sun sign.', 'days inn'],
  'Super 8': ['Economy', 'Low-cost motels across North America.', 'super 8'],
  Microtel: ['Economy', 'Small, simple, award-winning budget hotels.', 'microtel'],
  // Choice
  Cambria: ['Upscale', 'Choice\'s modern upscale hotels in cities and near airports.', 'cambria'],
  'Ascend Collection': ['Collection', 'Independent hotels with their own names that join Choice.', 'ascend'],
  Comfort: ['Midscale', 'Comfort Inn and Comfort Suites: simple, friendly hotels with free breakfast.', 'comfort inn|comfort suites'],
  'Quality Inn': ['Midscale', 'Good-value hotels with free breakfast across the US.', 'quality inn'],
  'Sleep Inn': ['Midscale', 'Small, modern hotels with free breakfast.', 'sleep inn'],
  Clarion: ['Midscale', 'Full-service hotels with meeting space, often in smaller cities.', 'clarion'],
  'Econo Lodge': ['Economy', 'Basic, low-cost roadside motels.', 'econo lodge'],
  'Country Inn & Suites': ['Midscale', 'Homey hotels with free breakfast, now part of Choice in the Americas.', 'country inn'],
  // Best Western
  WorldHotels: ['Collection', 'Independent upscale city hotels around the world in Best Western\'s system.', 'worldhotels'],
  'Best Western Premier': ['Upscale', 'Best Western\'s upscale tier, often in city centres.', 'best western premier'],
  'Best Western Plus': ['Midscale', 'Best Western hotels with a few more comforts, like a gym and upgraded rooms.', 'best western plus'],
  'Best Western': ['Midscale', 'Independently owned hotels under one name, from motels to city hotels.', 'best western', true],
  'Sure Hotels': ['Economy', 'Simple, good-value hotels in Europe, mostly Scandinavia.', 'sure hotel'],
  Aiden: ['Lifestyle', 'Small boutique hotels with a local feel.', 'aiden'],
};
