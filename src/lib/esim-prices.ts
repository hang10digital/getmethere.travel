/**
 * Travel eSIM prices for Europe, read on ESIM_READ on each seller's own Europe page (US dollars). Behind "Travel
 * eSIMs compared" and its cheapest-plan check (components/esim-check.tsx). Recheck in the weekly slot: eSIM prices
 * move often (project memory travel-howtos.md).
 */

export const ESIM_READ = '2026-12-18';

export type EsimPlan = { gb: number; days: number; price: number };

export type EsimSeller = {
  id: string;
  name: string;
  url: string;
  countries: number;
  plans: EsimPlan[];
  hotspot: string;
  note: string;
  /** We earn from this seller (Travelpayouts): its row gets a "See plans" link through /api/go. */
  partner?: boolean;
};

const UNLIMITED = Infinity;

export const ESIM_SELLERS: EsimSeller[] = [
  {
    id: 'airalo',
    name: 'Airalo',
    url: 'https://www.airalo.com/europe-esim',
    partner: true,
    countries: 41,
    plans: [
      { gb: UNLIMITED, days: 3, price: 11 },
      { gb: UNLIMITED, days: 5, price: 17 },
      { gb: UNLIMITED, days: 7, price: 25 },
      { gb: UNLIMITED, days: 10, price: 30 },
      { gb: UNLIMITED, days: 15, price: 40 },
      { gb: UNLIMITED, days: 30, price: 60 },
    ],
    hotspot: 'Not stated on the page',
    note: 'Europe page lists unlimited plans by the day; fixed-GB packs are offered for some places.',
  },
  {
    id: 'holafly',
    name: 'Holafly',
    url: 'https://esim.holafly.com/esim-europe/',
    countries: 33,
    plans: [
      { gb: UNLIMITED, days: 3, price: 11.9 },
      { gb: UNLIMITED, days: 5, price: 20.5 },
      { gb: UNLIMITED, days: 7, price: 27.5 },
      { gb: UNLIMITED, days: 10, price: 37.5 },
      { gb: UNLIMITED, days: 15, price: 51.5 },
      { gb: UNLIMITED, days: 30, price: 76.5 },
    ],
    hotspot: '1 GB a day to share',
    note: 'Unlimited data by the day; no local number. Speeds can be cut for up to a day under the network’s fair-use rules.',
  },
  {
    id: 'saily',
    name: 'Saily',
    url: 'https://saily.com/esim-europe/',
    partner: true,
    countries: 41,
    plans: [
      { gb: 1, days: 7, price: 4.99 },
      { gb: 3, days: 30, price: 12.49 },
      { gb: 5, days: 30, price: 19.49 },
      { gb: 10, days: 30, price: 35.99 },
      { gb: 50, days: 90, price: 95.99 },
      { gb: UNLIMITED, days: 15, price: 49.99 },
    ],
    hotspot: 'Yes, from your plan’s data',
    note: 'Built-in ad and tracker blocking. Unlimited plans give 5 GB a day at full speed, then up to 1 Mbps.',
  },
  {
    id: 'nomad',
    name: 'Nomad',
    url: 'https://www.nomadesim.com/europe-esim',
    countries: 36,
    plans: [
      { gb: 1, days: 7, price: 6 },
      { gb: 3, days: 30, price: 10 },
      { gb: 5, days: 30, price: 15 },
      { gb: 10, days: 30, price: 20 },
      { gb: 20, days: 30, price: 29 },
      { gb: 50, days: 30, price: 39 },
      { gb: UNLIMITED, days: 5, price: 19 },
      { gb: UNLIMITED, days: 10, price: 35 },
    ],
    hotspot: 'Yes',
    note: 'Low-priced fixed-GB packs; unlimited only as 5 or 10 days.',
  },
  {
    id: 'yesim',
    name: 'Yesim',
    url: 'https://yesim.app/regions/europe-esim/',
    partner: true,
    countries: 33,
    plans: [
      { gb: 1, days: 30, price: 2.75 },
      { gb: 5, days: 30, price: 10.56 },
      { gb: 10, days: 30, price: 17.6 },
      { gb: 20, days: 30, price: 24.2 },
      { gb: 30, days: 30, price: 30.8 },
    ],
    hotspot: 'Yes, no extra charge',
    note: 'Europe & UK packs shown as discounts off higher list prices, so they may change sooner than most.',
  },
];

/** The cheapest single plan from a seller that covers `days` days and `gb` GB, or undefined. */
export function cheapestPlan(s: EsimSeller, days: number, gb: number): EsimPlan | undefined {
  return s.plans.filter((p) => p.days >= days && p.gb >= gb).sort((a, b) => a.price - b.price)[0];
}

export const planLabel = (p: EsimPlan) => `${p.gb === UNLIMITED ? 'Unlimited' : `${p.gb} GB`}, ${p.days} days`;

export const ESIM_USE: { id: string; label: string; gbPerDay: number }[] = [
  { id: 'light', label: 'Maps and messages', gbPerDay: 0.3 },
  { id: 'normal', label: 'Normal use', gbPerDay: 1 },
  { id: 'heavy', label: 'Video and hotspot', gbPerDay: 2.5 },
];
