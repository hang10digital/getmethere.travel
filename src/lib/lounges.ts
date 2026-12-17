/**
 * Airport lounges: a curated starter list for the airports our travellers use most, and who gets in.
 * Lounge rules change often (guest policies, visit caps, opening hours), so the app shows these as a
 * guide and always says to check before going. Last reviewed December 2026.
 *
 * Later: a lounge data provider (e.g. LoungeBuddy-style feeds or Priority Pass's partner API) could
 * replace LOUNGES without changing callers.
 */
import { airlineCode } from './airlines';
import { MORE_AIRPORTS, MORE_LOUNGES, NETWORK_CODES, STATUS_CODES } from './lounges-more-data';
import { placeInfo } from './places';
import { isShown, loungeConfidence } from './data-trust';
import { onContentEdits, type ContentEdits } from './site-content';
import type { ItineraryItem } from './types';
import {
  ALLIANCE_NAMES,
  ALLIANCE_OF,
  allianceStatus,
  CARDS,
  cardLabel,
  levelRank,
  MEMBERSHIPS,
  NETWORK_NAMES,
  passesOf,
  type Alliance,
  type AllianceLevel,
  type CardProduct,
  type Membership,
  type Network,
  type Wallet,
} from './wallet';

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
type StatusRule = { alliance: Alliance; min: AllianceLevel; international?: boolean };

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
  /** Where it is in the terminal, from public lounge guides (approximate unless an admin confirmed it). */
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

/** What an admin can change about a lounge, as stored in site_content (kind 'lounge', key = lounge id). */
export type LoungeEdit = {
  name?: string;
  terminal?: string;
  where?: string;
  photo_url?: string;
  photo_credit?: string;
  hours?: string;
  about?: string;
  amenities?: string[];
  ticket?: string;
  networks?: Network[];
  /** Taken off the site (kept so it can be brought back). */
  hidden?: boolean;
  /** A lounge that isn't in the built-in list; needs airport, name and terminal. */
  added?: boolean;
  airport?: string;
};

const L = (airport: string, name: string, terminal: string, rest: Omit<Lounge, 'id' | 'airport' | 'name' | 'terminal'> = {}): Lounge => ({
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

/** The built-in list. Admin changes are applied on top of it into LOUNGES. */
export const BUILT_IN_LOUNGES: Lounge[] = [
  // San Diego
  L('SAN', 'Chase Sapphire Lounge by The Club', 'Terminal 2', {
    networks: ['chase-sapphire', 'priority-pass'],
    where: 'Terminal 2 West, past security',
    highlight: 'Expect a San Diego flavour: local craft beer on tap and a menu with Baja-style dishes.',
  }),
  L('SAN', 'Airspace Lounge', 'Terminal 2', {
    networks: ['priority-pass'],
    where: 'Terminal 2, past security, in the gate area',
    highlight: 'Small and simple: a good spot for a coffee and a quieter seat than the gate.',
  }),
  L('SAN', 'Delta Sky Club', 'Terminal 2', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal 2, past security, near the Delta gates',
  }),
  L('SAN', 'United Club', 'Terminal 2', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 2, past security, near the United gates',
  }),
  // Los Angeles
  L('LAX', 'The Centurion Lounge', 'Tom Bradley International', {
    networks: ['centurion'],
    where: 'Tom Bradley International, past security, upstairs from the main hall',
    highlight: 'One of the bigger Centurion Lounges, with a California-inspired menu and a long bar.',
  }),
  L('LAX', 'Plaza Premium Lounge', 'Tom Bradley International', {
    networks: ['priority-pass'],
    where: 'Tom Bradley International, past security, upstairs',
    highlight: 'Runway views and made-to-order noodles; it gets busy before the late-evening Asia departures.',
  }),
  L('LAX', 'Star Alliance Lounge', 'Tom Bradley International', {
    standout: true,
    status: STAR_GOLD,
    ticket: 'Business or first class on a Star Alliance flight',
    where: 'Tom Bradley International, past security, on the top level',
    highlight: 'Known for its outdoor terrace with fire pits and views of the airfield.',
  }),
  L('LAX', 'oneworld Lounge', 'Tom Bradley International', {
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'Tom Bradley International, past security, on the top level',
    highlight: 'Separate business and first class rooms, with a dining area for first class guests.',
  }),
  L('LAX', 'Qantas Business Lounge', 'Tom Bradley International', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Tom Bradley International, past security, upstairs',
    highlight: 'Australian-style food and wine before the long flights to Sydney and Melbourne.',
  }),
  L('LAX', 'Delta Sky Club', 'Terminal 3', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal 3, past security, near the Delta gates',
    highlight: 'Has an open-air Sky Deck, which is the nicest place to wait at LAX on a sunny day.',
  }),
  L('LAX', 'Delta One Lounge', 'Terminal 3', {
    ticket: 'Delta One (business class) ticket',
    where: 'Terminal 3, past security, near the Delta gates',
    highlight: 'Sit-down brasserie dining, a wellness area and a calm terrace, only for Delta One passengers.',
  }),
  L('LAX', 'Admirals Club', 'Terminal 4', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 4, past security, near the American gates',
  }),
  L('LAX', 'Flagship Lounge', 'Terminal 4', {
    status: { alliance: 'oneworld', min: 'oneworld Emerald', international: true },
    ticket: 'Flagship business or first ticket',
    where: 'Terminal 4, past security, next to the Admirals Club',
    highlight: "American's premium lounge: a buffet with hot dishes, a Champagne bar and showers.",
  }),
  L('LAX', 'Alaska Lounge', 'Terminal 6', {
    networks: ['alaska-lounge'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 6, past security, upstairs above the gates',
    highlight: 'Famous for its make-your-own pancake machine and a local beer and wine list.',
  }),
  L('LAX', 'United Club', 'Terminal 7', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 7, past security, near the United gates',
  }),
  L('LAX', 'United Polaris Lounge', 'Terminal 7', {
    ticket: 'Polaris business class on a long-haul flight',
    where: 'Terminal 7, past security, near Gate 71A',
    highlight: 'A sit-down restaurant, quiet suites with daybeds and showers before an overnight flight.',
  }),
  // San Francisco
  L('SFO', 'The Centurion Lounge', 'Terminal 3', {
    networks: ['centurion'],
    where: 'Terminal 3, Concourse F, past security, near the start of the concourse',
    highlight: 'Bay Area food and wine, and one of the busiest Centurion Lounges, so expect a wait at peak times.',
  }),
  L('SFO', 'United Club', 'Terminal 3', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 3, past security, in Concourse F',
  }),
  L('SFO', 'United Polaris Lounge', 'International G', {
    standout: true,
    ticket: 'Polaris business class on a long-haul flight',
    where: 'International Terminal, G gates, past security, near Gate G93',
    highlight: 'Sit-down dining, quiet suites and showers before long flights across the Pacific.',
  }),
  L('SFO', 'Cathay Pacific Lounge', 'International A', {
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'International Terminal, A gates, past security',
    highlight: 'Known for its noodle bar, serving wonton noodles and dan dan noodles made to order.',
  }),
  // New York JFK
  L('JFK', 'The Centurion Lounge', 'Terminal 4', {
    networks: ['centurion'],
    where: 'Terminal 4, past security, near the B gates',
    highlight: 'A large Centurion Lounge with a speakeasy-style bar and a quiet room for working.',
  }),
  L('JFK', 'Chase Sapphire Lounge', 'Terminal 4', {
    networks: ['chase-sapphire'],
    where: 'Terminal 4, past security',
    highlight: 'Run with Etihad: New York-inspired dishes, a full bar and wellness rooms.',
  }),
  L('JFK', 'Capital One Lounge', 'Terminal 4', {
    networks: ['capital-one'],
    where: 'Terminal 4, past security',
    highlight: 'Grab-and-go local food, a full bar and showers, with spaces built for a quick stop.',
  }),
  L('JFK', 'Delta Sky Club', 'Terminal 4', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal 4, past security, near the Delta gates',
    highlight: 'Delta runs more than one club here; the one with the outdoor Sky Deck is worth finding.',
  }),
  L('JFK', 'Delta One Lounge', 'Terminal 4', {
    standout: true,
    ticket: 'Delta One (business class) ticket',
    where: 'Terminal 4, past security, near the Delta gates',
    highlight: "Delta's flagship lounge: a brasserie, a spa area, showers and a terrace.",
  }),
  L('JFK', 'Admirals Club', 'Terminal 8', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 8, past security',
  }),
  L('JFK', 'Greenwich Lounge', 'Terminal 8', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 8, past security',
    highlight: 'Run by American and British Airways together, for business class passengers.',
  }),
  L('JFK', 'Soho Lounge', 'Terminal 8', {
    status: OW_EMERALD,
    ticket: 'First class on a oneworld flight',
    where: 'Terminal 8, past security, next to the Greenwich Lounge',
    highlight: 'The first class lounge of the pair, with table-service dining.',
  }),
  L('JFK', 'Lufthansa Lounge', 'Terminal 1', {
    status: STAR_GOLD,
    ticket: 'Business class on a Star Alliance flight',
    where: 'Terminal 1, past security',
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
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 5A main building, past security (North and South lounges)',
    highlight: 'Two big lounges with a self-service bar and runway views; the South one is usually calmer.',
  }),
  L('LHR', 'British Airways Galleries First', 'Terminal 5', {
    status: OW_EMERALD,
    ticket: 'First class on a oneworld flight',
    where: 'Terminal 5A main building, past security, next to Galleries Club South',
    highlight: 'Quieter than the Club lounges, with a Champagne bar and a sit-down brasserie.',
  }),
  L('LHR', 'Cathay Pacific Lounge', 'Terminal 3', {
    status: OW_SAPPHIRE,
    ticket: 'Business or first class on a oneworld flight',
    where: 'Terminal 3, past security, upstairs',
    highlight: 'The noodle bar and the Long Bar make this a favourite oneworld lounge at Heathrow.',
  }),
  L('LHR', 'United Club', 'Terminal 2', {
    networks: ['united-club'],
    status: STAR_GOLD,
    where: 'Terminal 2B satellite, past security',
  }),
  L('LHR', 'Plaza Premium Lounge', 'Terminal 2', {
    networks: ['priority-pass'],
    where: 'Terminal 2, past security',
  }),
  L('LHR', 'Virgin Atlantic Clubhouse', 'Terminal 3', {
    standout: true,
    ticket: 'Virgin Atlantic Upper Class ticket',
    where: 'Terminal 3, past security (Upper Class has its own private security lane)',
    highlight: 'A cocktail bar, a brasserie with table service, a roof terrace and a spa.',
  }),
  // Tokyo Haneda
  L('HND', 'ANA Lounge', 'Terminal 3', {
    status: STAR_GOLD,
    ticket: 'Business class on a Star Alliance flight',
    where: 'Terminal 3, past passport control, near the ANA gates',
    highlight: 'A noodle bar with fresh ramen and udon, and big windows over the apron.',
  }),
  L('HND', 'JAL Sakura Lounge', 'Terminal 3', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 3, past passport control, near the JAL gates',
    highlight: 'Famous for its JAL beef curry, plus Japanese drinks and quiet seating.',
  }),
  // Tokyo Narita
  L('NRT', 'ANA Lounge', 'Terminal 1', {
    status: STAR_GOLD,
    ticket: 'Business class on a Star Alliance flight',
    where: 'Terminal 1, past passport control, near the ANA gates',
    highlight: 'Made-to-order noodles and a quiet place before long flights to the US and Europe.',
  }),
  L('NRT', 'JAL Sakura Lounge', 'Terminal 2', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 2, past passport control, near the JAL gates',
    highlight: 'JAL beef curry, sushi at busy times and showers before an overnight flight.',
  }),
  L('NRT', 'IASS Executive Lounge', 'Terminal 2', {
    networks: ['priority-pass'],
    where: 'Terminal 2, past passport control',
    highlight: 'A simple lounge with drinks and snacks, handy if you have Priority Pass and a long wait.',
  }),
  // Sydney
  L('SYD', 'The American Express Lounge', 'Terminal 1 (International)', {
    networks: ['centurion'],
    where: 'Terminal 1 (International), escalator or lift down to level 1, near gates 50–63',
    highlight: 'Australian wines and a hot menu by local chefs, with views over the airfield.',
  }),
  L('SYD', 'Qantas International Business Lounge', 'Terminal 1 (International)', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'International terminal, past passport control, upstairs',
    highlight: 'Big and busy before the evening departures, with a deli, hot food and showers.',
  }),
  L('SYD', 'Qantas International First Lounge', 'Terminal 1 (International)', {
    standout: true,
    status: OW_EMERALD,
    ticket: 'First class on a oneworld flight',
    where: 'International terminal, past passport control, upstairs',
    highlight: 'One of the best first class lounges anywhere: à la carte dining, a spa and runway views.',
  }),
  L('SYD', 'Air New Zealand Lounge', 'Terminal 1 (International)', {
    status: STAR_GOLD,
    ticket: 'Business class on a Star Alliance flight',
    where: 'International terminal, past passport control',
    highlight: 'New Zealand wines, a barista and a light menu before the short hop across the Tasman.',
  }),
  // Lisbon
  L('LIS', 'ANA Lounge', 'Terminal 1', {
    networks: ['priority-pass'],
    where: 'Terminal 1, past security',
    highlight: "Run by the airport (ANA here is Portugal's airport company, not the Japanese airline).",
  }),
  L('LIS', 'TAP Premium Lounge', 'Terminal 1', {
    status: STAR_GOLD,
    ticket: 'Business class on a Star Alliance flight',
    where: 'Terminal 1, past security (separate lounges for Schengen and non-Schengen flights)',
    highlight: 'Portuguese snacks, pastéis de nata and port, with separate rooms for European and long-haul flights.',
  }),  // London Heathrow (more)
  L('LHR', 'British Airways Concorde Room', 'Terminal 5', {
    ticket: 'First class on British Airways',
    where: 'Terminal 5A, past security, next to the Galleries First lounge',
    highlight: 'Waiter-served dining in private cabanas and a terrace over the airfield, for first class passengers.',
    standout: true,
  }),
  // Dallas Fort Worth
  L('DFW', 'The Centurion Lounge', 'Terminal D', {
    networks: ['centurion'],
    where: 'Terminal D, past security',
    highlight: 'A big Centurion Lounge with Texas-inspired dishes and a cocktail bar, right in the international terminal.',
  }),
  L('DFW', 'Capital One Lounge', 'Terminal D', {
    networks: ['capital-one'],
    where: 'Terminal D, past security',
    highlight: 'Grab-and-go local food, a full bar and a peloton-style wellness room for a quick reset.',
  }),
  L('DFW', 'Admirals Club', 'Terminal D', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal D, past security, near the American gates',
  }),
  L('DFW', 'Flagship Lounge', 'Terminal D', {
    status: { alliance: 'oneworld', min: 'oneworld Emerald', international: true },
    ticket: 'Flagship business or first ticket',
    where: 'Terminal D, past security, near the American gates',
    highlight: "American's premium lounge at its biggest hub: hot buffet, a Champagne bar and showers.",
  }),
  // Denver
  L('DEN', 'The Centurion Lounge', 'Concourse C', {
    networks: ['centurion'],
    where: 'Concourse C, past security, on the mezzanine level',
    highlight: 'Mountain views from the windows and Colorado craft beer on tap.',
  }),
  L('DEN', 'Capital One Lounge', 'Concourse A', {
    networks: ['capital-one'],
    where: 'Concourse A, past security',
    highlight: 'Built for short stops: grab-and-go food, local drinks and quiet rooms.',
  }),
  L('DEN', 'United Club', 'Concourse B', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Concourse B, past security, near the United gates',
  }),
  // Seattle
  L('SEA', 'The Centurion Lounge', 'Concourse B', {
    networks: ['centurion'],
    where: 'Concourse B, past security',
    highlight: 'Pacific Northwest food and wine, with a view of the airfield from the bar.',
  }),
  L('SEA', 'Alaska Lounge', 'Concourse C', {
    networks: ['alaska-lounge'],
    status: OW_SAPPHIRE_INTL,
    where: 'Concourse C, past security, upstairs',
    highlight: "Alaska's home lounge: the pancake machine, local beer and wine, and a fireplace.",
  }),
  L('SEA', 'Alaska Lounge', 'North Satellite', {
    networks: ['alaska-lounge'],
    status: OW_SAPPHIRE_INTL,
    where: 'North Satellite (N gates), past security, on the upper level',
    highlight: 'The newest Alaska Lounge, with big windows over the airfield and an outdoor terrace.',
  }),
  L('SEA', 'Delta Sky Club', 'Concourse A', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Concourse A, past security, near the Delta gates',
  }),
  // Las Vegas
  L('LAS', 'The Centurion Lounge', 'Terminal 1, Concourse D', {
    networks: ['centurion'],
    where: 'Terminal 1, Concourse D, past security',
    highlight: 'A calm escape from the slot machines in the gate area, with a full cocktail bar.',
  }),
  // Miami
  L('MIA', 'The Centurion Lounge', 'Concourse D', {
    networks: ['centurion'],
    where: 'Concourse D, past security',
    highlight: 'Latin American-inspired dishes and a rum-forward cocktail list.',
  }),
  L('MIA', 'Admirals Club', 'Concourse D', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Concourse D, past security, near the American gates',
  }),
  L('MIA', 'Flagship Lounge', 'Concourse D', {
    status: { alliance: 'oneworld', min: 'oneworld Emerald', international: true },
    ticket: 'Flagship business or first ticket',
    where: 'Concourse D, past security, near the American gates',
    highlight: 'Hot dishes, a Champagne bar and showers before flights to Latin America and Europe.',
  }),
  // Houston
  L('IAH', 'The Centurion Lounge', 'Terminal D', {
    networks: ['centurion'],
    where: 'Terminal D, past security',
    highlight: 'Houston-style comfort food and a cocktail bar.',
  }),
  L('IAH', 'United Polaris Lounge', 'Terminal E', {
    ticket: 'Polaris business class on a long-haul flight',
    where: 'Terminal E, past security',
    highlight: 'Sit-down dining, quiet suites and showers before long flights.',
  }),
  L('IAH', 'United Club', 'Terminal E', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal E, past security, near the United gates',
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
    ticket: 'Polaris business class on a long-haul flight',
    where: 'Terminal 1, Concourse C, past security',
    highlight: "United's first Polaris lounge: sit-down dining, daybeds and showers.",
  }),
  L('ORD', 'United Club', 'Terminal 1', {
    networks: ['united-club'],
    status: STAR_GOLD_INTL,
    where: 'Terminal 1, past security, near the United gates',
  }),
  L('ORD', 'Flagship Lounge', 'Terminal 3', {
    status: { alliance: 'oneworld', min: 'oneworld Emerald', international: true },
    ticket: 'Flagship business or first ticket',
    where: 'Terminal 3, past security, near the American gates',
  }),
  L('ORD', 'Admirals Club', 'Terminal 3', {
    networks: ['admirals-club'],
    status: OW_SAPPHIRE_INTL,
    where: 'Terminal 3, past security, near the American gates',
  }),
  // Boston
  L('BOS', 'Chase Sapphire Lounge by The Club', 'Terminal B', {
    networks: ['chase-sapphire', 'priority-pass'],
    where: 'Terminal B, past security',
    highlight: 'Chase’s first Sapphire Lounge: New England dishes, a bar and a wellness room.',
  }),
  L('BOS', 'Delta Sky Club', 'Terminal A', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Terminal A, past security, near the Delta gates',
  }),
  // Atlanta
  L('ATL', 'Delta Sky Club', 'Concourse F', {
    networks: ['sky-club'],
    status: ST_ELITE_PLUS_INTL,
    where: 'Concourse F (international), past security',
    highlight: 'Has an open-air Sky Deck with runway views, one of the best spots in the world’s busiest airport.',
  }),
  L('ATL', 'The Club ATL', 'Concourse F', {
    networks: ['priority-pass'],
    where: 'Concourse F (international), past security',
    highlight: 'A Priority Pass lounge with snacks, a bar and calmer seats than the busy F gates.',
  }),
  // Doha
  L('DOH', 'Al Mourjan Business Lounge', 'Hamad International', {
    ticket: 'Business class on Qatar Airways',
    where: 'Hamad International, past the central duty-free hall, upstairs',
    highlight: 'Huge and calm: a water feature running its length, à la carte dining and quiet rooms with daybeds.',
    standout: true,
  }),
  L('DOH', 'Al Safwa First Lounge', 'Hamad International', {
    ticket: 'First class on Qatar Airways',
    where: 'Hamad International, past security, near the central hall',
    highlight: 'One of the grandest lounges anywhere: fine dining, a spa, a quiet room and a prayer room.',
    standout: true,
  }),
  // Dubai
  L('DXB', 'Emirates Business Class Lounge', 'Terminal 3', {
    ticket: 'Business class on Emirates',
    where: 'Terminal 3, Concourse B, upstairs, with gates straight from the lounge',
    highlight: 'Board straight from the lounge, plus buffets, a Moët bar and a cigar room.',
    standout: true,
  }),
  L('DXB', 'Emirates First Class Lounge', 'Terminal 3', {
    ticket: 'First class on Emirates',
    where: 'Terminal 3, Concourse A, upstairs, with gates straight from the lounge',
    highlight: 'A whole floor of the concourse: sit-down dining, a spa, Champagne and boarding from the lounge.',
    standout: true,
  }),
  // Singapore
  L('SIN', 'SilverKris Lounge', 'Terminal 3', {
    status: STAR_GOLD,
    ticket: 'Business class on Singapore Airlines',
    where: 'Terminal 3, past immigration, on the upper level',
    highlight: "Singapore Airlines' home lounge: laksa, chicken rice and a long bar.",
    standout: true,
  }),
  L('SIN', 'The Private Room', 'Terminal 3', {
    ticket: 'Suites or first class on Singapore Airlines',
    where: 'Terminal 3, inside the SilverKris Lounge',
    highlight: 'Waiter-served dining with Champagne, hidden inside the SilverKris Lounge for first class.',
    standout: true,
  }),
  // Hong Kong
  L('HKG', 'Cathay Pacific The Pier Business', 'Terminal 1', {
    status: OW_SAPPHIRE,
    ticket: 'Business class on a oneworld flight',
    where: 'Terminal 1, near Gate 65',
    highlight: 'A noodle bar, a tea house and day suites. Often called one of the best business lounges in the world.',
    standout: true,
  }),
  L('HKG', 'Cathay Pacific The Wing First', 'Terminal 1', {
    status: OW_EMERALD,
    ticket: 'First class on a oneworld flight',
    where: 'Terminal 1, near Gate 2, upstairs',
    highlight: 'Private cabanas with bathtubs, a Champagne bar and dining at The Haven.',
    standout: true,
  }),
  L('HKG', 'Plaza Premium Lounge', 'Terminal 1', {
    networks: ['priority-pass'],
    where: 'Terminal 1, past immigration',
    highlight: 'Made-to-order noodles and showers, open to Priority Pass members.',
  }),
  // Frankfurt
  L('FRA', 'Lufthansa First Class Terminal', 'Terminal 1', {
    ticket: 'First class on Lufthansa',
    where: 'Its own building next to Terminal 1, with its own security and a car to the plane',
    highlight: 'A whole terminal for first class: a personal assistant, a cigar lounge, a whisky bar and a Porsche or Mercedes to the plane.',
    standout: true,
  }),
  L('FRA', 'Lufthansa Senator Lounge', 'Terminal 1', {
    ticket: 'Lufthansa Senators and first class passengers; check Lufthansa for the rules',
    where: 'Terminal 1, past security (Schengen and non-Schengen lounges)',
  }),
  // Paris Charles de Gaulle
  L('CDG', 'Air France La Première Lounge', 'Terminal 2E', {
    ticket: 'La Première (first class) on Air France',
    where: 'Terminal 2E, Hall K or Hall M',
    highlight: 'A Michelin-starred chef’s menu, a Champagne bar and a spa, with a car to the plane.',
    standout: true,
  }),
  L('CDG', 'Air France Business Lounge', 'Terminal 2E', {
    status: ST_ELITE_PLUS_INTL,
    ticket: 'Business class on a SkyTeam flight',
    where: 'Terminal 2E, Hall L, past security',
    highlight: 'French pastries, a hot buffet, a Clarins spa and windows onto the apron.',
  }),
  // Istanbul
  L('IST', 'Turkish Airlines Lounge Business', 'Istanbul Airport', {
    status: STAR_GOLD_INTL,
    ticket: 'Business class on Turkish Airlines or a Star Alliance flight',
    where: 'Istanbul Airport, international departures, past passport control',
    highlight: 'Enormous, with live cooking stations serving Turkish dishes, a cinema room and day rooms.',
    standout: true,
  }),
  ...MORE_LOUNGES.map((m) =>
    L(m.a, m.n, m.t, {
      networks: m.net ? m.net.split(' ').map((c) => NETWORK_CODES[c]) : undefined,
      status: m.st ? STATUS_CODES[m.st] : undefined,
      ticket: m.tk,
      where: m.w,
      highlight: m.h,
      standout: m.so,
      checked: '2026-12',
      source: 'Official lounge, Priority Pass, Amex and Chase pages (16 Dec 2026)',
    }),
  ),
];

/** A lounge with an admin's changes applied. */
export function withEdit(l: Lounge, e: LoungeEdit | undefined): Lounge {
  if (!e) return l;
  const text = (v: string | undefined) => (v?.trim() ? v.trim() : undefined);
  return {
    ...l,
    name: text(e.name) ?? l.name,
    terminal: text(e.terminal) ?? l.terminal,
    where: text(e.where) ?? l.where,
    whereChecked: !!text(e.where) || l.whereChecked,
    ticket: e.ticket !== undefined ? text(e.ticket) : l.ticket,
    networks: e.networks ?? l.networks,
    photo: e.photo_url ? { url: e.photo_url, credit: text(e.photo_credit) } : l.photo,
    hours: text(e.hours) ?? l.hours,
    about: text(e.about) ?? l.about,
    amenities: e.amenities?.length ? e.amenities : l.amenities,
  };
}

/** Every lounge, built-in and admin-added, with edits applied and whether it's hidden (for the admin list). */
export function allLoungesWithEdits(all: ContentEdits): { lounge: Lounge; edit?: LoungeEdit }[] {
  const edits = all as Record<string, LoungeEdit>;
  const out = BUILT_IN_LOUNGES.map((l) => ({ lounge: withEdit(l, edits[l.id]), edit: edits[l.id] }));
  for (const [id, e] of Object.entries(edits)) {
    if (!e.added || !e.airport || !e.name || BUILT_IN_LOUNGES.some((l) => l.id === id)) continue;
    out.push({ lounge: withEdit({ id, airport: e.airport.toUpperCase(), name: e.name, terminal: e.terminal ?? '' }, e), edit: e });
  }
  return out;
}

/** The lounges shown on the site: built-in plus added, with admins' changes, minus hidden ones. */
export const LOUNGES: Lounge[] = [];
onContentEdits('lounge', (edits) => {
  const next = allLoungesWithEdits(edits)
    .filter((x) => !x.edit?.hidden)
    // Unverified rows (the starter list written without links) and rows the re-check took down stay off the site.
    .filter((x) => !!x.edit?.added || isShown('lounge', x.lounge.id, loungeConfidence(x.lounge)))
    .map((x) => x.lounge);
  LOUNGES.splice(0, LOUNGES.length, ...next);
});

/** A new lounge's id, made the same way as the built-in ones. */
export const newLoungeId = (airport: string, name: string, terminal: string) => L(airport, name, terminal).id;

const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** The airports for a typed place: "SAN", "San Diego", "Tokyo" (both airports), "London Heathrow". */
export function airportsFor(place: string | undefined): Airport[] {
  if (!place?.trim()) return [];
  const byCode = airportByCode(place.trim());
  if (byCode) return [byCode];
  const words = ` ${norm(place).replace(/[^a-z0-9]+/g, ' ')} `;
  // "Los Angeles (LAX)": a capitalised code inside the text.
  const code = AIRPORTS.find((a) => new RegExp(`\\b${a.code}\\b`).test(place));
  if (code) return [code];
  return AIRPORTS.filter((a) => a.aliases.some((al) => words.includes(` ${al} `)));
}

export const loungeById = (id: string) => LOUNGES.find((l) => l.id === id);

export type LoungeKind = 'centurion' | 'chase' | 'capital-one' | 'independent' | 'airline-club' | 'premium' | 'business';

/** What sort of lounge it is, worked out from who gets in. */
export function loungeKind(l: Lounge): LoungeKind {
  const n = l.networks ?? [];
  if (n.includes('centurion')) return 'centurion';
  if (n.includes('chase-sapphire')) return 'chase';
  if (n.includes('capital-one')) return 'capital-one';
  if (n.length && n.every((x) => x === 'priority-pass')) return 'independent';
  if (n.length) return 'airline-club';
  if (/^(first|polaris|delta one|flagship|virgin atlantic upper|suites|la premi)/i.test(l.ticket ?? '') || /first|private room|concorde|la premi/i.test(l.name)) return 'premium';
  return 'business';
}

export type LoungeDetails = {
  kindLabel: string;
  about: string;
  hours: string;
  amenities: string[];
  /** Typical guest policy for this kind of lounge. */
  guests: string;
  /** When to go, or how to avoid a wait. */
  tip: string;
};

/**
 * Description, usual hours and amenities. These are typical for the kind of lounge, not checked for
 * each one, so the page labels hours as approximate. Replace with per-lounge data from a lounge feed later.
 */
const BY_KIND: Record<LoungeKind, LoungeDetails> = {
  centurion: {
    kindLabel: 'Card lounge',
    about: "American Express's own lounges: chef-led hot food, a full cocktail bar, a coffee bar and quiet corners to work before your flight.",
    hours: 'Usually about 5 AM to 11 PM',
    amenities: ['Hot food', 'Cocktail bar', 'Coffee bar', 'Wi-Fi', 'Work spaces', 'Restrooms'],
    guests: 'Platinum cardholders can bring guests only after spending enough on the card each year; otherwise a guest pays a fee.',
    tip: "Get there early at busy times: when it's full, there's a digital waitlist at the door.",
  },
  chase: {
    kindLabel: 'Card lounge',
    about: "Chase's Sapphire Lounges, run with The Club: made-to-order dining, a bar with local cocktails and wellness rooms to reset between flights.",
    hours: 'Usually about 5 AM to 10 PM',
    amenities: ['Made-to-order food', 'Bar', 'Wellness rooms', 'Wi-Fi', 'Work spaces'],
    guests: 'Sapphire Reserve gets you in with two guests; more guests or a Priority Pass visit may cost extra.',
    tip: 'Quietest early in the morning; afternoons fill up quickly.',
  },
  'capital-one': {
    kindLabel: 'Card lounge',
    about: "Capital One's lounges: grab-and-go local food, a full bar, relaxation rooms and showers, designed for a quick, calm stop.",
    hours: 'Usually about 5 AM to 11 PM',
    amenities: ['Grab-and-go food', 'Bar', 'Showers', 'Relaxation rooms', 'Wi-Fi'],
    guests: 'Venture X cardholders can bring guests; the free-guest rules have tightened, so check your card terms.',
    tip: "It's built for short stops, so it's worth it even with only half an hour before boarding.",
  },
  independent: {
    kindLabel: 'Independent lounge',
    about: 'An independent lounge open to Priority Pass members and day-pass buyers: snacks, drinks and a quieter place to wait than the gate.',
    hours: 'Usually from first flights to early evening',
    amenities: ['Snacks', 'Drinks', 'Wi-Fi', 'Charging', 'Seating'],
    guests: "Priority Pass guests usually pay a fee. Some lounges limit Priority Pass entry when they're busy.",
    tip: "Day passes are often sold at the door or online when there's space.",
  },
  'airline-club': {
    kindLabel: 'Airline club',
    about: "The airline's members club: snacks, coffee, a bar (premium drinks cost extra) and agents who can help if your flight changes.",
    hours: 'Usually about 5 AM to 10 PM',
    amenities: ['Snacks', 'Bar', 'Coffee', 'Wi-Fi', 'Help desk'],
    guests: 'Members can usually bring up to two guests or their immediate family when flying the same airline.',
    tip: 'Agents at the desk can rebook you during delays, often faster than the gate line.',
  },
  premium: {
    kindLabel: 'Premium cabin lounge',
    about: 'A top-tier lounge for business and first class passengers: sit-down dining, Champagne, showers and quiet rooms before a long flight.',
    hours: 'Opens around the airline’s long-haul departures',
    amenities: ['Sit-down dining', 'Champagne', 'Showers', 'Quiet rooms', 'Wi-Fi'],
    guests: 'Usually just you, on the day of your premium cabin flight. Some airlines allow one guest for top elites.',
    tip: "Arrive early enough for a proper meal: it's the best food you'll get before the flight.",
  },
  business: {
    kindLabel: 'Airline lounge',
    about: 'A business class lounge with hot and cold food, drinks and space to work or rest before your flight.',
    hours: 'Opens around the airline’s departures',
    amenities: ['Hot food', 'Drinks', 'Wi-Fi', 'Work spaces', 'Showers at some'],
    guests: 'Usually one guest for top-tier status holders; business class passengers come alone.',
    tip: "Ask about showers when you check in; there's sometimes a short wait list.",
  },
};

export const loungeDetails = (l: Lounge): LoungeDetails => {
  const d = BY_KIND[loungeKind(l)];
  return { ...d, about: l.about ?? d.about, hours: l.hours ?? d.hours, amenities: l.amenities ?? d.amenities };
};

/** Whether the hours are the lounge's own (set by an admin) rather than typical for its kind. */
export const hasOwnHours = (l: Lounge) => !!l.hours;

export const airportByCode = (code: string) => AIRPORTS.find((a) => a.code === code.toUpperCase());
export const loungesAt = (code: string) => LOUNGES.filter((l) => l.airport === code.toUpperCase());

/** What we know about the flight you're taking out of the airport. Unknown parts are treated generously. */
export type FlightContext = { airline?: string | null; international?: boolean };

export type LoungeAccess = {
  /** Why you're in, e.g. "Priority Pass via Chase Sapphire Reserve". Undefined if the wallet doesn't get you in. */
  yours?: string;
  /** A condition on your access, e.g. "when flying Delta". */
  condition?: string;
  /** Who gets in, in general: "Priority Pass, Chase Sapphire Reserve · Star Alliance Gold on international trips". */
  rules: string;
};

const airlineName = (code: string) => ({ DL: 'Delta', UA: 'United', AA: 'American', AS: 'Alaska' })[code] ?? code;

/** Who gets in, one line per way in. */
export function loungeRules(l: Lounge): string[] {
  const parts: string[] = [];
  for (const n of l.networks ?? []) {
    if (n === 'priority-pass') {
      parts.push('Priority Pass');
      continue;
    }
    const club = MEMBERSHIPS.some((m) => m.perks.some((p) => p.network === n)) ? [`${NETWORK_NAMES[n]} members`] : [];
    const cards = CARDS.filter((c) => c.perks.some((p) => p.network === n)).map(
      (c) => `${cardLabel(c)}${c.perks.find((p) => p.network === n)?.onlyAirline ? ` (flying ${airlineName(c.perks.find((p) => p.network === n)!.onlyAirline!)})` : ''}`,
    );
    parts.push([...club, ...cards].join(', ') || NETWORK_NAMES[n]);
  }
  if (l.status) parts.push(`${l.status.min}${l.status.international ? ' on international trips' : ''}`);
  if (l.ticket) parts.push(l.ticket);
  return parts;
}

/** One way into a lounge, for the lounge page's "Who gets in" list. */
export type LoungeWay =
  | { kind: 'network'; network: Network; membership?: Membership; cards: { card: CardProduct; onlyAirline?: string }[] }
  | { kind: 'status'; alliance: Alliance; min: AllianceLevel; international?: boolean }
  | { kind: 'ticket'; text: string };

/** Who gets in, as structured rows: each membership network with the cards that include it, then status, then ticket. */
export function loungeWays(l: Lounge): LoungeWay[] {
  const ways: LoungeWay[] = (l.networks ?? []).map((network) => ({
    kind: 'network' as const,
    network,
    membership: MEMBERSHIPS.find((m) => m.perks.some((p) => p.network === network)),
    cards: CARDS.flatMap((card) => {
      const perk = card.perks.find((p) => p.network === network);
      return perk ? [{ card, onlyAirline: perk.onlyAirline }] : [];
    }),
  }));
  if (l.status) ways.push({ kind: 'status', ...l.status });
  if (l.ticket) ways.push({ kind: 'ticket', text: l.ticket });
  return ways;
}

export { airlineName };

const rulesText = (l: Lounge) => loungeRules(l).join(' · ');

/** Average star rating and how many people rated. */
export function ratingSummary(reviews: { rating: number }[]): { average: number; count: number } | null {
  if (!reviews.length) return null;
  return { average: reviews.reduce((s, r) => s + r.rating, 0) / reviews.length, count: reviews.length };
}

/** Whether the wallet gets you into this lounge, and how. */
export function accessTo(l: Lounge, wallet: Wallet | null, flight: FlightContext = {}): LoungeAccess {
  const rules = rulesText(l);
  if (!wallet) return { rules };
  const flying = flight.airline ?? undefined;

  // Networks first: they don't depend on the airline (except Sky Club-style perks).
  const passes = passesOf(wallet).filter((p) => l.networks?.includes(p.network));
  const free = passes.find((p) => !p.onlyAirline);
  if (free) return { yours: free.network === 'priority-pass' && free.via !== 'Priority Pass' ? `Priority Pass via ${free.via}` : free.via, rules };
  const tied = passes.find((p) => p.onlyAirline);
  if (tied) {
    if (!flying || flying === tied.onlyAirline) {
      return { yours: tied.via, condition: flying ? undefined : `when flying ${airlineName(tied.onlyAirline!)}`, rules };
    }
  }

  // Then alliance status, which needs a flight on that alliance (and usually an international trip).
  if (l.status) {
    const mine = allianceStatus(wallet)[l.status.alliance];
    if (mine && levelRank(mine.level) >= levelRank(l.status.min)) {
      const onAlliance = !flying || ALLIANCE_OF[flying] === l.status.alliance;
      const intlOk = !l.status.international || flight.international !== false;
      if (onAlliance && intlOk) {
        const conds = [
          !flying ? `on ${ALLIANCE_NAMES[l.status.alliance]} flights` : '',
          l.status.international && flight.international === undefined ? 'international trips' : '',
        ].filter(Boolean);
        return { yours: mine.via, condition: conds.length ? conds.join(', ') : undefined, rules };
      }
    }
  }
  return { rules };
}

export type AirportLounges = { airport: Airport; lounges: { lounge: Lounge; access: LoungeAccess }[] };

/** Lounges at the airport, yours first. */
export function loungesFor(code: string, wallet: Wallet | null, flight: FlightContext = {}): AirportLounges | null {
  const airport = airportByCode(code);
  if (!airport) return null;
  const lounges = loungesAt(code)
    .map((lounge) => ({ lounge, access: accessTo(lounge, wallet, flight) }))
    .sort((a, b) => Number(!!b.access.yours) - Number(!!a.access.yours));
  return { airport, lounges };
}

/** The departure airport and flight context of a flight item, for its lounge list. */
export function flightLounges(item: ItineraryItem): { from?: Airport; to?: Airport; flight: FlightContext } | null {
  if (item.category !== 'travel' || item.subtype !== 'flight') return null;
  const from = airportsFor(item.details.from)[0];
  const to = airportsFor(item.details.to)[0];
  const fromCountry = from?.country ?? placeInfo(item.details.from ?? '').country;
  const toCountry = to?.country ?? placeInfo(item.details.to ?? '').country;
  const international = fromCountry && toCountry ? fromCountry !== toCountry : undefined;
  return { from, to, flight: { airline: airlineCode(item), international } };
}

/** The lounge a trip item was added from ("Add to trip" on a lounge page), with any admin edits. */
export const loungeOfItem = (item: ItineraryItem): Lounge | undefined => {
  const id = item.details.loungeId;
  if (!id) return undefined;
  return loungeById(id) ?? BUILT_IN_LOUNGES.find((l) => l.id === id);
};
