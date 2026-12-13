/**
 * Sample award stays: hotels where points tend to go far (or not), written by us in December 2026 from
 * the programs' published prices and what travellers report. They are samples, not live availability:
 * points prices move with dates and demand (except Hyatt's chart), so each card says to check the dates.
 *
 * Live award prices need a hotel points data feed; none is licensed for commercial use yet (see the
 * project notes on award data). Until then, these show how the Points tab will work.
 */
import { POINT_VALUES } from './points';

export type AwardStay = {
  id: string;
  name: string;
  city: string;
  country: string;
  /** Rewards guide id: hyatt, marriott, hilton, ihg, accor. */
  program: string;
  /** Typical points a standard room costs a night. */
  points: number;
  /** Typical cash rate a night, USD, for comparison. */
  cash: number;
  note?: string;
  /** The big city it sits near, when that isn't its own town (Carlsbad → San Diego). */
  metro?: string;
};

const S = (id: string, name: string, city: string, country: string, program: string, points: number, cash: number, note?: string): AwardStay => ({
  id,
  name,
  city,
  country,
  program,
  points,
  cash,
  note,
});

export const SAMPLE_AWARD_STAYS: AwardStay[] = [
  S('as-san-andaz', 'Andaz San Diego', 'San Diego', 'United States', 'hyatt', 20000, 330, 'Gaslamp rooftop bar'),
  { ...S('as-san-aviara', 'Park Hyatt Aviara Resort', 'Carlsbad', 'United States', 'hyatt', 30000, 560, 'Golf, spa and ocean views'), metro: 'San Diego' },
  S('as-san-del', 'Hotel del Coronado, Curio Collection', 'San Diego', 'United States', 'hilton', 110000, 620, 'On the beach in Coronado'),
  S('as-tyo-ph', 'Park Hyatt Tokyo', 'Tokyo', 'Japan', 'hyatt', 45000, 1100, 'Newly renovated'),
  S('as-tyo-indigo', 'Hotel Indigo Tokyo Shibuya', 'Tokyo', 'Japan', 'ihg', 45000, 280),
  S('as-tyo-conrad', 'Conrad Tokyo', 'Tokyo', 'Japan', 'hilton', 95000, 700, 'Bay views from every room'),
  S('as-kyo-ritz', 'The Ritz-Carlton, Kyoto', 'Kyoto', 'Japan', 'marriott', 140000, 1500, 'On the Kamo River'),
  S('as-lis-regency', 'Hyatt Regency Lisbon', 'Lisbon', 'Portugal', 'hyatt', 17000, 280),
  S('as-lis-sofitel', 'Sofitel Lisbon Liberdade', 'Lisbon', 'Portugal', 'accor', 10000, 210, 'Accor points have a fixed value'),
  S('as-par-ic', 'InterContinental Paris Le Grand', 'Paris', 'France', 'ihg', 90000, 600, 'Next to the Opéra'),
  S('as-hnl-marriott', 'Waikiki Beach Marriott Resort & Spa', 'Honolulu', 'United States', 'marriott', 70000, 400),
  S('as-cun-hilton', 'Hilton Cancun, an All-Inclusive Resort', 'Cancún', 'Mexico', 'hilton', 95000, 480, 'Meals and drinks included'),
];

/** Cents each point gets on this stay. */
export const centsPerPoint = (s: AwardStay) => (s.cash / s.points) * 100;

export type StayVerdict = 'great' | 'fair' | 'cash';
/** Compared with what a point of that program is usually worth (points.ts). */
export function stayVerdict(s: AwardStay): StayVerdict {
  const usual = POINT_VALUES[s.program];
  if (!usual) return 'fair';
  const r = centsPerPoint(s) / usual;
  return r >= 1.2 ? 'great' : r >= 0.9 ? 'fair' : 'cash';
}
export const STAY_VERDICT_TEXT: Record<StayVerdict, string> = {
  great: 'A great use of points',
  fair: 'A fair use of points',
  cash: 'Usually better paid in cash',
};
