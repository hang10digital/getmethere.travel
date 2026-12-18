/**
 * Paid ways into airport lounges (no card), read on LOUNGE_PASSES_READ: airline day passes and Priority Pass
 * memberships. Behind "Airport lounge passes compared" and its "Which pass is cheapest?" check
 * (components/lounge-pass-check.tsx). Recheck in the weekly slot.
 */

export const LOUNGE_PASSES_READ = '2026-12-18';

export type DayPass = { name: string; club: string; price: number; rule: string; code?: string };

export const DAY_PASSES: DayPass[] = [
  { name: 'American', club: 'Admirals Club', price: 79, code: 'AA', rule: 'Same-day American or oneworld flight; 24 hours once used; up to 3 children under 18 included' },
  { name: 'Alaska', club: 'Alaska Lounge', price: 65, code: 'AS', rule: 'Same-day Alaska, Hawaiian, oneworld or partner flight; only the lounge where you bought it; when there’s space' },
  { name: 'United', club: 'United Club', price: 59, code: 'UA', rule: 'Within 3 hours of a United or Star Alliance flight; not at United Club Fly; no guests' },
  { name: 'Delta', club: 'Sky Club', price: 0, code: 'DL', rule: 'Delta has discontinued single-visit passes' },
];

/** Priority Pass bought directly, prices from 6 January 2027 (at renewal for existing members). */
export type PpTier = { name: string; fee: number; included: number; feeNow: number; includedNow: number | 'unlimited' };

export const PP_VISIT = 38;
export const PP_VISIT_NOW = 35;

export const PP_TIERS: PpTier[] = [
  { name: 'Standard', fee: 99, included: 0, feeNow: 99, includedNow: 0 },
  { name: 'Standard Plus', fee: 349, included: 10, feeNow: 329, includedNow: 10 },
  { name: 'Prestige', fee: 499, included: 20, feeNow: 469, includedNow: 'unlimited' },
];

/** Cost of a year with `visits` lounge visits (yourself only), on 2027 prices. */
export function ppCost(t: PpTier, visits: number): number {
  return t.fee + Math.max(0, visits - t.included) * PP_VISIT;
}
