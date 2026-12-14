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
 * (EMAIL_IMPORT_PLANS / api/email-in.ts), invites (paid-invites.sql), group budgeting (paid-group-budget.sql), points tools (POINTS_PLANS), travel documents (DOCS_PLANS, travel-documents.sql) and the pro planner tools (src/lib/pro.ts, pro-planners.sql). Anything not built yet says "Soon".
 */
export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    pricePerYear: 0,
    tripLimit: 10,
    audience: 'Everything to plan a trip',
    features: ['Up to 10 trips', 'Itinerary, budget and PDF', "Join friends' trips", 'Flight and hotel search', '50 MB of files per trip'],
  },
  {
    id: 'traveller',
    name: 'Traveller',
    pricePerYear: 19,
    tripLimit: 100,
    audience: 'My trips, with my people',
    features: ['Everything in Free', 'Up to 100 trips', 'Invite friends to trips', 'Split costs and settle up', 'Email bookings into trips', 'Travel documents and member numbers', '250 MB of files per trip', 'Soon: offline trips'],
  },
  {
    id: 'explorer',
    name: 'Explorer',
    pricePerYear: 39,
    tripLimit: 250,
    audience: 'For travel hackers',
    features: ['Everything in Traveller', 'Up to 250 trips', 'Points tools and wallet', 'AI assistant in your trips', '1 GB of files per trip', 'Soon: live flight status', 'Soon: price-drop alerts'],
  },
  {
    id: 'planner',
    name: 'Planner',
    pricePerYear: 99,
    tripLimit: 1000,
    audience: 'For people who plan for others',
    features: ['Everything in Explorer', 'Up to 1,000 trips', 'Private client links', 'Your branding on trips', 'Listed in planner search', '2 GB of files per trip', 'Soon: team seats', 'Soon: shared client credits'],
  },
];

/** A cell in the plan comparison: included, not included, or a short value ("250", "Soon"). */
export type CompareValue = boolean | string;
export type CompareRow = { label: string; hint?: string; values: Record<PlanId, CompareValue> };
export type CompareSection = { title: string; rows: CompareRow[] };

const all = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: v, traveller: v, explorer: v, planner: v });
const paid = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: false, traveller: v, explorer: v, planner: v });
const pts = (): Record<PlanId, CompareValue> => ({ free: false, traveller: false, explorer: true, planner: true });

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
      { label: 'Budget: prices on every plan, the trip total and your share', values: all() },
      { label: 'Files: tickets, boarding passes and bookings', hint: 'Private to the people planning the trip.', values: all() },
      { label: 'File space per trip', values: { free: '50 MB', traveller: '250 MB', explorer: '1 GB', planner: '2 GB' } },
      { label: 'Print or save the trip as a PDF', values: all() },
      { label: 'Trip templates: save a trip and reuse it with new dates', values: all() },
    ],
  },
  {
    title: 'Plan together',
    rows: [
      { label: 'Travel friends', values: all() },
      { label: "Join trips you're invited to", values: all() },
      { label: 'Invite people to your trips', hint: 'One paid planner is enough for the whole group.', values: paid() },
      { label: 'Group budget: each person’s share, who paid and settle up', hint: 'Guests not on Getmethere, covered by their person. One paid planner unlocks it for the whole group.', values: paid() },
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
      { label: 'Trip assistant', hint: 'Ask about your trip; it suggests and fixes plans.', values: pts() },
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
      { label: 'Rewards program guides and how-tos', values: all() },
      { label: 'Lounge finder', values: all() },
      { label: 'Wallet: your cards, points and status', values: pts() },
      { label: 'Travel documents: passport expiry, Known Traveler and member numbers', hint: 'Text only, encrypted and private to you. Reminds you when a passport runs short for a trip.', values: paid() },
      { label: 'Points deals for flights and hotels', values: pts() },
      { label: 'Points value and transfer calculators', values: pts() },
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
      { label: 'Offline trips', values: { free: false, traveller: 'Soon', explorer: 'Soon', planner: 'Soon' } },
      { label: 'Live flight status', values: { free: false, traveller: false, explorer: 'Soon', planner: 'Soon' } },
      { label: 'Price-drop alerts on saved flights and hotels', values: { free: false, traveller: false, explorer: 'Soon', planner: 'Soon' } },
      { label: 'Team seats', values: { free: false, traveller: false, explorer: false, planner: 'Soon' } },
      { label: 'AI credits shared across clients', values: { free: false, traveller: false, explorer: false, planner: 'Soon' } },
    ],
  },
];

/** Plans that can save travel documents (travel-documents.sql checks plan <> 'free'). */
export const DOCS_PLANS: PlanId[] = ['traveller', 'explorer', 'planner'];

/** Plans that can invite people to trips (paid-invites.sql enforces it). Anyone can accept an invite. */
export const INVITE_PLANS: PlanId[] = ['traveller', 'explorer', 'planner'];
/** Plans with the points tools (wallet, points deals, calculators). Points guides stay free. */
export const POINTS_PLANS: PlanId[] = ['explorer', 'planner'];
/** Plans with the trip assistant inside trips (api/trip-assistant.ts). Every plan keeps the AI trip drafter. */
export const ASSISTANT_PLANS: PlanId[] = ['explorer', 'planner'];
/** File space per trip, by the trip owner's plan, in MB (trip-storage-limits.sql). */
export const STORAGE_MB: Record<PlanId, number> = { free: 50, traveller: 250, explorer: 1024, planner: 2048 };
export const formatMb = (mb: number) => (mb >= 1024 ? `${+(mb / 1024).toFixed(1)} GB` : `${Math.max(0.1, +mb.toFixed(1))} MB`);
export const canInviteOnPlan = (plan: PlanId | undefined | null) => !!plan && INVITE_PLANS.includes(plan);

export function planById(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

/** Trips a user owns count against their plan; trips they were invited to do not. */
export function canCreateTrip(plan: PlanId, ownedTripCount: number): boolean {
  const limit = planById(plan).tripLimit;
  return limit === null || ownedTripCount < limit;
}
