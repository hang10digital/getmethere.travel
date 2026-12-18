/**
 * Surfboards, skis and golf clubs on US airlines: the rules behind "Surfboards, skis and golf clubs by airline"
 * (/how-to/sports-gear-by-airline) and the sports gear check (/resources/tools/sports-gear). Every rule was read
 * on the page in `source` on SPORTS_GEAR_READ; bag prices come from bag-fees.ts so the two never disagree.
 * Recheck in the weekly slot.
 */

import { bagFee } from './bag-fees';

export const SPORTS_GEAR_READ = '2026-12-18';

export type GearKind = 'surf' | 'ski' | 'golf';

export type SportsRule = {
  /** IATA code, for links to our airline page and the bag fee. */
  code: string;
  name: string;
  /** How a board, ski or golf bag is charged, in a few words. */
  chargedAs: string;
  /** Largest bag on the main fleet: `linear` = length + width + height, `length` = the bag's length alone. */
  maxIn: number;
  measure: 'linear' | 'length';
  /** Smaller limit on regional flights, where the airline prints one. */
  regional?: { maxIn: number; measure: 'linear' | 'length'; text: string };
  /** Heaviest bag taken, in pounds; undefined when the page doesn't print one. */
  maxLb?: number;
  /** Overweight fee each way for a bag of this weight (over 50 lb), or null when waived or not printed. */
  overweight: (lb: number) => number | null;
  overweightText: string;
  surfboards: string;
  skis: string;
  golf: string;
  /** Anything else worth knowing (routes, waivers, residents). */
  extra?: string;
  source: { label: string; url: string };
};

/** Fees from HEAVY_BAG_FEES in bag-fees.ts, as numbers. */
export const SPORTS_RULES: SportsRule[] = [
  {
    code: 'AA',
    name: 'American',
    chargedAs: 'Normal checked bag; no oversize fee',
    maxIn: 115,
    measure: 'linear',
    maxLb: 70,
    overweight: (lb) => (lb <= 50 ? 0 : lb <= 53 ? 30 : 100),
    overweightText: 'Normal overweight fee from 51 lb ($30 to 53 lb, $100 to 70 lb); not taken over 70 lb',
    surfboards: 'Several boards in one bag count as one item; remove or protect fins',
    skis: 'One pair of skis or a board plus one boot bag = one bag, if together they stay under 50 lb; heavier and they’re charged as two',
    golf: 'One golf bag = one bag: clubs, balls, tees and one pair of shoes',
    extra: 'Flights from Madrid: no side of a checked item over 43 in (110 cm).',
    source: { label: 'American Airlines: special items and sports equipment', url: 'https://www.aa.com/i18n/travel-info/baggage/specialty-and-sports.html' },
  },
  {
    code: 'DL',
    name: 'Delta',
    chargedAs: 'Normal checked bag; overweight fee over 50 lb',
    maxIn: 115,
    measure: 'linear',
    regional: { maxIn: 72, measure: 'length', text: 'Surfboards over 72 in long aren’t taken on Delta Connection flights' },
    overweight: (lb) => (lb <= 50 ? 0 : lb <= 70 ? 100 : lb <= 100 ? 200 : null),
    overweightText: 'Delta’s excess weight fee from 51 lb ($100 to 70 lb, $200 to 100 lb)',
    surfboards: 'Up to 2 boards in one bag',
    skis: 'One ski bag or snowboard bag plus one boot bag; over 50 lb together and the excess weight fee applies',
    golf: 'One golf bag a person in a hard case, or a soft bag with a signed damage release',
    source: { label: 'Delta: sporting equipment', url: 'https://www.delta.com/us/en/baggage/special-items/sporting-equipment' },
  },
  {
    code: 'WN',
    name: 'Southwest',
    chargedAs: 'Normal checked bag; no oversize fee',
    maxIn: 115,
    measure: 'linear',
    maxLb: 100,
    overweight: (lb) => (lb <= 50 ? 0 : lb <= 70 ? 100 : lb <= 100 ? 200 : null),
    overweightText: 'Normal overweight fee from 51 lb ($100 to 70 lb, $200 to 100 lb); not taken over 100 lb',
    surfboards: 'Fins and keels must come off; boards fly under a limited damage release',
    skis: 'Up to two bags (skis or a board, poles and one pair of boots) count as one item, even tagged separately',
    golf: 'Golf bag with clubs, balls and shoes; soft or hooded bags fly under a limited damage release',
    extra: 'Hawaiʻi residents (Hawaiʻi mailing address, no P.O. boxes) pay no bag fee for a surfboard.',
    source: { label: 'Southwest: flying with a surfboard, skis and golf clubs', url: 'https://support.southwest.com/helpcenter/article/flying-with-a-surfboard' },
  },
  {
    code: 'AS',
    name: 'Alaska',
    chargedAs: 'Normal checked bag; oversize and overweight fees waived',
    maxIn: 115,
    measure: 'length',
    regional: { maxIn: 115, measure: 'linear', text: 'On Horizon and SkyWest flights (numbers 2000–2999 and 3300–3499) the limit is 115 in added up, not in length' },
    overweight: () => 0,
    overweightText: 'Waived for sports gear packed in its own case; extra items in the case can bring the fee back',
    surfboards: 'Up to 2 boards in one case; 115 in (9 ft 7 in) long on 737 and Airbus flights',
    skis: 'Skis and poles, or a board, plus one boot or helmet bag = one bag; clothes in the boot bag make it a normal bag',
    golf: 'Golf bag in its own case; oversize and overweight fees waived',
    source: { label: 'Alaska Airlines: special baggage', url: 'https://www.alaskaair.com/content/travel-info/baggage/special-baggage/' },
  },
];

export const sportsRule = (code: string) => SPORTS_RULES.find((r) => r.code === code) ?? SPORTS_RULES[0];

export type GearCheck = {
  fits: boolean;
  /** Why it doesn't fit, or what to watch. */
  why: string;
  bagFee: number | null;
  overweight: number | null;
  total: number | null;
};

/**
 * Will this bag fly, and what does it cost one way? `lengthIn` = the bag's longest side, `linearIn` = length +
 * width + depth, `regional` = a small regional jet.
 */
export function gearCheck(code: string, lengthIn: number, linearIn: number, lb: number, regional: boolean, bagNumber = 1): GearCheck {
  const rule = sportsRule(code);
  const fee = bagFee(code);
  const bag = fee ? (bagNumber === 1 ? fee.first : bagNumber === 2 ? fee.second : (fee.third ?? null)) : null;
  const limit = regional && rule.regional ? rule.regional : { maxIn: rule.maxIn, measure: rule.measure, text: '' };
  const size = limit.measure === 'linear' ? linearIn : lengthIn;
  if (size > limit.maxIn) {
    const what = limit.measure === 'linear' ? 'length + width + depth' : 'length';
    return { fits: false, why: `Too big: ${rule.name} takes up to ${limit.maxIn} in (${what})${regional && rule.regional ? ' on regional flights' : ''}; yours is ${size} in.`, bagFee: bag, overweight: null, total: null };
  }
  if (rule.maxLb && lb > rule.maxLb) {
    return { fits: false, why: `Too heavy: ${rule.name} takes sports bags up to ${rule.maxLb} lb.`, bagFee: bag, overweight: null, total: null };
  }
  const over = rule.overweight(lb);
  if (over === null) return { fits: false, why: `Too heavy for ${rule.name} at ${lb} lb.`, bagFee: bag, overweight: null, total: null };
  return { fits: true, why: over > 0 ? `Over 50 lb: ${rule.overweightText.toLowerCase()}.` : 'Fits, at the normal bag price.', bagFee: bag, overweight: over, total: bag === null ? null : bag + over };
}

export const sportsGearText = () =>
  SPORTS_RULES.map(
    (r) => `${r.name}: ${r.chargedAs}. Up to ${r.maxIn} in (${r.measure === 'linear' ? 'length + width + height' : 'length'})${r.regional ? `; ${r.regional.text}` : ''}. Weight: ${r.overweightText}. Surfboards: ${r.surfboards}. Skis: ${r.skis}. Golf: ${r.golf}.${r.extra ? ` ${r.extra}` : ''}`,
  ).join('\n');
