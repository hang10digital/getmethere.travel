/**
 * The guide half of a hotel group's page: a hero photo with its credit, a few facts for At a glance,
 * the group's own way of grouping its brands (Marriott's Luxury / Premium / Select / Longer stays /
 * Collections) with a line on what to expect from each, and the free-night rule of its program.
 *
 * Checked December 2026 against the groups' own pages: marriott.com/brands (brand groups) and Marriott's
 * 10,000th-hotel release (June 2026); Hilton's Q3 2026 fact sheet (9,620 hotels, 28 brands, 144
 * countries); Hyatt's brand portfolios (January 2026 release); IHG's brand page (7,186 open hotels,
 * 21 brands, 30 September 2026); Accor's brands page; Wyndham's Q2 2026 release and brand segments;
 * Choice's Q3 2026 results (its four US segments); Radisson's own brand descriptions; BWH's
 * October 2026 WorldHotels release; Meliá's brand pages (Luxury, Premium, Essential); Minor's brands
 * page (Luxury, Premium, Select). Tiers can name brands we have no page for; they show as a wordmark.
 *
 * Hero photos are hand-picked from Wikimedia Commons (each one looked at), of one of the group's own
 * landmark hotels, credited to the photographer with its licence.
 */
import type { BrandKind } from './hotel-sub-brand-data';

export const GROUP_GUIDE_CHECKED = 'December 2026';

export type GroupHero = {
  /** Commons file name. */
  file: string;
  /** Its md5 folder on upload.wikimedia.org, "4/43". */
  path: string;
  /** The original's width: smaller than 1280 means we load the original, not a thumbnail. */
  width: number;
  artist: string;
  license: string;
  /** Which hotel it shows. */
  caption: string;
};

export type GroupTier = { name: string; blurb: string; brands: string[] };

export type GroupGuide = {
  hero?: GroupHero;
  /** "10,000 in 146 countries" */
  hotels?: string;
  /** "30+" */
  brandCount?: string;
  based?: string;
  founded?: string;
  site?: string;
  /** The group's own brand groups, in its own order. Left out: grouped by each brand's kind. */
  tiers?: GroupTier[];
  /** How free nights work in its program, in one line. */
  freeNights?: string;
  /** Who the group suits best. */
  bestFor?: string;
};

const H = (file: string, path: string, width: number, artist: string, license: string, caption: string): GroupHero => ({ file, path, width, artist, license, caption });

export const GROUP_GUIDES: Record<string, GroupGuide> = {
  marriott: {
    hero: H('The St. Regis Hotel New York.JPG', '4/43', 1280, 'Onyo', 'CC BY-SA 4.0', 'The St. Regis New York'),
    hotels: '10,000 in 146 countries',
    brandCount: '30+',
    based: 'Bethesda, Maryland',
    founded: '1927',
    site: 'https://www.marriott.com',
    bestFor: 'Travellers who want the most choice, from a Moxy for a night to a Ritz-Carlton for a big trip, almost anywhere.',
    freeNights: 'Book 5 award nights and pay points for 4. Marriott cards add a yearly free night.',
    tiers: [
      {
        name: 'Luxury',
        blurb: 'The best addresses, butlers or club lounges, big spas and fine dining. The highest prices and the most points a night.',
        brands: ['The Ritz-Carlton', 'St. Regis', 'JW Marriott', 'The Luxury Collection', 'EDITION', 'W Hotels'],
      },
      {
        name: 'Premium',
        blurb: 'Full-service hotels with restaurants, bars, pools and meeting rooms, for work trips and city breaks.',
        brands: ['Marriott Hotels', 'Sheraton', 'Westin', 'Le Méridien', 'Renaissance', 'Delta Hotels', 'Gaylord Hotels'],
      },
      {
        name: 'Select',
        blurb: 'Simpler, good-value hotels with a café or bar instead of a full restaurant. Fairfield and SpringHill include breakfast.',
        brands: ['Courtyard', 'Four Points', 'SpringHill Suites', 'Fairfield', 'AC Hotels', 'Aloft', 'Moxy', 'citizenM'],
      },
      {
        name: 'Longer stays',
        blurb: 'Suites with kitchens and laundry, most with free breakfast, made for a week or more.',
        brands: ['Residence Inn', 'TownePlace Suites', 'Element'],
      },
      {
        name: 'Collections',
        blurb: 'Independent hotels that keep their own names and style but join Bonvoy for its booking and points.',
        brands: ['Autograph Collection', 'Tribute Portfolio', 'Design Hotels'],
      },
    ],
  },
  hilton: {
    hero: H('DukesLagoon4.jpg', '7/7e', 3264, 'Travis.Thurston', 'CC BY-SA 3.0', 'Hilton Hawaiian Village, Waikiki'),
    hotels: '9,620 in 144 countries',
    brandCount: '28',
    based: 'McLean, Virginia',
    founded: '1919',
    site: 'https://www.hilton.com',
    bestFor: 'Families and road trippers: lots of Hamptons and Hilton Garden Inns, free breakfast at many, and a free fifth night.',
    freeNights: 'With status, the fifth night of a standard award stay is free. Hilton cards add yearly free nights.',
    tiers: [
      { name: 'Luxury', blurb: 'Grand landmark hotels and sleek resorts, with personal concierges and the best spas.', brands: ['Waldorf Astoria', 'Conrad', 'LXR'] },
      {
        name: 'Lifestyle',
        blurb: 'Hotels with personality: neighbourhood boutiques, independent hotels with their own names, small smart rooms in the centre.',
        brands: ['Canopy', 'Curio Collection', 'Tapestry Collection', 'Motto', 'Graduate'],
      },
      { name: 'Full service', blurb: 'Restaurants, bars, gyms and meeting rooms almost everywhere, from city centres to resorts.', brands: ['Hilton', 'DoubleTree'] },
      {
        name: 'Focused service',
        blurb: 'Reliable, good-value hotels, most with free breakfast, by highways, airports and in city centres.',
        brands: ['Hilton Garden Inn', 'Hampton', 'Tru', 'Spark'],
      },
      { name: 'All-suites', blurb: 'Suites with room to spread out, kitchens at Homewood and Home2, free breakfast at all three.', brands: ['Embassy Suites', 'Homewood Suites', 'Home2 Suites'] },
    ],
  },
  hyatt: {
    hero: H('ParkHyattTokyo.JPG', '7/7f', 1200, 'moore', 'CC BY-SA 3.0', 'Park Hyatt Tokyo, in Shinjuku Park Tower'),
    hotels: 'More than 1,450 in 82 countries',
    based: 'Chicago, Illinois',
    founded: '1957',
    site: 'https://www.hyatt.com',
    bestFor: 'Anyone with Chase or Bilt points: Hyatt usually gets the most from them, especially at luxury hotels.',
    freeNights: 'No free fifth night, but a published award chart, so you see the price before you move points. Free night awards come with the Hyatt card and Milestone Rewards.',
    tiers: [
      { name: 'Luxury', blurb: 'Calm, residential-feeling hotels, eco resorts in striking places and one-of-a-kind historic hotels.', brands: ['Park Hyatt', 'Alila', 'The Unbound Collection'] },
      { name: 'Lifestyle', blurb: 'Stylish hotels with no front desk or a rooftop bar scene, built around food and drink.', brands: ['Andaz', 'Thompson'] },
      { name: 'Inclusive Collection', blurb: 'All-inclusive beach resorts, mostly in Mexico and the Caribbean: adults-only Secrets, family-friendly Dreams.', brands: ['Secrets', 'Dreams'] },
      { name: 'Classics', blurb: 'Hyatt’s big full-service hotels, from grand city hotels with lots of restaurants to central bases for exploring.', brands: ['Grand Hyatt', 'Hyatt Regency', 'Hyatt Centric', 'Destination by Hyatt'] },
      { name: 'Essentials', blurb: 'Modern, good-value hotels with free breakfast, and apartment-style suites at Hyatt House.', brands: ['Hyatt Place', 'Hyatt House', 'Caption'] },
    ],
  },
  ihg: {
    hero: H('InterContinental Hong Kong 201108.jpg', 'a/a5', 2272, 'WiNG', 'CC BY 3.0', 'Regent Hong Kong, on the harbour (then the InterContinental)'),
    hotels: '7,186 in more than 100 countries',
    brandCount: '21',
    based: 'Windsor, England',
    founded: '2003 (Holiday Inn: 1952)',
    site: 'https://www.ihg.com',
    bestFor: 'Holiday Inn travellers, and IHG cardholders who can use the fourth award night free.',
    freeNights: 'With an IHG card from Chase, the fourth night of an award stay is free. Some IHG cards add a yearly free night.',
    tiers: [
      {
        name: 'Luxury & Lifestyle',
        blurb: 'From Six Senses wellness resorts to InterContinental’s classic city hotels and Kimpton’s free evening wine hour.',
        brands: ['Six Senses', 'Regent', 'InterContinental', 'Vignette Collection', 'Kimpton', 'Hotel Indigo'],
      },
      { name: 'Premium', blurb: 'Comfortable upscale hotels for work and weekends, with flexible work spaces at Crowne Plaza and gyms in the room at EVEN.', brands: ['voco', 'EVEN Hotels', 'Crowne Plaza'] },
      { name: 'Essentials', blurb: 'Simple, good-value hotels; Holiday Inn Express includes breakfast, and kids eat free at many Holiday Inns.', brands: ['Holiday Inn', 'Holiday Inn Express', 'avid', 'Garner'] },
      { name: 'Suites', blurb: 'Suites with kitchens for longer stays, from Staybridge’s free breakfast and evening socials to Candlewood’s low weekly rates.', brands: ['Staybridge Suites', 'Atwell Suites', 'Candlewood Suites'] },
    ],
  },
  accor: {
    hero: H('RafflesHotel-Singapore-20041025.jpg', '2/23', 1296, 'Velela', 'Public domain', 'Raffles Hotel, Singapore'),
    hotels: 'More than 5,800 in 110+ countries',
    brandCount: '45+',
    based: 'Paris, France',
    founded: '1967',
    site: 'https://all.accor.com',
    bestFor: 'Travellers in Europe, Asia and Australia, where Accor has the most hotels.',
    freeNights: 'No award nights: points come off the bill like cash, 2,000 points for €40, at any hotel on any date.',
    tiers: [
      { name: 'Luxury', blurb: 'Grand landmarks and palaces, from Raffles’ butlers to Fairmont’s castles and Sofitel’s French style.', brands: ['Raffles', 'Orient Express', 'Fairmont', 'Sofitel', 'MGallery', 'Emblems Collection', 'Banyan Tree', 'Faena'] },
      { name: 'Lifestyle', blurb: 'Ennismore’s design-led, social hotels with big bars and restaurants, plus Rixos all-inclusive resorts.', brands: ['25hours', 'Mama Shelter', 'The Hoxton', 'SO/', 'Mondrian', 'SLS', 'Delano', 'Rixos'] },
      { name: 'Premium', blurb: 'Upscale hotels for work and holidays, with good gyms and meeting rooms, and chocolate every afternoon at Mövenpick.', brands: ['Pullman', 'Swissôtel', 'Mövenpick', 'Grand Mercure', 'Peppers', 'The Sebel'] },
      { name: 'Midscale', blurb: 'Practical, central hotels; kids stay free at Novotel, and Mercure leans into the local.', brands: ['Novotel', 'Mercure', 'Handwritten Collection', 'TRIBE', 'Mantra', 'Adagio'] },
      { name: 'Economy', blurb: 'Simple, low-cost rooms in almost every European city.', brands: ['ibis', 'ibis Styles', 'ibis budget', 'greet', 'JO&JOE', 'hotelF1'] },
    ],
  },
  minor: {
    hero: H('Anantara Kalutara - Exterior.jpg', 'e/e6', 1024, 'Hasinthawk', 'CC BY-SA 4.0', 'Anantara Kalutara, Sri Lanka'),
    hotels: 'More than 640 in 59 countries',
    based: 'Bangkok, Thailand',
    founded: '1978',
    site: 'https://www.minorhotels.com',
    bestFor: 'Resort lovers in Asia, the Indian Ocean and the Middle East, and city travellers in Spain, Italy and Germany.',
    freeNights: 'No award nights: DISCOVERY Dollars come back as cash to spend at any Global Hotel Alliance hotel.',
    tiers: [
      { name: 'Luxury', blurb: 'Anantara’s resorts with a sense of place, Tivoli’s Portuguese grand hotels and Elewana’s safari lodges.', brands: ['Anantara', 'Elewana Collection', 'The Wolseley Hotels', 'Tivoli', 'Minor Reserve Collection'] },
      { name: 'Premium', blurb: 'Nicer city hotels, often in historic buildings, and bold design at nhow.', brands: ['NH Collection', 'nhow', 'Avani', 'Colbert Collection'] },
      { name: 'Select', blurb: 'Reliable city hotels and apartment hotels at good prices.', brands: ['NH Hotels', 'Oaks', 'iStay'] },
    ],
  },
  melia: {
    hero: H('Main swimming pool at Paradisus by Meliá Bali.jpg', 'b/bf', 4096, 'Paradisus Bali', 'CC BY-SA 4.0', 'Paradisus by Meliá Bali'),
    hotels: 'More than 380 in over 40 countries',
    based: 'Palma de Mallorca, Spain',
    founded: '1956',
    site: 'https://www.melia.com',
    bestFor: 'Beach holidays in Spain, Mexico and the Caribbean, including all-inclusive at Paradisus.',
    freeNights: 'No fixed award chart: MeliáRewards points take money off a stay.',
    tiers: [
      { name: 'Luxury', blurb: 'Palaces and the best beaches, all-inclusive Paradisus resorts and ME’s design and nightlife.', brands: ['Gran Meliá', 'The Meliá Collection', 'ME by Meliá', 'Paradisus'] },
      { name: 'Premium', blurb: 'Meliá’s main city and resort hotels, relaxed INNSiDE city hotels and the new ZEL.', brands: ['Meliá', 'INNSiDE', 'ZEL'] },
      { name: 'Essential', blurb: 'Simple, lively beach hotels and independent hotels that join Meliá.', brands: ['Sol', 'Affiliated by Meliá'] },
    ],
  },
  radisson: {
    hero: H('SAS Royal Hotel, Copenhagen, 1955-1960.jpg', '0/03', 2411, 'seier+seier', 'CC BY 2.0', 'Radisson Collection Royal Hotel, Copenhagen'),
    hotels: 'About 1,600 open or on the way, in 100+ countries',
    based: 'Brussels, Belgium',
    founded: '1909',
    site: 'https://www.radissonhotels.com',
    bestFor: 'Travellers in Europe, the Middle East and Africa who want easy status: Premium takes five nights.',
    freeNights: 'Award nights follow demand. Premium and VIP members can swap points for an upfront room discount.',
    tiers: [
      { name: 'Luxury', blurb: 'Radisson’s top hotels, often in landmark buildings like the Royal Hotel in Copenhagen.', brands: ['Radisson Collection'] },
      { name: 'Upscale', blurb: 'Full-service city and resort hotels, and Park Plaza in gateway cities.', brands: ['Radisson Blu', 'Radisson', 'Park Plaza'] },
      { name: 'Lifestyle', blurb: 'Playful hotels with art and a social bar, each art’otel built around one artist.', brands: ['Radisson RED', 'art’otel', 'Prize by Radisson'] },
      { name: 'Collection', blurb: 'Independent hotels that keep their own names and join Radisson for booking and points.', brands: ['Radisson Individuals'] },
      { name: 'Upper midscale', blurb: 'Simple, bright hotels for good-value stays.', brands: ['Park Inn', 'Country Inn & Suites'] },
    ],
  },
  wyndham: {
    hero: H('Wyndham Grand Pittsburgh Downtown, 2024-09-11-4.jpg', 'e/ec', 3440, 'Cbaile19', 'CC0', 'Wyndham Grand Pittsburgh Downtown'),
    hotels: 'About 9,200 in 95+ countries',
    brandCount: '25',
    based: 'Parsippany, New Jersey',
    founded: '1981',
    site: 'https://www.wyndhamhotels.com',
    bestFor: 'Road trippers on a budget, and anyone after easy status: Gold takes five nights.',
    freeNights: 'Award nights at a set price by hotel: 5,000, 15,000, 30,000 or 45,000 points a bedroom.',
    tiers: [
      { name: 'Distinctive', blurb: 'Wyndham’s top hotels: independent luxury at Registry Collection, upscale Wyndham Grand and Dolce’s retreats.', brands: ['Registry Collection', 'Wyndham Grand', 'Dolce'] },
      { name: 'Lifestyle', blurb: 'Design-led city hotels and Wyndham Alltra all-inclusive resorts.', brands: ['TRYP', 'Wyndham Alltra', 'Vienna House', 'Dazzler', 'Esplendor'] },
      { name: 'Upscale', blurb: 'Full-service hotels and independents that join Wyndham.', brands: ['Wyndham', 'Trademark Collection'] },
      { name: 'Midscale', blurb: 'Comfortable, good-value hotels, most with free breakfast.', brands: ['La Quinta', 'Ramada', 'Wyndham Garden', 'Wingate', 'AmericInn', 'Baymont'] },
      { name: 'Economy', blurb: 'Low-cost roadside hotels across North America.', brands: ['Days Inn', 'Super 8', 'Microtel', 'Travelodge', 'Howard Johnson'] },
      { name: 'Extended stay', blurb: 'Suites with kitchens for longer stays.', brands: ['Hawthorn', 'WaterWalk', 'ECHO Suites'] },
    ],
  },
  choice: {
    hero: H('Cambria Hotel Downtown Asheville (March 2023).jpg', '6/61', 6000, 'DiscoA340', 'CC BY-SA 4.0', 'Cambria Hotel Downtown Asheville'),
    hotels: 'More than 7,500 in 50 countries and territories',
    brandCount: '22',
    based: 'North Bethesda, Maryland',
    founded: '1939',
    site: 'https://www.choicehotels.com',
    bestFor: 'US road trips: a Comfort or Quality Inn with free breakfast almost anywhere you stop.',
    freeNights: 'Award nights are priced by hotel. Titanium members get a yearly award for half off one reward stay.',
    tiers: [
      { name: 'Upscale', blurb: 'Modern Cambria hotels, independent Ascend hotels and, in the Americas, Radisson.', brands: ['Cambria', 'Ascend Collection', 'Radisson Blu', 'Radisson', 'Radisson Individuals'] },
      { name: 'Midscale', blurb: 'Friendly highway and city hotels, almost all with free breakfast.', brands: ['Comfort', 'Quality Inn', 'Sleep Inn', 'Clarion', 'Clarion Pointe', 'Country Inn & Suites', 'Park Inn'] },
      { name: 'Extended stay', blurb: 'Suites and studios with kitchens and weekly rates.', brands: ['WoodSpring Suites', 'Everhome Suites', 'MainStay Suites', 'Suburban Studios'] },
      { name: 'Economy', blurb: 'Basic, low-cost roadside hotels.', brands: ['Econo Lodge', 'Rodeway Inn'] },
    ],
  },
  'best-western': {
    hero: H('Best Western Premier Grand Monarque Hotel & Spa.jpg', '6/6c', 4080, 'Обмен', 'CC BY-SA 3.0', 'Best Western Premier Grand Monarque, Chartres'),
    hotels: 'More than 4,000 in 100+ countries',
    brandCount: '18',
    based: 'Phoenix, Arizona',
    founded: '1946',
    site: 'https://www.bestwestern.com',
    bestFor: 'Road trips and small towns, where an independently owned Best Western is often the only big-name hotel.',
    freeNights: 'From January 2027, Gold members get the fifth night free on five-night award stays. Points never expire.',
    tiers: [
      { name: 'WorldHotels Collection', blurb: 'Independent upscale and luxury hotels, in Luxury, Elite, Distinctive and Crafted levels.', brands: ['WorldHotels'] },
      { name: 'Best Western', blurb: 'The familiar name: Premier for upscale, Plus with a few more comforts, and the classic Best Western.', brands: ['Best Western Premier', 'Best Western Plus', 'Best Western', 'BW Premier Collection', 'BW Signature Collection'] },
      { name: 'Boutique', blurb: 'Small, modern hotels with a local feel.', brands: ['Aiden', 'Glō'] },
      { name: 'Longer stays', blurb: 'Suites with kitchens.', brands: ['Executive Residency', '@HOME'] },
      { name: 'Economy', blurb: 'Simple, good-value hotels, called Sure Hotel in Europe.', brands: ['Sure Hotels'] },
    ],
  },
  'four-seasons': { hero: H('HK Four Seasons Hotel 2008.jpg', '9/90', 1200, 'WiNG', 'CC BY 3.0', 'Four Seasons Hotel Hong Kong'), hotels: 'About 130', based: 'Toronto, Canada', founded: '1960', site: 'https://www.fourseasons.com', bestFor: 'Families and anyone who wants the same warm, easy service in every city.' },
  'mandarin-oriental': { hero: H('MO Bangkok exterior.jpg', '6/6c', 1000, 'Mandarin Oriental Hotel Group', 'CC BY-SA 3.0', 'Mandarin Oriental, Bangkok'), hotels: 'About 40', based: 'Hong Kong', bestFor: 'A city stay with one of the best spas in town.', site: 'https://www.mandarinoriental.com' },
  aman: { hero: H('Amangiri Resort Canyon Point Utah.jpg', '5/5c', 1170, 'POET ARCHITECTURE', 'Public domain', 'Amangiri, Canyon Point, Utah'), based: 'Baar, Switzerland', founded: '1988', bestFor: 'A once-in-a-lifetime, very private retreat in a remote, beautiful place.', site: 'https://www.aman.com' },
  rosewood: { hero: H('Hôtel de Crillon 25 08 2007 n3.jpg', 'f/f9', 2304, 'Claus', 'Public domain', 'Hôtel de Crillon, Paris'), hotels: 'About 30', based: 'Hong Kong', bestFor: 'Luxury that feels like its city, not like a chain.', site: 'https://www.rosewoodhotels.com' },
  peninsula: { hero: H('The Peninsula.jpg', '1/12', 1712, 'Alan Mak', 'CC BY-SA 3.0', 'The Peninsula Hong Kong'), hotels: 'About a dozen', based: 'Hong Kong', founded: '1928', site: 'https://www.peninsula.com', bestFor: 'A classic grand-hotel stay in a big city, with afternoon tea in the lobby.' },
  'shangri-la': {
    hero: H('Breakfast time by the pool, Shangri-La Hotel Singapore - 20120826.jpg', 'f/fd', 3888, 'Andrew Thomas', 'CC BY-SA 2.0', 'Shangri-La Singapore, by the pool'),
    hotels: 'About 100',
    based: 'Hong Kong',
    founded: '1971',
    site: 'https://www.shangri-la.com',
    bestFor: 'Travellers in Asia who want warm service, big breakfasts and status that comes with Singapore Airlines perks.',
    freeNights: 'Points pay for stays, alone or with cash, with no blackout dates.',
  },
  belmond: { hero: H('Hotel Cipriani, Venice.jpg', '3/31', 2812, 'Morn', 'CC BY-SA 3.0', 'Belmond Hotel Cipriani, Venice'), based: 'London, England', bestFor: 'Historic hotels and a famous train journey, for a trip to remember.', site: 'https://www.belmond.com' },
  kempinski: { hero: H('Hotel Adlon (Berlin).jpg', '0/0a', 2153, 'Raimond Spekking', 'CC BY-SA 4.0', 'Hotel Adlon Kempinski, Berlin'), hotels: 'About 80', based: 'Geneva, Switzerland', founded: '1897', bestFor: 'Grand European palace hotels, with GHA DISCOVERY status that also works at Anantara and NH.', site: 'https://www.kempinski.com' },
  jumeirah: { hero: H('Burj Al Arab and Jumeirah Beach (9601659067).jpg', '1/1c', 1600, 'Yacine Hary', 'CC BY 2.0', 'Jumeirah Beach Hotel and the Burj Al Arab, Dubai'), based: 'Dubai', bestFor: 'A Dubai beach holiday, with water park and beach access at many of its hotels.', site: 'https://www.jumeirah.com' },
  omni: { hero: H('Mt. Washington Hotel.jpg', '0/07', 4032, 'rickpilot_2000', 'CC BY 2.0', 'Omni Mount Washington Resort, New Hampshire'), hotels: 'About 50 in the US, Canada and Mexico', based: 'Dallas, Texas', site: 'https://www.omnihotels.com', bestFor: 'Big downtown hotels and historic golf resorts in the US, with free Wi-Fi and a welcome drink for every member.', freeNights: 'Stays earn Omni Credits toward free nights; tiers go by what you spend.' },
};

export const groupGuide = (id: string): GroupGuide => GROUP_GUIDES[id] ?? {};

/** What to expect from a brand kind, for groups whose brands we group by kind. */
export const KIND_TIERS: { kind: BrandKind; name: string; blurb: string }[] = [
  { kind: 'Luxury', name: 'Luxury', blurb: 'The top hotels: the best addresses, more staff per guest, big spas and fine dining.' },
  { kind: 'Lifestyle', name: 'Lifestyle', blurb: 'Design-led hotels with a social lobby bar and a younger crowd.' },
  { kind: 'Upscale', name: 'Upscale', blurb: 'Full-service hotels with restaurants, bars and often a pool or spa.' },
  { kind: 'Resorts', name: 'Resorts', blurb: 'Beach and all-inclusive resorts made for a week of doing little.' },
  { kind: 'Midscale', name: 'Midscale', blurb: 'Simple, comfortable, good-value hotels, often with breakfast included.' },
  { kind: 'Economy', name: 'Economy', blurb: 'The basics at a low price: a clean room and not much more.' },
  { kind: 'Extended stay', name: 'Longer stays', blurb: 'Suites or apartments with kitchens, for a week or more.' },
  { kind: 'Collection', name: 'Collections', blurb: 'Independent hotels with their own names that join the group for its booking and points.' },
  { kind: 'Trains', name: 'Trains', blurb: 'Luxury trains with sleeper cabins and dinner on board.' },
];

/** The hero photo's URL: a 1280px thumbnail, or the original when it's smaller than that. */
export function heroUrl(h: GroupHero): string {
  const f = encodeURIComponent(h.file.replace(/ /g, '_'));
  if (h.width <= 1280) return `https://upload.wikimedia.org/wikipedia/commons/${h.path}/${f}`;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${h.path}/${f}/1280px-${f}`;
}

export const heroCredit = (h: GroupHero) => `${h.artist}, ${h.license} via Wikimedia Commons`;
export const heroLink = (h: GroupHero) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(h.file.replace(/ /g, '_'))}`;
