import type { PlanId } from './types';

export type Plan = {
  id: PlanId;
  name: string;
  pricePerYear: number; // USD
  tripLimit: number | null; // null = unlimited (keep in step with enforce_trip_limit in trip-limits.sql)
  audience: string;
  features: string[];
};

/**
 * The plan cards on /pricing. Keep these to what each plan really changes in the code today:
 * the trip cap (enforce_trip_limit), AI credits (Admin → AI, added on the page) and email import
 * (EMAIL_IMPORT_PLANS / api/email-in.ts) and the pro planner tools (src/lib/pro.ts, pro-planners.sql). Anything not built yet says "Soon".
 */
export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    pricePerYear: 0,
    tripLimit: 10,
    audience: 'Everything to plan a trip',
    features: ['Up to 10 trips', 'Itinerary, ideas, budget, tickets and PDF', 'Plan with friends', 'Flight and hotel search, points tools', 'Travel map and badges'],
  },
  {
    id: 'traveller',
    name: 'Traveller',
    pricePerYear: 19,
    tripLimit: 100,
    audience: 'Regular travellers',
    features: ['Everything in Free', 'Up to 100 trips', 'Forward booking emails into your trips'],
  },
  {
    id: 'explorer',
    name: 'Explorer',
    pricePerYear: 39,
    tripLimit: 250,
    audience: 'Frequent travellers',
    features: ['Everything in Traveller', 'Up to 250 trips', 'Soon: offline trips and live flight status'],
  },
  {
    id: 'planner',
    name: 'Planner',
    pricePerYear: 99,
    tripLimit: 1000,
    audience: 'Travel planners and agents',
    features: ['Everything in Explorer', 'Up to 1,000 trips', 'Private client links, no account needed', 'Your logo and business on client links and PDFs', 'Listed in Find a travel planner'],
  },
];

/** A cell in the plan comparison: included, not included, or a short value ("250", "Soon"). */
export type CompareValue = boolean | string;
export type CompareRow = { label: string; hint?: string; values: Record<PlanId, CompareValue> };
export type CompareSection = { title: string; rows: CompareRow[] };

const all = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: v, traveller: v, explorer: v, planner: v });
const paid = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: false, traveller: v, explorer: v, planner: v });

/**
 * The full comparison under the plan cards. The AI credits row is filled in on the page from the
 * admin's AI settings. Only show a gate here that the code enforces.
 */
export const COMPARE: CompareSection[] = [
  {
    title: 'Plan your trips',
    rows: [
      { label: 'Trips you own', hint: 'Trips you were invited to never count.', values: { free: '10', traveller: '100', explorer: '250', planner: '1,000' } },
      { label: 'Itinerary: day by day, calendar and Today view', values: all() },
      { label: 'Flights, stays and transport with times, codes and layovers', values: all() },
      { label: 'Ideas with filters, then move them onto a day in one tap', values: all() },
      { label: 'Budget: prices on every plan and the trip total', values: all() },
      { label: 'Files: tickets, boarding passes and bookings', hint: 'Private to the people planning the trip.', values: all() },
      { label: 'Print or save the trip as a PDF', values: all() },
      { label: 'Trip templates: save a trip and reuse it with new dates', values: all() },
    ],
  },
  {
    title: 'Plan together',
    rows: [
      { label: 'Travel friends and trip invites', values: all() },
      { label: 'Roles: Viewer, Contributor or Planner', values: all() },
      { label: '👍 / 👎 votes and comments on plans', values: all() },
      { label: 'Share a trip publicly, or copy one', values: all() },
    ],
  },
  {
    title: '✨ AI and bookings',
    rows: [
      { label: 'AI credits', values: all('') },
      { label: 'AI trip planner', hint: 'Draft a whole trip, then change it by chat.', values: all() },
      { label: 'Trip assistant', hint: 'Asks and suggestions inside your trip.', values: all() },
      { label: 'Forward booking emails into your trips', hint: 'We read flights, stays and tickets and file them for you to add. Uses a few AI credits per email.', values: paid() },
    ],
  },
  {
    title: 'Find and book',
    rows: [
      { label: 'City guides, neighbourhoods, lists and sample days', values: all() },
      { label: 'Flight search and deals', values: all() },
      { label: 'Hotel search with live prices', values: all() },
      { label: 'Airport, airline and hotel brand guides', values: all() },
    ],
  },
  {
    title: 'Points and miles',
    rows: [
      { label: 'Wallet: your cards and status', values: all() },
      { label: 'Lounge finder', values: all() },
      { label: 'Rewards program guides, calculators and award tools', values: all() },
    ],
  },
  {
    title: 'Your travel profile',
    rows: [
      { label: 'Public profile and share cards', values: all() },
      { label: 'Interactive travel map with states and provinces', values: all() },
      { label: 'Travel badges and traveller rank', values: all() },
    ],
  },
  {
    title: 'For travel planners',
    rows: [
      { label: 'Private client links', hint: 'Clients see the trip and leave 👍/👎 and comments without an account.', values: { free: false, traveller: false, explorer: false, planner: true } },
      { label: 'Your branding on client links and PDFs', values: { free: false, traveller: false, explorer: false, planner: true } },
      { label: 'Listing in Find a travel planner', values: { free: false, traveller: false, explorer: false, planner: true } },
    ],
  },
  {
    title: 'Coming soon',
    rows: [
      { label: 'Offline trips', values: { free: false, traveller: false, explorer: 'Soon', planner: 'Soon' } },
      { label: 'Live flight status', values: { free: false, traveller: false, explorer: 'Soon', planner: 'Soon' } },
    ],
  },
];

export function planById(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

/** Trips a user owns count against their plan; trips they were invited to do not. */
export function canCreateTrip(plan: PlanId, ownedTripCount: number): boolean {
  const limit = planById(plan).tripLimit;
  return limit === null || ownedTripCount < limit;
}
