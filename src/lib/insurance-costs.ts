/**
 * What travel insurance costs, read on INSURANCE_READ: Squaremouth's 2026 cost guide (comprehensive 4–10% of
 * prepaid trip cost, about 6% on average; medical-only about $5 a day; averages by generation), the NAIC's
 * travel insurance page (5–10%; cancel for any reason adds close to 50%) and InsureMyTrip's CFAR guide (40–50%
 * more, 50–75% back). Behind "Kinds of travel insurance compared" and the cost estimator
 * (components/insurance-cost-check.tsx, /resources/tools/travel-insurance-cost).
 */

export const INSURANCE_READ = '2026-12-18';

/** Comprehensive (cancellation + medical) premium as a share of prepaid, non-refundable trip cost. */
export const COMPREHENSIVE = { low: 0.04, typical: 0.06, high: 0.1 };
/** Cancel for any reason: what it adds to the premium, and what it pays back. */
export const CFAR = { addLow: 0.4, addHigh: 0.5, backLow: 0.5, backHigh: 0.75 };
/** Medical-only plans: Squaremouth's average was $87 for a 16-day trip, about $5 a day. */
export const MEDICAL_PER_DAY = 5;

export const BY_GENERATION: { label: string; premium: number; days: number; tripCost: number }[] = [
  { label: 'Gen Z', premium: 211, days: 14, tripCost: 7780 },
  { label: 'Millennials', premium: 187, days: 13, tripCost: 6641 },
  { label: 'Gen X', premium: 274, days: 13, tripCost: 7611 },
  { label: 'Baby boomers', premium: 457, days: 15, tripCost: 8388 },
  { label: 'Silent generation', premium: 709, days: 16, tripCost: 8513 },
];

export type InsuranceEstimate = { comprehensive: [number, number]; typical: number; withCfar: [number, number]; cfarBack: [number, number]; medical: number };

export function estimateInsurance(tripCost: number, days: number): InsuranceEstimate {
  const lo = tripCost * COMPREHENSIVE.low;
  const hi = tripCost * COMPREHENSIVE.high;
  return {
    comprehensive: [lo, hi],
    typical: tripCost * COMPREHENSIVE.typical,
    withCfar: [lo * (1 + CFAR.addLow), hi * (1 + CFAR.addHigh)],
    cfarBack: [tripCost * CFAR.backLow, tripCost * CFAR.backHigh],
    medical: days * MEDICAL_PER_DAY,
  };
}
