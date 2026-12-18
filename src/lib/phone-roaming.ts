/**
 * What the big US phone plans cost abroad (outside Canada and Mexico), read on ROAMING_READ on Verizon's, AT&T's,
 * T-Mobile's and Google Fi's own pages. Behind "Using your phone abroad" and its trip-cost check
 * (components/roaming-check.tsx). Recheck in the weekly slot (project memory travel-howtos.md).
 */

export const ROAMING_READ = '2026-12-18';

export type RoamingPlan = {
  id: string;
  carrier: string;
  plan: string;
  /** Extra cost for a trip of `days` days using `gb` GB in total, in dollars. */
  cost: (days: number, gb: number) => number;
  /** Fast data you get for the trip, in GB (Infinity = no cap that matters). */
  fastGb: (days: number) => number;
  /** What happens after the fast data runs out. */
  after: string;
  note: string;
};

export const ROAMING_PLANS: RoamingPlan[] = [
  {
    id: 'vz',
    carrier: 'Verizon',
    plan: 'TravelPass',
    cost: (days) => 12 * days,
    fastGb: (days) => 5 * days,
    after: '3G speeds',
    note: '$12 a day, only on days you use the phone; 5 GB fast data a day, then 3G. The Verizon Visa card gives 2 free TravelPass days a year.',
  },
  {
    id: 'att',
    carrier: 'AT&T',
    plan: 'International Day Pass',
    cost: (days) => 12 * Math.min(days, 10),
    fastGb: () => Infinity,
    after: 'Your home plan’s data',
    note: '$12 a day, charged for at most 10 days a bill; extra lines $6 a day.',
  },
  {
    id: 'tmo-more',
    carrier: 'T-Mobile',
    plan: 'Experience More',
    cost: () => 0,
    fastGb: () => 5,
    after: '256 kbps',
    note: 'Included in 215+ countries: 5 GB fast data, then slow. Texts free, calls $0.50 a minute.',
  },
  {
    id: 'tmo-beyond',
    carrier: 'T-Mobile',
    plan: 'Experience Beyond',
    cost: () => 0,
    fastGb: () => 15,
    after: '256 kbps',
    note: 'Included in 215+ countries: 15 GB fast data, then slow. Texts free, calls $0.50 a minute.',
  },
  {
    id: 'fi-premium',
    carrier: 'Google Fi',
    plan: 'Unlimited Premium',
    cost: () => 0,
    fastGb: () => 50,
    after: '256 kbps',
    note: 'Included in 200+ destinations: 50 GB fast data. Texts free, calls 20¢ a minute.',
  },
  {
    id: 'fi-flex',
    carrier: 'Google Fi',
    plan: 'Flexible',
    cost: (_days, gb) => 10 * gb,
    fastGb: () => Infinity,
    after: '—',
    note: '$10 a GB, the same as at home.',
  },
];

export const ROAMING_USE: { id: string; label: string; gbPerDay: number }[] = [
  { id: 'light', label: 'Maps and messages', gbPerDay: 0.3 },
  { id: 'normal', label: 'Normal use', gbPerDay: 1 },
  { id: 'heavy', label: 'Video and hotspot', gbPerDay: 2.5 },
];
