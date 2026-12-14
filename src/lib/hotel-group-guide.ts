/**
 * The guide half of a hotel group's page: a hero photo with its credit, a few facts for At a glance,
 * the group's own way of grouping its brands (Marriott's Luxury / Premium / Select / Longer stays /
 * Collections) with a line on what to expect from each, and the free-night rule of its program.
 *
 * Checked December 2026 against the groups' own pages: marriott.com/brands (brand groups) and Marriott's
 * 10,000th-hotel release (June 2026); Hilton's Q3 2026 fact sheet (9,620 hotels, 28 brands, 144
 * countries); Hyatt's brand portfolios (January 2026 release); IHG's brand page (7,186 open hotels,
 * 21 brands, 30 September 2026). Other groups use the summaries in hotel-brand-data.ts and get their
 * brand groups from each brand's kind (hotel-sub-brand-data.ts).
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
    hotels: 'More than 5,600',
    based: 'Paris, France',
    founded: '1967',
    site: 'https://all.accor.com',
    bestFor: 'Travellers in Europe, Asia and Australia, where Accor has the most hotels.',
    freeNights: 'No award nights: points come off the bill like cash, 2,000 points for €40, at any hotel on any date.',
  },
  'four-seasons': { hero: H('HK Four Seasons Hotel 2008.jpg', '9/90', 1200, 'WiNG', 'CC BY 3.0', 'Four Seasons Hotel Hong Kong'), based: 'Toronto, Canada', founded: '1960', site: 'https://www.fourseasons.com' },
  'mandarin-oriental': { hero: H('MO Bangkok exterior.jpg', '6/6c', 1000, 'Mandarin Oriental Hotel Group', 'CC BY-SA 3.0', 'Mandarin Oriental, Bangkok'), based: 'Hong Kong', site: 'https://www.mandarinoriental.com' },
  aman: { hero: H('Amangiri Resort Canyon Point Utah.jpg', '5/5c', 1170, 'POET ARCHITECTURE', 'Public domain', 'Amangiri, Canyon Point, Utah'), founded: '1988', site: 'https://www.aman.com' },
  rosewood: { hero: H('Hôtel de Crillon 25 08 2007 n3.jpg', 'f/f9', 2304, 'Claus', 'Public domain', 'Hôtel de Crillon, Paris'), based: 'Hong Kong', site: 'https://www.rosewoodhotels.com' },
  peninsula: { hero: H('The Peninsula.jpg', '1/12', 1712, 'Alan Mak', 'CC BY-SA 3.0', 'The Peninsula Hong Kong'), based: 'Hong Kong', founded: '1928', site: 'https://www.peninsula.com' },
  'shangri-la': {
    hero: H('Breakfast time by the pool, Shangri-La Hotel Singapore - 20120826.jpg', 'f/fd', 3888, 'Andrew Thomas', 'CC BY-SA 2.0', 'Shangri-La Singapore, by the pool'),
    based: 'Hong Kong',
    founded: '1971',
    site: 'https://www.shangri-la.com',
  },
  belmond: { hero: H('Hotel Cipriani, Venice.jpg', '3/31', 2812, 'Morn', 'CC BY-SA 3.0', 'Belmond Hotel Cipriani, Venice'), based: 'London, England', site: 'https://www.belmond.com' },
  kempinski: { hero: H('Hotel Adlon (Berlin).jpg', '0/0a', 2153, 'Raimond Spekking', 'CC BY-SA 4.0', 'Hotel Adlon Kempinski, Berlin'), founded: '1897', site: 'https://www.kempinski.com' },
  jumeirah: { hero: H('Burj Al Arab and Jumeirah Beach (9601659067).jpg', '1/1c', 1600, 'Yacine Hary', 'CC BY 2.0', 'Jumeirah Beach Hotel and the Burj Al Arab, Dubai'), based: 'Dubai', site: 'https://www.jumeirah.com' },
  omni: { hero: H('Mt. Washington Hotel.jpg', '0/07', 4032, 'rickpilot_2000', 'CC BY 2.0', 'Omni Mount Washington Resort, New Hampshire'), based: 'Dallas, Texas', site: 'https://www.omnihotels.com' },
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
