/**
 * Rail pass prices and the single fares to compare them with, read on RAIL_READ from each pass's own site:
 * Japan Rail Pass (japanrailpass.net, and the October 2026 price rise from JNTO's japan.travel), Swiss Travel
 * Pass (sbb.ch), Eurail Global Pass (eurail.com) and Amtrak (amtrak.com). Shinkansen single fares: Tokyo Cheapo's
 * fare table (regular-season reserved Nozomi), matched against Ekitan's 2026 route pages (Tokyo–Shin-Osaka about
 * ¥14,700), as JR Central's fare PDFs wouldn't load; Kyoto–Hiroshima from Ekitan (July 2026). Nozomi supplements for
 * pass holders from japan-guide.com (Oct 2026). Behind "Rail passes vs single tickets" (/how-to/rail-passes) and the
 * JR Pass check. No React here: server code can import it.
 */

export const RAIL_READ = '2026-12-18';

/** Japan Rail Pass, adult, yen. `online` = the official website; `agent` = an exchange order from a travel agent. */
export const JR_PASS = [
  { days: 7, online: 50000, agent: 53000, greenOnline: 70000, greenAgent: 74000 },
  { days: 14, online: 80000, agent: 84000, greenOnline: 110000, greenAgent: 116000 },
  { days: 21, online: 100000, agent: 105000, greenOnline: 140000, greenAgent: 147000 },
];

/** Swiss Travel Pass, adult 25+, CHF, valid to Dec 31, 2026: [days, 2nd class, 1st class]. */
export const SWISS_PASS: { days: number; second: number; first: number; flexSecond: number; flexFirst: number }[] = [
  { days: 3, second: 254, first: 405, flexSecond: 289, flexFirst: 461 },
  { days: 4, second: 309, first: 492, flexSecond: 349, flexFirst: 555 },
  { days: 6, second: 399, first: 634, flexSecond: 424, flexFirst: 674 },
  { days: 8, second: 439, first: 697, flexSecond: 459, flexFirst: 729 },
  { days: 15, second: 499, first: 787, flexSecond: 519, flexFirst: 819 },
];

/** Eurail Global Pass, adult, US dollars: the full price and the sale price on RAIL_READ (15% off). */
export const EURAIL_GLOBAL: { label: string; full: number; sale: number }[] = [
  { label: '4 days in 1 month', full: 225, sale: 192 },
  { label: '5 days in 1 month', full: 253, sale: 216 },
  { label: '7 days in 1 month', full: 303, sale: 259 },
  { label: '10 days in 2 months', full: 355, sale: 302 },
  { label: '15 days in 2 months', full: 440, sale: 374 },
  { label: '15 days in a row', full: 378, sale: 322 },
  { label: '22 days in a row', full: 466, sale: 396 },
  { label: '1 month in a row', full: 553, sale: 471 },
  { label: '2 months in a row', full: 657, sale: 559 },
  { label: '3 months in a row', full: 760, sale: 647 },
];

export type JrRide = { id: string; label: string; yen: number; note?: string };

/** One-way adult reserved-seat shinkansen fares (yen), regular season, and the Nozomi supplement a pass holder pays. */
export const JR_RIDES: (JrRide & { nozomi?: number })[] = [
  { id: 'tyo-ngo', label: 'Tokyo – Nagoya', yen: 11300, nozomi: 4180 },
  { id: 'tyo-kyo', label: 'Tokyo – Kyoto', yen: 14170, nozomi: 4960 },
  { id: 'tyo-osa', label: 'Tokyo – Osaka', yen: 14720, nozomi: 4960 },
  { id: 'tyo-hij', label: 'Tokyo – Hiroshima', yen: 19760, nozomi: 6500 },
  { id: 'tyo-fuk', label: 'Tokyo – Fukuoka (Hakata)', yen: 23810, nozomi: 8140 },
  { id: 'kyo-hij', label: 'Kyoto – Hiroshima', yen: 11100, note: 'Lowest reserved fare; up to ¥11,740 by train and season' },
];

export const yen = (n: number) => `¥${n.toLocaleString('en-US')}`;

/** Rides by id → how many times. What they cost one by one, against the 7-, 14- and 21-day pass bought online. */
export function jrPassCheck(counts: Record<string, number>) {
  const singles = JR_RIDES.reduce((sum, r) => sum + r.yen * (counts[r.id] ?? 0), 0);
  return { singles, passes: JR_PASS.map((p) => ({ days: p.days, price: p.online, saves: singles - p.online })) };
}

