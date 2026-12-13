/**
 * Points deals: award trips that tend to give the most for your points, written by us in December 2026
 * from the programs' own award charts and rules, cross-checked with points sites. These are ideas, not
 * live seats: award space comes and goes, so each one links to the program and to award search tools.
 *
 * Live award availability (seats on a date) needs a commercial data licence; see the plan in the
 * project notes before adding one.
 */
import { Linking, Platform } from 'react-native';

export type AwardIdea = {
  id: string;
  title: string;
  /** "US → Europe". */
  route: string;
  cabin: 'Business' | 'First' | 'Economy' | 'Hotel' | 'Any';
  /** The rewards guide id it books through. */
  program: string;
  /** "From about 60,000 points one way", when the price is set by a chart. */
  price?: string;
  why: string;
  tip?: string;
  /**
   * Where a cash fare from the US has to go for this idea to be worth a mention on its deal card: place
   * keys from geo.ts (k:Europe, n:JP). Only for the clear-cut long-haul ideas.
   */
  goes?: string[];
};

export const AWARD_IDEAS: AwardIdea[] = [
  {
    id: 'aeroplan-europe',
    title: 'Business class to Europe on Star Alliance',
    route: 'US → Europe',
    cabin: 'Business',
    program: 'aeroplan',
    goes: ['k:Europe'],
    price: 'From about 60,000 points one way',
    why: 'Aeroplan prices partner awards by distance, not demand, and most partners carry no fuel surcharges. Lufthansa, Swiss, Austrian and TAP all book here.',
    tip: 'Add a stopover on the way for a few thousand points more.',
  },
  {
    id: 'american-jal',
    title: 'Business class to Japan on JAL',
    route: 'US → Japan',
    cabin: 'Business',
    program: 'american',
    goes: ['n:JP'],
    price: 'About 60,000 miles one way',
    why: 'AAdvantage prices partner awards with a fixed chart, and JAL releases business class seats to partners more than most airlines.',
    tip: 'Citi ThankYou points move to AAdvantage 1:1, and so do Bilt points.',
  },
  {
    id: 'qatar-qsuites',
    title: 'Qatar Airways Qsuites with Avios',
    route: 'US → Middle East and beyond',
    cabin: 'Business',
    program: 'british-airways',
    goes: ['n:QA'],
    price: 'From about 70,000 Avios one way to Doha',
    why: 'Qatar’s Qsuites is one of the best business class seats in the sky, and Avios from any big US bank can book it through Qatar Privilege Club.',
    tip: 'Move points to BA, then over to Qatar Privilege Club, and book on Qatar’s site.',
  },
  {
    id: 'flying-blue-promo',
    title: 'Flying Blue Promo Rewards',
    route: 'US ↔ Europe, and more',
    cabin: 'Any',
    program: 'flying-blue',
    price: 'Discounted Miles, new routes each month',
    why: 'Air France and KLM put a set of routes on sale in Miles every month, often between the US and Europe.',
    tip: 'Every big US bank transfers to Flying Blue, often with a bonus.',
  },
  {
    id: 'united-partners',
    title: 'Star Alliance saver seats with no fuel surcharges',
    route: 'Worldwide',
    cabin: 'Business',
    program: 'united',
    why: 'MileagePlus doesn’t add fuel surcharges to partner awards, so Lufthansa, Swiss, ANA and Singapore cost miles plus little more than taxes.',
    tip: 'Chase and Bilt points move to United 1:1.',
  },
  {
    id: 'avios-short',
    title: 'Short flights with Avios',
    route: 'Within the US and Europe',
    cabin: 'Economy',
    program: 'british-airways',
    why: 'Avios prices awards by distance, so short nonstop flights on American, Alaska, BA or Iberia can cost far fewer points than the airline’s own miles.',
  },
  {
    id: 'hyatt-low',
    title: 'Hyatt hotels from 3,000 points a night',
    route: 'Worldwide',
    cabin: 'Hotel',
    program: 'hyatt',
    price: '3,000 to 25,000 points a night in categories 1 to 4',
    why: 'Hyatt still uses an award chart, so lower-category hotels cost few points even when cash rates are high.',
    tip: 'Chase Sapphire Reserve and Bilt points move to Hyatt 1:1.',
  },
  {
    id: 'fifth-night',
    title: 'Fifth award night free',
    route: 'Worldwide',
    cabin: 'Hotel',
    program: 'marriott',
    price: 'Five nights for the points of four',
    why: 'Marriott Bonvoy prices a five-night award stay at four nights for every member. Hilton Honors does the same for members with status.',
  },
  {
    id: 'companion-pass',
    title: 'Southwest Companion Pass',
    route: 'US, Mexico and the Caribbean',
    cabin: 'Any',
    program: 'southwest',
    price: 'A second traveller for taxes only',
    why: 'Once you earn it, one person flies with you on every Southwest flight for just the taxes, on cash or points tickets.',
    tip: 'The rules change in 2027: see the guide.',
  },
];

/** Award search tools we point to. Affiliate links go here once we've joined their programs. */
export type AwardTool = { id: string; name: string; note: string; url: string };

const withRef = (url: string, ref: string | undefined) => (ref ? ref : url);

export const AWARD_TOOLS: AwardTool[] = [
  {
    id: 'seats-aero',
    name: 'seats.aero',
    note: 'Calendar of award seats across 20+ programs, with alerts.',
    url: withRef('https://seats.aero', process.env.EXPO_PUBLIC_SEATS_AERO_LINK),
  },
  {
    id: 'point-me',
    name: 'point.me',
    note: 'Searches by your card points and shows where to transfer.',
    url: withRef('https://www.point.me', process.env.EXPO_PUBLIC_POINT_ME_LINK),
  },
  {
    id: 'roame',
    name: 'Roame',
    note: 'Map search for award seats from your airport.',
    url: withRef('https://roame.travel', process.env.EXPO_PUBLIC_ROAME_LINK),
  },
];

/** The award idea that fits a cash fare (US → Europe, Japan or Doha), for a quiet "also on points" note. */
export function awardIdeaFor(fromKeys: string[] | undefined, toKeys: string[] | undefined): AwardIdea | undefined {
  if (!fromKeys?.includes('n:US') || !toKeys?.length) return;
  return AWARD_IDEAS.find((i) => i.price && i.goes?.some((k) => toKeys.includes(k)));
}

/** The ideas for flights: everything but the hotel ones. */
export const FLIGHT_IDEAS = AWARD_IDEAS.filter((i) => i.cabin !== 'Hotel');

export function openExternal(url: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.open(url, '_blank', 'noopener');
  else Linking.openURL(url).catch(() => undefined);
}
