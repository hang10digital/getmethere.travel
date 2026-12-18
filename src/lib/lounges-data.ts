/**
 * The built-in lounge list and its airports, as plain data (no app modules), so the server (Ask AI, the
 * data ledger) can read it too. lounges.ts applies admin edits on top and holds the lounge helpers.
 */
import { MORE_AIRPORTS, MORE_LOUNGES, MORE_SOURCES, NETWORK_CODES, STATUS_CODES } from './lounges-more-data';
import type { Alliance, AllianceLevel, Network } from './wallet';

export type Airport = { code: string; name: string; city: string; country: string; aliases: string[] };

export const AIRPORTS: Airport[] = [
  { code: 'SAN', name: 'San Diego International', city: 'San Diego', country: 'United States', aliases: ['san diego'] },
  { code: 'LAX', name: 'Los Angeles International', city: 'Los Angeles', country: 'United States', aliases: ['los angeles'] },
  { code: 'SFO', name: 'San Francisco International', city: 'San Francisco', country: 'United States', aliases: ['san francisco'] },
  { code: 'JFK', name: 'John F. Kennedy International', city: 'New York', country: 'United States', aliases: ['new york', 'new york city', 'nyc'] },
  { code: 'LHR', name: 'London Heathrow', city: 'London', country: 'United Kingdom', aliases: ['london', 'heathrow'] },
  { code: 'HND', name: 'Tokyo Haneda', city: 'Tokyo', country: 'Japan', aliases: ['tokyo', 'haneda'] },
  { code: 'NRT', name: 'Tokyo Narita', city: 'Tokyo', country: 'Japan', aliases: ['tokyo', 'narita'] },
  { code: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sydney', country: 'Australia', aliases: ['sydney'] },
  { code: 'LIS', name: 'Lisbon Humberto Delgado', city: 'Lisbon', country: 'Portugal', aliases: ['lisbon', 'lisboa'] },
  { code: 'DFW', name: 'Dallas Fort Worth International', city: 'Dallas', country: 'United States', aliases: ['dallas', 'fort worth', 'dallas fort worth'] },
  { code: 'DEN', name: 'Denver International', city: 'Denver', country: 'United States', aliases: ['denver'] },
  { code: 'SEA', name: 'Seattle-Tacoma International', city: 'Seattle', country: 'United States', aliases: ['seattle', 'sea-tac', 'tacoma'] },
  { code: 'LAS', name: 'Harry Reid International', city: 'Las Vegas', country: 'United States', aliases: ['las vegas', 'vegas'] },
  { code: 'MIA', name: 'Miami International', city: 'Miami', country: 'United States', aliases: ['miami'] },
  { code: 'IAH', name: 'Houston George Bush Intercontinental', city: 'Houston', country: 'United States', aliases: ['houston'] },
  { code: 'ORD', name: "Chicago O'Hare International", city: 'Chicago', country: 'United States', aliases: ['chicago', 'o hare', 'ohare'] },
  { code: 'BOS', name: 'Boston Logan International', city: 'Boston', country: 'United States', aliases: ['boston', 'logan'] },
  { code: 'ATL', name: 'Hartsfield-Jackson Atlanta International', city: 'Atlanta', country: 'United States', aliases: ['atlanta'] },
  { code: 'DOH', name: 'Hamad International', city: 'Doha', country: 'Qatar', aliases: ['doha', 'hamad'] },
  { code: 'DXB', name: 'Dubai International', city: 'Dubai', country: 'United Arab Emirates', aliases: ['dubai'] },
  { code: 'SIN', name: 'Singapore Changi', city: 'Singapore', country: 'Singapore', aliases: ['singapore', 'changi'] },
  { code: 'HKG', name: 'Hong Kong International', city: 'Hong Kong', country: 'Hong Kong', aliases: ['hong kong'] },
  { code: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany', aliases: ['frankfurt'] },
  { code: 'CDG', name: 'Paris Charles de Gaulle', city: 'Paris', country: 'France', aliases: ['paris', 'charles de gaulle'] },
  { code: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Türkiye', aliases: ['istanbul'] },
  ...MORE_AIRPORTS,
];

/** A status rule: this alliance level or higher gets in, usually only on international trips. */
export type StatusRule = { alliance: Alliance; min: AllianceLevel; international?: boolean };

export type Lounge = {
  id: string;
  airport: string;
  name: string;
  terminal: string;
  /** Lounge networks or club memberships that get you in. */
  networks?: Network[];
  status?: StatusRule;
  /** Who else gets in by ticket, e.g. "Business class on United long-haul flights". */
  ticket?: string;
  /** Where it is in the terminal (gate, floor), as the lounge's own, network or airport page puts it; terminal only when none says. */
  where?: string;
  /** When the access rules were last reviewed (YYYY-MM) and where from. */
  checked?: string;
  source?: string;
  /** The official (or reference) page the row was checked against; a tier 1 link makes it verified (data-trust.ts). */
  sourceUrl?: string;
  /** True when an admin has confirmed the location. */
  whereChecked?: boolean;
  /** What's special about this one, added to the kind's description. */
  highlight?: string;
  /** Set by an admin (site_content): a photo, and this lounge's own hours, description and amenities. */
  photo?: { url: string; credit?: string };
  hours?: string;
  about?: string;
  amenities?: string[];
  /** One of the world's standout lounges (editors' pick), shown in Worth arriving early for. */
  standout?: boolean;
};

/** `rest.id` keeps a renamed lounge's old id, so saves, reviews and admin edits stay attached. */
export const L = (airport: string, name: string, terminal: string, rest: Omit<Lounge, 'id' | 'airport' | 'name' | 'terminal'> & { id?: string } = {}): Lounge => ({
  id: `${airport}-${name}-${terminal}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  airport,
  name,
  terminal,
  ...rest,
});

const STAR_GOLD_INTL: StatusRule = { alliance: 'star', min: 'Star Alliance Gold', international: true };
const OW_SAPPHIRE_INTL: StatusRule = { alliance: 'oneworld', min: 'oneworld Sapphire', international: true };
const OW_SAPPHIRE: StatusRule = { alliance: 'oneworld', min: 'oneworld Sapphire' };
const OW_EMERALD: StatusRule = { alliance: 'oneworld', min: 'oneworld Emerald' };
const ST_ELITE_PLUS_INTL: StatusRule = { alliance: 'skyteam', min: 'SkyTeam Elite Plus', international: true };
const STAR_GOLD: StatusRule = { alliance: 'star', min: 'Star Alliance Gold' };

/** Where each built-in row was checked (18 Dec 2026). A tier 1 link makes the row verified (data-trust.ts). */
const read = (source: string, sourceUrl: string) => ({ checked: '2026-12', source: `${source} (read 18 Dec 2026)`, sourceUrl });
const CENTURION = 'https://www.americanexpress.com/en-us/travel/lounges/centurion-network/';
const CHASE = 'https://www.chase.com/sapphire-cards/lounges';
const CAPITAL_ONE = 'https://www.capitalone.com/learn-grow/more-than-money/capital-one-lounges-arriving-in-airports/';
const ALASKA = 'https://www.alaskaair.com/content/airport-lounge/location-and-hours';
const FLAGSHIP = 'https://www.aa.com/web/i18n/travel-info/clubs/flagship-lounge.html';
const AA_JFK = 'https://www.aa.com/i18n/travelInformation/airportAmenities/jfk-club.html';
const DELTA_ONE = 'https://www.delta.com/us/en/delta-sky-club/delta-one-lounge';
const SAN_LOUNGES = 'https://www.san.org/?p=1181';
const SYD_LOUNGES = 'https://www.sydneyairport.com.au/info-sheet/lounges';
const IAH_LOUNGES = 'https://drupal.fly2houston.com/iah/relax';
const ORD_LOUNGES = 'https://flychicago.com/ohare/ServicesAmenities/services/Pages/lounges.aspx';
const ATL_LOUNGES = 'https://www.americanexpress.com/en-us/travel/lounges/the-platinum-card/ATL/';
const BA_T5 = 'https://www.britishairways.com/en-us/information/airport-information/london-heathrow-airport/heathrow-t5';
const LH_RULES = 'https://www.lufthansa.com/us/en/admission-rules';
const UA_2025 = 'https://united.mediaroom.com/2025-04-29-Reimagined-United-Polaris-R-Lounge-Opens-in-Chicago-with-50-More-Space-and-Crate-Barrel-Decor';
const TAP = 'https://flytap.com/en-us/at-the-airport/lounges';
const SQ = 'https://www.singaporeair.com/en_UK/gb/flying-withus/before-the-flight/lounges/silverkris/';

/** The built-in list. Admin changes are applied on top of it into LOUNGES. */
export const BUILT_IN_LOUNGES: Lounge[] = [
  // Every row below was re-read on the lounge's own page, its network's page or the airport's own site on
  // 18 Dec 2026 (Level 1: name, terminal, where in the terminal when a page says so, and who gets in).
  // Rows nothing official confirmed were dropped; renamed lounges keep their old id so saves and edits stay.
  // San Diego
  L('SAN', 'Chase Sapphire Lounge by The Club', 'Terminal 2', {
    networks: ['chase-sapphire', 'priority-pass'],
    where: 'Terminal 2, past security, between Gates 46 and 47',
    ...read('Chase Sapphire Lounges and San Diego Airport lounge list', CHASE),
  }),
  L('SAN', 'Aspire Lounge', 'Terminal 2', {
    id: 'san-airspace-lounge-terminal-2',
    networks: ['priority-pass'],
    where: 'Terminal 2, past the East security checkpoint, turn left towards Gate 33 (between Gates 23 and 33)',
    ...read('Priority Pass: Aspire Lounge San Diego', 'https://www.prioritypass.com/en-GB/lounges/united-states-of-america/san-diego-international/san10-aspire-lounge'),
  }),
  L('SAN', 'Delta Sky Club', 'Terminal 2', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal 2 West, mezzanine level, past security',
    ...read('San Diego Airport lounge list and Amex lounge finder', SAN_LOUNGES),
  }),
  L('SAN', 'United Club', 'Terminal 2', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 2, mezzanine level, past security',
    ...read('San Diego Airport lounge list', SAN_LOUNGES),
  }),
  // Los Angeles
  L('LAX', 'The Centurion Lounge', 'Tom Bradley International', {
    networks: ['centurion'],
    where: 'Tom Bradley International Terminal, past security',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  L('LAX', 'Star Alliance Lounge', 'Tom Bradley International', {
    standout: true,
    status: STAR_GOLD,
    ticket: 'Business or first class on a Star Alliance flight',
    where: 'Tom Bradley International, West Gates, 6th floor (lift next to the Time Tower)',
    ...read('LAX Tom Bradley West Gates directory', 'https://www.flylax.com/media/1419'),
  }),
  L('LAX', 'oneworld Lounge', 'Tom Bradley International', {
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'Tom Bradley International, 5th floor (lifts up from security on the 4th floor)',
    ...read('JAL: Los Angeles lounges', 'https://www.jal.co.jp/en/inter/service/lounge/lax/'),
  }),
  L('LAX', 'Qantas International Business Lounge', 'Tom Bradley International', {
    id: 'lax-qantas-business-lounge-tom-bradley-international',
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'Tom Bradley International, airside, level 5',
    ...read('Qantas: Los Angeles International Business Lounge', 'https://qantas.com/travel/airlines/lounge-locations/los-angeles/tom-bradley/international-business-lounge/global/en'),
  }),
  L('LAX', 'Delta Sky Club', 'Terminal 3', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal 3, past security',
    ...read('Amex lounge finder: LAX', 'https://www.americanexpress.com/en-us/travel/lounges/the-platinum-card/LAX/'),
  }),
  L('LAX', 'Delta One Lounge', 'Terminal 3', {
    ticket: 'Same-day Delta One ticket, or Delta 360 members on a same-day Delta First ticket',
    where: 'Terminal 3, across from the food court',
    ...read('Delta One Lounges', DELTA_ONE),
  }),
  L('LAX', 'Admirals Club', 'Terminal 4', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 4, past security',
    ...read('American Airlines: LAX Admirals Club', 'https://www.aa.com/i18n/travelInformation/airportAmenities/lax-club.html'),
  }),
  L('LAX', 'Flagship Lounge', 'Terminal 4', {
    status: OW_EMERALD,
    ticket: 'Flagship business or first ticket',
    where: 'Terminal 4, past security',
    ...read('American Airlines: Flagship Lounges', FLAGSHIP),
  }),
  L('LAX', 'Alaska Lounge', 'Terminal 6', {
    networks: ['alaska-lounge'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 6, past security',
    ...read('Alaska Lounge locations', ALASKA),
  }),
  L('LAX', 'United Club', 'Terminal 7', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 7, past security',
    ...read('LAX Terminal 7', 'https://www.flylax.com/en/terminals/terminal7'),
  }),
  L('LAX', 'United Polaris Lounge', 'Terminal 7', {
    ticket: 'Polaris business class on a long-haul flight',
    where: 'Terminal 7, between Gates 73 and 75A',
    ...read('United: Polaris Lounge opens at LAX (Jan 2019)', 'https://united.mediaroom.com/2019-01-10-LAs-Newest-Star-The-United-Polaris-Lounge-Opens-at-Los-Angeles-International-Airport'),
  }),
  // San Francisco
  L('SFO', 'The Centurion Lounge', 'Terminal 2', {
    id: 'sfo-the-centurion-lounge-terminal-3',
    networks: ['centurion'],
    where: 'Terminal 2, Concourse D, in a temporary location',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  L('SFO', 'United Club', 'Terminal 3', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 3: one club in the E gates and one in the F gates',
    ...read('United: new clubs (Nov 2015)', 'https://united.mediaroom.com/2015-11-13-United-Opens-New-Clubs-as-Part-of-100-Million-Investment-to-Transform-Lounge-Experience'),
  }),
  L('SFO', 'United Polaris Lounge', 'International G', {
    standout: true,
    ticket: 'Polaris business class on a long-haul flight',
    where: 'International Terminal, near Gate G92',
    ...read('United: Polaris Lounge opens at SFO (Apr 2018)', 'https://united.mediaroom.com/2018-04-25-United-Airlines-Unveils-United-Polaris-Lounge-at-San-Francisco-International-Airport'),
  }),
  L('SFO', 'Cathay Pacific Lounge', 'International Terminal', {
    id: 'sfo-cathay-pacific-lounge-international-a',
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'International Terminal, south departure hall, level 4',
    ...read('Cathay Pacific: San Francisco lounge', 'https://www.cathaypacific.com/cx/en_PH/destinations/lounges/san-francisco-sfo.html'),
  }),
  // New York JFK
  L('JFK', 'The Centurion Lounge', 'Terminal 4', {
    networks: ['centurion'],
    where: 'Terminal 4, past security',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  L('JFK', 'Chase Sapphire Lounge', 'Terminal 4', {
    networks: ['chase-sapphire'],
    where: 'Terminal 4, past security, near Gate A2',
    ...read('Chase Sapphire Lounges', CHASE),
  }),
  L('JFK', 'Capital One Lounge', 'Terminal 4', {
    networks: ['capital-one'],
    where: 'Terminal 4, past security',
    ...read('Capital One Lounges', CAPITAL_ONE),
  }),
  L('JFK', 'Delta Sky Club', 'Terminal 4', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal 4, past security: one club in Concourse A and one in Concourse B',
    ...read('Amex lounge finder: JFK', 'https://www.americanexpress.com/en-us/travel/lounges/the-platinum-card/JFK/'),
  }),
  L('JFK', 'Delta One Lounge', 'Terminal 4', {
    standout: true,
    ticket: 'Same-day Delta One ticket, or Delta 360 members on a same-day Delta First ticket',
    where: 'Terminal 4, between Concourses A and B, next to the main security checkpoint',
    ...read('Delta One Lounges', DELTA_ONE),
  }),
  L('JFK', 'Admirals Club', 'Terminal 8', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 8, past security',
    ...read('American Airlines: JFK clubs', AA_JFK),
  }),
  L('JFK', 'Greenwich Lounge', 'Terminal 8', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 8, past security (run by American and British Airways together)',
    ...read('American Airlines: JFK clubs', AA_JFK),
  }),
  L('JFK', 'Soho Lounge', 'Terminal 8', {
    status: OW_EMERALD,
    ticket: 'First class on a oneworld flight',
    where: 'Terminal 8, past security (run by American and British Airways together)',
    ...read('American Airlines: JFK clubs', AA_JFK),
  }),
  L('JFK', 'Lufthansa Business Lounge', 'Terminal 1', {
    id: 'jfk-lufthansa-lounge-terminal-1',
    status: STAR_GOLD,
    ticket: 'Business or first class on a Lufthansa Group or Star Alliance flight',
    where: 'Terminal 1, past security (a Lufthansa Senator Lounge is there too)',
    ...read('Lufthansa lounge rules and Amex lounge finder: JFK', LH_RULES),
  }),
  L('JFK', 'Aer Lingus Lounge', 'Terminal 6', {
    ticket: 'Aer Lingus business class, or AerClub Silver, Platinum or Concierge',
    where: 'Terminal 6, past security',
    highlight: 'Opened with the new terminal on 3 December 2026: about 4,500 sq ft and 96 seats.',
    checked: '2026-12',
    source: 'AwardWallet news roundup, 5 December 2026',
    sourceUrl: 'https://awardwallet.com/news/travel-news-roundup-december-5-2026/',
  }),
  L('JFK', 'Cathay Pacific Lounge', 'Terminal 6', {
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'Terminal 6, past security',
    highlight: 'Cathay’s first New York lounge, opened 15 December 2026: a noodle bar, shower suites and boarding straight from the lounge.',
    checked: '2026-12',
    source: 'Business Traveller, December 2026 (access expected to match Cathay’s other lounges)',
    sourceUrl: 'https://www.businesstraveller.com/news/cathay-pacific-jfk-lounge-terminal-6/',
  }),
  // London Heathrow
  L('LHR', 'British Airways Galleries Club', 'Terminal 5', {
    status: OW_SAPPHIRE,
    ticket: 'First, Club World or Club Europe on British Airways',
    where: 'Terminal 5A (North and South lounges) and Terminal 5B',
    ...read('British Airways: Heathrow Terminal 5', BA_T5),
  }),
  L('LHR', 'British Airways Galleries First', 'Terminal 5', {
    status: OW_EMERALD,
    ticket: 'First on British Airways',
    where: 'Terminal 5A, South',
    ...read('British Airways: Heathrow Terminal 5 and First lounges', BA_T5),
  }),
  L('LHR', 'British Airways Concorde Room', 'Terminal 5', {
    standout: true,
    ticket: 'First on a scheduled British Airways flight',
    where: 'Terminal 5A, South, along the walkway to the First Lounge',
    ...read('British Airways: First lounges', 'https://www.britishairways.com/content/en/information/lounges/first'),
  }),
  L('LHR', 'Cathay Pacific Lounge', 'Terminal 3', {
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'Terminal 3, Lounge C, near Gate 11',
    ...read('Cathay Pacific: London Heathrow lounge', 'https://www.cathaypacific.com/cx/en_GB/destinations/lounges/london-lhr.html'),
  }),
  L('LHR', 'United Club', 'Terminal 2', {
    networks: ['united-club'],
    status: STAR_GOLD,
    where: 'Terminal 2, past security',
    ...read('United: first flight at Heathrow Terminal 2 (June 2014)', 'https://united.mediaroom.com/2014-06-04-United-Airlines-Operates-First-Flight-at-London-Heathrows-New-Terminal-2'),
  }),
  L('LHR', 'Plaza Premium Lounge', 'Terminal 2', {
    networks: ['priority-pass'],
    where: 'Terminal 2, airside, level 4, next to the terminal transfer area (international flights only)',
    ...read('Priority Pass: Plaza Premium Lounge Heathrow T2', 'https://www.prioritypass.com/en/lounges/united-kingdom/london-heathrow/lhr11-plaza-premium-lounge'),
  }),
  L('LHR', 'Virgin Atlantic Clubhouse', 'Terminal 3', {
    standout: true,
    ticket: 'Virgin Atlantic Upper Class or Delta One from Terminal 3',
    where: 'Terminal 3, in the Upper Class Wing',
    ...read('Virgin Atlantic: Heathrow Clubhouse', 'https://flywith.virginatlantic.com/gb/en/at-the-airport/clubhouses-airport-lounges/london-heathrow-clubhouse.html'),
  }),
  // Tokyo Haneda
  L('HND', 'ANA Lounge', 'Terminal 3', {
    status: STAR_GOLD,
    ticket: 'Business class on an ANA Group or Star Alliance flight',
    where: 'Terminal 3, level 4, across from Gate 110',
    ...read('ANA: Haneda international lounges', 'https://ana.co.jp/en/jp/guide/lounge/international/hnd'),
  }),
  L('HND', 'JAL Sakura Lounge', 'Terminal 3', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 3, main building, 4th floor',
    ...read('JAL: Haneda international lounges', 'https://www.jal.co.jp/en/inter/service/lounge/hnd/'),
  }),
  // Tokyo Narita
  L('NRT', 'ANA Lounge', 'Terminal 1', {
    status: STAR_GOLD,
    ticket: 'Business class on an ANA Group or Star Alliance flight',
    where: 'Terminal 1, Satellites 2 and 5',
    ...read('ANA: Narita lounges', 'https://www.ana.co.jp/en/au/travel-information/lounges/narita/'),
  }),
  L('NRT', 'JAL Sakura Lounge', 'Terminal 2', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 2, main building, 3rd floor (the satellite lounge is closed)',
    ...read('JAL: Narita lounges', 'https://www.jal.co.jp/en/inter/service/lounge/nrt/'),
  }),
  // Sydney
  L('SYD', 'The Centurion Lounge', 'Terminal 1 (International)', {
    id: 'syd-the-american-express-lounge-terminal-1-international',
    networks: ['centurion'],
    where: 'Terminal 1 (International), past security, down to level 1, near Gates 50–63',
    ...read('Amex: The Centurion Lounge Sydney', 'https://www.americanexpress.com/en-au/credit-cards/membership-benefits/travel/airport-lounges/the-centurion-lounge/sydney/index.html'),
  }),
  L('SYD', 'Qantas International Business Lounge', 'Terminal 1 (International)', {
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'Terminal 1 (International), airside after passport control, level 3 (up the escalators)',
    ...read('Qantas: Sydney International Business Lounge', 'https://qantas.com/travel/airlines/lounge-locations/sydney/international-t1/international-business-lounge/global/en'),
  }),
  L('SYD', 'Qantas International First Lounge', 'Terminal 1 (International)', {
    standout: true,
    status: OW_EMERALD,
    ticket: 'First class on a oneworld flight',
    where: 'Terminal 1 (International), airside after passport control, level 3',
    ...read('Sydney Airport: lounges', SYD_LOUNGES),
  }),
  L('SYD', 'Air New Zealand Lounge', 'Terminal 1 (International)', {
    status: STAR_GOLD,
    ticket: 'Business class on a Star Alliance flight',
    where: 'Terminal 1 (International), after customs, level 3, near Gate 59',
    ...read('Sydney Airport: lounges', SYD_LOUNGES),
  }),
  // Lisbon
  L('LIS', 'TAP Premium Lounge Tejo', 'Terminal 1', {
    id: 'lis-tap-premium-lounge-terminal-1',
    status: STAR_GOLD,
    ticket: 'Business class on TAP or a Star Alliance flight (Schengen flights)',
    where: 'Terminal 1, Schengen area',
    ...read('TAP: lounges', TAP),
  }),
  L('LIS', 'TAP Premium Lounge Atlântico', 'Terminal 1', {
    status: STAR_GOLD,
    ticket: 'Business class on TAP or a Star Alliance flight (non-Schengen flights)',
    where: 'Terminal 1, non-Schengen area',
    ...read('TAP: lounges', TAP),
  }),
  // Dallas Fort Worth
  L('DFW', 'The Centurion Lounge', 'Terminal D', {
    networks: ['centurion'],
    where: 'Terminal D, past security',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  L('DFW', 'Capital One Lounge', 'Terminal D', {
    networks: ['capital-one'],
    where: 'Terminal D, past security, near Gate D22',
    ...read('Capital One Lounges', CAPITAL_ONE),
  }),
  L('DFW', 'Admirals Club', 'Terminal D', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal D, past security',
    ...read('American Airlines: DFW clubs', 'https://www.aa.com/i18n/travelInformation/airportAmenities/dfw-club.html'),
  }),
  L('DFW', 'Flagship Lounge', 'Terminal D', {
    status: OW_EMERALD,
    ticket: 'Flagship business or first ticket',
    where: 'Terminal D, past security',
    ...read('American Airlines: Flagship Lounges', FLAGSHIP),
  }),
  // Denver
  L('DEN', 'The Centurion Lounge', 'Concourse C', {
    networks: ['centurion'],
    where: 'Concourse C, past security',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  L('DEN', 'Capital One Lounge', 'Concourse A', {
    networks: ['capital-one'],
    where: 'Concourse A, past security, near Gate 34',
    ...read('Capital One Lounges', CAPITAL_ONE),
  }),
  L('DEN', 'United Club', 'Concourse B', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Concourse B West, past security',
    ...read('United: Polaris and club news (Apr 2025)', UA_2025),
  }),
  // Seattle
  L('SEA', 'The Centurion Lounge', 'Central Terminal', {
    id: 'sea-the-centurion-lounge-concourse-b',
    networks: ['centurion'],
    where: 'Central Terminal, past security',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  L('SEA', 'Alaska Lounge', 'Concourse C', {
    networks: ['alaska-lounge'],
    status: OW_SAPPHIRE_INTL,
    where: 'Concourse C, past security',
    ...read('Alaska Lounge locations', ALASKA),
  }),
  L('SEA', 'Alaska Lounge', 'North Satellite', {
    networks: ['alaska-lounge'],
    status: OW_SAPPHIRE_INTL,
    where: 'North Satellite (N gates), past security',
    ...read('Alaska Lounge locations', ALASKA),
  }),
  L('SEA', 'Delta Sky Club', 'Concourse A', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Concourse A, near Gate 11 (the Delta One Lounge is on its upper level)',
    ...read('Delta One Lounges', DELTA_ONE),
  }),
  // Las Vegas
  L('LAS', 'The Centurion Lounge', 'Terminal 1, Concourse D', {
    networks: ['centurion'],
    where: 'Terminal 1, Concourse D, past security',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  // Miami
  L('MIA', 'The Centurion Lounge', 'Concourse D', {
    networks: ['centurion'],
    where: 'North Terminal, Concourse D, past security',
    ...read('Amex Centurion Lounge network', CENTURION),
  }),
  L('MIA', 'Admirals Club', 'Concourse D', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Concourse D, past security',
    ...read('American Airlines: MIA clubs', 'https://www.aa.com/i18n/travelInformation/airportAmenities/mia-club.html'),
  }),
  L('MIA', 'Flagship Lounge', 'Concourse D', {
    status: OW_EMERALD,
    ticket: 'Flagship business or first ticket',
    where: 'Concourse D, past security',
    ...read('American Airlines: Flagship Lounges', FLAGSHIP),
  }),
  // Houston
  L('IAH', 'The Centurion Lounge', 'Terminal D', {
    networks: ['centurion'],
    where: 'Terminal D, mezzanine: take the lift in the duty free shop near Gate D12',
    ...read('Houston Airports: IAH lounges', IAH_LOUNGES),
  }),
  L('IAH', 'United Polaris Lounge', 'Terminal E', {
    ticket: 'Polaris business class on a long-haul flight',
    where: 'Terminal E, near Gate E12, 4th floor (take the lift)',
    ...read('Houston Airports: IAH lounges', IAH_LOUNGES),
  }),
  L('IAH', 'United Club', 'Terminal E', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal E, near Gates E11 and E12',
    ...read('Houston Airports: IAH lounges', IAH_LOUNGES),
  }),
  L('IAH', 'United Club', 'Terminal B', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal B North concourse, past security',
    highlight: 'Opened October 2026: 54,000 sq ft and seats for up to 800, an outdoor terrace and two full-service bars. United calls it the largest airline lounge in the Americas.',
    checked: '2026-12',
    source: 'Axios Houston, 22 October 2026',
    sourceUrl: 'https://www.axios.com/local/houston/2026/10/22/united-airlines-terminal-b-iah-bush-airport',
  }),
  // Chicago O'Hare
  L('ORD', 'United Polaris Lounge', 'Terminal 1', {
    ticket: 'Polaris business class, or a premium cabin on a Star Alliance international flight',
    where: 'Terminal 1, near Gate C18',
    ...read('Chicago Airports: O’Hare lounges', ORD_LOUNGES),
  }),
  L('ORD', 'United Club', 'Terminal 1', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 1: clubs near Gates B6, B18 and C10 (Terminal 2 has more near E7 and F9)',
    ...read('Chicago Airports: O’Hare lounges', ORD_LOUNGES),
  }),
  L('ORD', 'Flagship Lounge', 'Terminal 3', {
    status: OW_EMERALD,
    ticket: 'Flagship business or first ticket',
    where: 'Terminal 3, near Gates H6/K6',
    ...read('Chicago Airports: O’Hare lounges', ORD_LOUNGES),
  }),
  L('ORD', 'Admirals Club', 'Terminal 3', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 3: clubs near Gates G8, L2A and H6/K6',
    ...read('Chicago Airports: O’Hare lounges', ORD_LOUNGES),
  }),
  // Boston
  L('BOS', 'Chase Sapphire Lounge by The Club', 'Terminal B', {
    networks: ['chase-sapphire', 'priority-pass'],
    where: 'Terminal B, past security, near Gate B40',
    ...read('Chase Sapphire Lounges', CHASE),
  }),
  L('BOS', 'Delta Sky Club', 'Terminal A', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal A, main terminal, near Gate A7',
    ...read('American Express lounge finder: Delta Sky Club, Boston', 'https://www.americanexpress.com/en-us/travel/lounges/the-platinum-card/BOS/Delta-Sky-Club-Gate-A6-Main-Terminal-BL6VPYxwkr/'),
  }),
  // Atlanta
  L('ATL', 'Delta Sky Club', 'Concourse F', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Concourse F (international), mezzanine level',
    ...read('Amex lounge finder: ATL', ATL_LOUNGES),
  }),
  L('ATL', 'The Club ATL', 'Concourse F', {
    networks: ['priority-pass'],
    where: 'Concourse F (international), mezzanine level, next to the interfaith chapel',
    ...read('Chase: Priority Pass at ATL', 'https://www.chase.com/personal/credit-cards/education/basics/priority-pass-atl'),
  }),
  // Doha
  L('DOH', 'Al Mourjan Business Lounge', 'Hamad International', {
    standout: true,
    ticket: 'First or business class on Qatar Airways or a oneworld airline',
    where: 'Hamad International, level 3',
    ...read('Qatar Airways: Al Mourjan Business Lounge', 'https://www.qatarairways.com/en-gb/lounges/al-mourjan.html'),
  }),
  L('DOH', 'Al Safwa First Lounge', 'Hamad International', {
    standout: true,
    ticket: 'First class on Qatar Airways',
    where: 'Hamad International, past security',
    ...read('Qatar Airways: lounges', 'https://www.qatarairways.com/en-ie/lounges.html'),
  }),
  // Dubai
  L('DXB', 'Emirates Business Class Lounge', 'Terminal 3', {
    standout: true,
    ticket: 'Business class on Emirates (Skywards members by tier)',
    where: 'Terminal 3, Concourses A, B and C; on Concourse A you board straight from the lounge',
    ...read('Emirates: Business Class lounges', 'https://emirates.com/english/experience/our-lounges/business-class'),
  }),
  L('DXB', 'Emirates First Class Lounge', 'Terminal 3', {
    standout: true,
    ticket: 'First class on Emirates, or Skywards Platinum',
    where: 'Terminal 3, Concourses B and C (being redone; a temporary lounge is open on Concourse B)',
    ...read('Emirates: First Class lounges', 'https://www.emirates.com/za/english/experience/our-lounges/first-class/'),
  }),
  // Singapore
  L('SIN', 'SilverKris Lounge', 'Terminal 3', {
    standout: true,
    status: STAR_GOLD,
    ticket: 'Business class on Singapore Airlines or a Star Alliance flight',
    where: 'Terminal 3, level 3, nearer the A gates (open 24 hours)',
    ...read('Singapore Airlines: SilverKris Lounge', SQ),
  }),
  L('SIN', 'The Private Room', 'Terminal 3', {
    standout: true,
    ticket: 'Suites or first class on Singapore Airlines',
    where: 'Terminal 3, after immigration',
    ...read('Singapore Airlines: SilverKris Lounge', SQ),
  }),
  // Hong Kong
  L('HKG', 'Cathay Pacific The Pier Business', 'Terminal 1', {
    standout: true,
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 1, level 6, near Gate 65',
    ...read('Cathay Pacific: The Pier', 'https://www.cathaypacific.com/cx/en_BH/destinations/lounges/hong-kong-hkg/the-pier.html'),
  }),
  L('HKG', 'Cathay Pacific The Wing First', 'Terminal 1', {
    standout: true,
    status: OW_EMERALD,
    ticket: 'First class on a oneworld flight',
    where: 'Terminal 1, near Gates 1–4',
    ...read('Cathay Pacific: The Wing', 'https://cathaypacific.com/cx/en_ZA/destinations/lounges/hong-kong-hkg/the-wing.html'),
  }),
  // Frankfurt
  L('FRA', 'Lufthansa First Class Lounge', 'Terminal 1', {
    id: 'fra-lufthansa-first-class-terminal-terminal-1',
    standout: true,
    ticket: 'First class on Lufthansa',
    where: 'Terminal 1: Pier A at Gate A13 (Schengen flights) and Pier B between Gates B22 and B24 (non-Schengen)',
    ...read('Lufthansa: First Class Lounges', 'https://lufthansa.com/pt/en/first-class-lounges'),
  }),
  L('FRA', 'Lufthansa Senator Lounge', 'Terminal 1', {
    status: STAR_GOLD,
    ticket: 'First class on Lufthansa, SWISS or a Star Alliance flight (Senators and HON Circle too)',
    where: 'Terminal 1: Concourse A (Schengen) and Concourse B (non-Schengen)',
    ...read('Lufthansa: lounge admission rules', LH_RULES),
  }),
  // Paris Charles de Gaulle
  L('CDG', 'Air France La Première Lounge', 'Terminal 2E', {
    standout: true,
    ticket: 'La Première (first class) on Air France',
    where: 'Terminal 2E',
    ...read('Air France: exceptional airport lounges', 'https://corporate.airfrance.com/en/exceptional-airport-lounges'),
  }),
  L('CDG', 'Air France Business Lounge', 'Terminal 2E', {
    status: ST_ELITE_PLUS_INTL,
    ticket: 'Business class on Air France (Standard or Flex fare); Flying Blue Gold and Platinum too',
    where: 'Terminal 2E: lounges in Halls K, L and M',
    ...read('Air France: lounges', 'https://wwws.airfrance.fr/en/information/prepare/salons'),
  }),
  // Istanbul
  L('IST', 'Turkish Airlines Lounge Business', 'Istanbul Airport', {
    standout: true,
    ticket: 'Business class on Turkish Airlines or a Star Alliance airline (Star Alliance Gold and Miles&Smiles Elite go to the separate Miles&Smiles lounge)',
    where: 'Istanbul Airport, international terminal, past passport control',
    ...read('Turkish Airlines: lounge terms', 'https://www.turkishairlines.com/en-gb/any-questions/lounge/terms-and-conditions/'),
  }),
  ...MORE_LOUNGES.map((m) =>
    L(m.a, m.n, m.t, {
      ...(m.id && { id: m.id }),
      networks: m.net ? m.net.split(' ').map((c) => NETWORK_CODES[c]) : undefined,
      status: m.st ? STATUS_CODES[m.st] : undefined,
      ticket: m.tk,
      where: m.w,
      highlight: m.h,
      standout: m.so,
      ...(m.src && MORE_SOURCES[m.src]
        ? read(...MORE_SOURCES[m.src])
        : { checked: '2026-12', source: 'Official lounge, Priority Pass, Amex and Chase pages (16 Dec 2026)' }),
    }),
  ),
];
