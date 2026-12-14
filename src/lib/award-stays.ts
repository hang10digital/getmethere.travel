/**
 * Hotel award stays for Hotels → Points. Real hotels; how each program prices them is checked
 * (December 2026), the nightly numbers are typical samples, not live availability.
 *
 * How the programs price a free night:
 * - World of Hyatt: a published award chart. Eight categories (plus A to F for all-inclusives), and since
 *   20 May 2026 five price levels each, Lowest to Top. A hotel's category is fixed, so the range is exact.
 *   Categories checked against Roame and The Points Guy, Dec 2026.
 * - Marriott Bonvoy, Hilton Honors, IHG One Rewards: dynamic, no published chart. Prices follow the cash
 *   rate, so ours are typical standard-room prices and marked as samples.
 * - ALL Accor: points are money off the cash rate, 2,000 points = €40, so the points price is the cash
 *   price divided by a fixed value.
 *
 * Longer stays (checked Dec 2026, thepointsparty.com): Marriott's 5th night free on any 5-night award
 * stay; Hilton's 5th night free for Silver status and up; IHG's 4th night free with an IHG card
 * (Premier); none at Hyatt or Accor.
 *
 * Live award prices need a hotel points data feed; none is licensed for commercial use yet (see the
 * project notes on award data).
 */
import { POINT_VALUES } from './points';

export type Pricing = 'chart' | 'dynamic' | 'fixed';

export type AwardStay = {
  id: string;
  name: string;
  city: string;
  country: string;
  /** Rewards guide id: hyatt, marriott, hilton, ihg, accor. */
  program: string;
  /** The brand within the program ("Andaz", "Curio Collection"). */
  brand: string;
  /** Typical points a standard room costs a night (Hyatt: the Moderate level of its category). */
  points: number;
  /** Typical cash rate a night, USD, for comparison. */
  cash: number;
  /** Hyatt award category: '1'–'8', or 'A'–'F' for all-inclusives. */
  category?: string;
  allInclusive?: boolean;
  /** The big city it sits near, when that isn't its own town (Carlsbad → San Diego). */
  metro?: string;
};

/** Hyatt standard rooms from 20 May 2026: Lowest, Low, Moderate, Upper, Top. */
export const HYATT_LEVELS = ['Lowest', 'Low', 'Moderate', 'Upper', 'Top'] as const;
export const HYATT_CHART: Record<string, number[]> = {
  '1': [3000, 4500, 6000, 7500, 9000],
  '2': [6000, 7500, 10000, 12000, 15000],
  '3': [8000, 12000, 15000, 17500, 20000],
  '4': [12000, 15000, 20000, 22500, 25000],
  '5': [15000, 20000, 25000, 30000, 35000],
  '6': [20000, 25000, 30000, 35000, 40000],
  '7': [25000, 30000, 35000, 45000, 55000],
  '8': [35000, 45000, 55000, 65000, 75000],
  A: [12000, 15000, 20000, 22500, 25000],
  B: [15000, 20000, 25000, 30000, 35000],
  C: [20000, 25000, 30000, 35000, 40000],
  D: [25000, 30000, 35000, 45000, 55000],
  E: [35000, 45000, 55000, 65000, 75000],
  F: [45000, 55000, 65000, 75000, 85000],
};

/** How each program prices awards, in a few words, for the badges and the "How they price" strip. */
export const PROGRAM_PRICING: Record<string, { pricing: Pricing; how: string; perk?: string; perkNeeds?: string }> = {
  hyatt: { pricing: 'chart', how: 'Award chart: 8 categories, 5 price levels' },
  marriott: { pricing: 'dynamic', how: 'Dynamic: follows the cash rate', perk: '5th night free', perkNeeds: 'Every member, 5-night award stays' },
  hilton: { pricing: 'dynamic', how: 'Dynamic: follows the cash rate', perk: '5th night free', perkNeeds: 'Silver status and up' },
  ihg: { pricing: 'dynamic', how: 'Dynamic: follows the cash rate', perk: '4th night free', perkNeeds: 'With an IHG credit card' },
  accor: { pricing: 'fixed', how: 'Fixed value: 2,000 points = €40 off' },
};

const chartMid = (cat: string) => HYATT_CHART[cat]?.[2] ?? 0;

const H = (id: string, name: string, brand: string, city: string, country: string, category: string, cash: number, extra?: Partial<AwardStay>): AwardStay => ({
  id,
  name,
  brand,
  city,
  country,
  program: 'hyatt',
  category,
  points: chartMid(category),
  cash,
  ...extra,
});
const D = (id: string, name: string, brand: string, city: string, country: string, program: string, points: number, cash: number, extra?: Partial<AwardStay>): AwardStay => ({
  id,
  name,
  brand,
  city,
  country,
  program,
  points,
  cash,
  ...extra,
});
/** Accor: the points that cover the cash rate at the fixed value, to the nearest 500. */
const A = (id: string, name: string, brand: string, city: string, country: string, cash: number, extra?: Partial<AwardStay>): AwardStay =>
  D(id, name, brand, city, country, 'accor', Math.round(cash / (POINT_VALUES.accor / 100) / 500) * 500, cash, extra);

export const SAMPLE_AWARD_STAYS: AwardStay[] = [
  // San Diego
  H('as-san-andaz', 'Andaz San Diego', 'Andaz', 'San Diego', 'United States', '5', 330),
  H('as-san-aviara', 'Park Hyatt Aviara Resort, Golf Club & Spa', 'Park Hyatt', 'Carlsbad', 'United States', '7', 600, { metro: 'San Diego' }),
  D('as-san-del', 'Hotel del Coronado, Curio Collection', 'Curio Collection', 'Coronado', 'United States', 'hilton', 110000, 620, { metro: 'San Diego' }),
  D('as-san-bayfront', 'Hilton San Diego Bayfront', 'Hilton', 'San Diego', 'United States', 'hilton', 70000, 340),
  D('as-san-marquis', 'Marriott Marquis San Diego Marina', 'Marriott', 'San Diego', 'United States', 'marriott', 55000, 330),
  D('as-san-ic', 'InterContinental San Diego', 'InterContinental', 'San Diego', 'United States', 'ihg', 60000, 350),
  A('as-san-gdm', 'Fairmont Grand Del Mar', 'Fairmont', 'San Diego', 'United States', 650),
  // Tokyo and Kyoto
  H('as-tyo-ph', 'Park Hyatt Tokyo', 'Park Hyatt', 'Tokyo', 'Japan', '8', 1100),
  D('as-tyo-conrad', 'Conrad Tokyo', 'Conrad', 'Tokyo', 'Japan', 'hilton', 95000, 700),
  D('as-tyo-edition', 'The Tokyo EDITION, Toranomon', 'EDITION', 'Tokyo', 'Japan', 'marriott', 100000, 750),
  D('as-tyo-indigo', 'Hotel Indigo Tokyo Shibuya', 'Hotel Indigo', 'Tokyo', 'Japan', 'ihg', 45000, 280),
  D('as-kyo-ritz', 'The Ritz-Carlton, Kyoto', 'Ritz-Carlton', 'Kyoto', 'Japan', 'marriott', 140000, 1500),
  // Europe
  H('as-lis-regency', 'Hyatt Regency Lisbon', 'Hyatt Regency', 'Lisbon', 'Portugal', '4', 280),
  A('as-lis-sofitel', 'Sofitel Lisbon Liberdade', 'Sofitel', 'Lisbon', 'Portugal', 210),
  D('as-par-ic', 'InterContinental Paris Le Grand', 'InterContinental', 'Paris', 'France', 'ihg', 90000, 600),
  // Beaches
  D('as-hnl-marriott', 'Waikiki Beach Marriott Resort & Spa', 'Marriott', 'Honolulu', 'United States', 'marriott', 70000, 400),
  D('as-cun-hilton', 'Hilton Cancun, an All-Inclusive Resort', 'Hilton', 'Cancún', 'Mexico', 'hilton', 95000, 480, { allInclusive: true }),
];

/** Cents each point gets on this stay. */
export const centsPerPoint = (s: AwardStay) => (s.cash / s.points) * 100;

export const pricingOf = (s: AwardStay): Pricing => PROGRAM_PRICING[s.program]?.pricing ?? 'dynamic';

/** The Hyatt chart range for its category ("15k–35k"), else undefined. */
export function chartRange(s: AwardStay): [number, number] | undefined {
  const row = s.category ? HYATT_CHART[s.category] : undefined;
  return row ? [row[0], row[row.length - 1]] : undefined;
}

export type StayVerdict = 'great' | 'good' | 'fair' | 'cash' | 'fixed';
/** Compared with what a point of that program is usually worth (points.ts). Accor is always the same. */
export function stayVerdict(s: AwardStay): StayVerdict {
  if (pricingOf(s) === 'fixed') return 'fixed';
  const usual = POINT_VALUES[s.program];
  if (!usual) return 'fair';
  const r = centsPerPoint(s) / usual;
  return r >= 1.3 ? 'great' : r >= 1.05 ? 'good' : r >= 0.85 ? 'fair' : 'cash';
}
export const STAY_VERDICT: Record<StayVerdict, { label: string; color: string }> = {
  great: { label: 'Great value', color: '#0B7A5C' },
  good: { label: 'Good value', color: '#0E9F8B' },
  fair: { label: 'Fair value', color: '#8A6D1F' },
  cash: { label: 'Better in cash', color: '#B42318' },
  fixed: { label: 'Same as cash', color: '#667085' },
};

/** Words to search a stay by: name, brand, city, metro, country and the program's name. */
export const staySearchText = (s: AwardStay, programName = '') =>
  [s.name, s.brand, s.city, s.metro, s.country, programName, s.allInclusive ? 'all-inclusive all inclusive' : ''].join(' ').toLowerCase();
