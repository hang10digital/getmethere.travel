import type { PlanId } from './types';

export type Plan = {
  id: PlanId;
  name: string;
  pricePerYear: number; // USD: what you pay today (the founding price while FOUNDING_OFFER is on)
  /** The regular price after the founding offer ends. Shown struck through on /pricing. */
  listPricePerYear?: number;
  tripLimit: number | null; // null = unlimited (keep in step with enforce_trip_limit in trip-limits.sql)
  audience: string;
  features: string[];
};

/**
 * Founding prices (Mark 2026-12-18): early subscribers pay pricePerYear and keep it for as long as they stay
 * subscribed; later sign-ups pay listPricePerYear. Turn off (false) when the offer ends, then set pricePerYear
 * to the list price; founding members' locked price will live on their Stripe subscription, not here.
 */
export const FOUNDING_OFFER = true;

/** True when a plan is on its founding discount right now. */
export const onFoundingPrice = (p: Plan) => FOUNDING_OFFER && !!p.listPricePerYear && p.listPricePerYear > p.pricePerYear;

/**
 * Every plan. /pricing shows the traveller plans (TRAVELLER_PLANS); the Professional plan ('planner') has its
 * own sales page at /pro. Keep the cards to what each plan really changes in the code today: the trip cap
 * (enforce_trip_limit), Travel credits (Admin → AI, added on the page; the AI planner and assistant work on every
 * plan while there are credits), email import, reading uploaded files (api/file-read.ts) and Wallet balances from statement emails (Explorer and up: EMAIL_IMPORT_PLANS, STATEMENT_PLANS / api/email-in.ts), invites (paid-invites.sql), people per trip (PEOPLE_CAP, trip-people-cap.sql), group budgeting (paid-group-budget.sql), points tools
 * (POINTS_PLANS), travel documents (DOCS_PLANS, travel-documents.sql), file space (STORAGE_MB), priority support (PRIORITY_SUPPORT_PLANS, Admin → Support) and the
 * pro planner tools (src/lib/pro.ts, pro-planners.sql). Anything not built yet says "Soon".
 */
export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    pricePerYear: 0,
    tripLimit: 3,
    audience: 'Find, book and try planning',
    features: ['Up to 3 trips', "Join friends' trips", '1 fare alert', '50 MB files per trip', 'Itinerary, budget, map', 'Route builder', 'Trip check on the trip', 'AI planner and Ask AI', 'Flight and hotel search', 'Deals and booking links', 'Travel-day reminders', 'Wallet: cards and status'],
  },
  {
    id: 'traveller',
    name: 'Traveller',
    pricePerYear: 19,
    listPricePerYear: 24,
    tripLimit: 25,
    audience: 'More trips, with your people',
    features: ['Everything in Free', 'Up to 25 trips', 'Up to 10 people a trip', '5 fare alerts', '250 MB files per trip', 'Print or save as PDF', 'Live flight prices', 'Group polls', 'Split costs, settle up', 'Travel documents', 'Soon: offline trips'],
  },
  {
    id: 'explorer',
    name: 'Explorer',
    pricePerYear: 39,
    listPricePerYear: 49,
    tripLimit: 50,
    audience: 'We watch your trips for you',
    features: ['Everything in Traveller', 'Up to 50 trips', 'Up to 20 people a trip', '25 fare alerts', '1 GB files per trip', 'Trip check alerts', 'Price watch on bookings', 'Live flight-day updates', 'Email bookings in', 'AI reads your tickets', 'Wallet from statements', 'Points deals and tools'],
  },
  {
    id: 'jetsetter',
    name: 'Jetsetter',
    pricePerYear: 79,
    listPricePerYear: 99,
    tripLimit: 150,
    audience: 'For points and miles pros',
    features: ['Everything in Explorer', 'Up to 150 trips', 'Up to 50 people a trip', '100 fare alerts', '2 GB files per trip', 'Transfer bonus alerts', 'Card offer alerts', 'Points expiry reminders', 'Most flight searches', 'Priority support', 'Soon: points seat alerts'],
  },
  {
    id: 'planner',
    name: 'Professional',
    pricePerYear: 199,
    tripLimit: 1000,
    audience: 'For people who plan trips for clients',
    features: [
      'Everything in Jetsetter',
      'Up to 1,000 trips',
      'Any number of people a trip',
      'Private client links with feedback',
      'Your branding on links and PDFs',
      'A profile in Find a travel planner',
      'Trip requests from travellers',
      '5 GB of files per trip',
      'Soon: team seats',
      'Soon: shared client credits',
    ],
  },
];

/** The plans on /pricing, for people planning their own trips. Professional lives on /pro. */
export const TRAVELLER_PLANS: Plan[] = PLANS.filter((p) => p.id !== 'planner');

/** A cell in the plan comparison: included, not included, or a short value ("250", "Soon"). */
export type CompareValue = boolean | string;
export type CompareRow = { label: string; hint?: string; values: Record<PlanId, CompareValue> };
export type CompareSection = { title: string; rows: CompareRow[] };

const all = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: v, traveller: v, explorer: v, jetsetter: v, planner: v });
const paid = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: false, traveller: v, explorer: v, jetsetter: v, planner: v });
const pts = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: false, traveller: false, explorer: v, jetsetter: v, planner: v });
const top = (v: CompareValue = true): Record<PlanId, CompareValue> => ({ free: false, traveller: false, explorer: false, jetsetter: v, planner: v });

/**
 * The full comparison under the plan cards. The Travel credits row is filled in on the page from the
 * admin's AI settings. Only show a gate here that the code enforces.
 */
export const COMPARE: CompareSection[] = [
  {
    title: 'Plan your trips',
    rows: [
      { label: 'Trips you own', hint: 'Past trips count too. Trips you were invited to never count.', values: { free: '3', traveller: '25', explorer: '50', jetsetter: '150', planner: '1,000' } },
      { label: 'Route builder: cities, nights and the hops between', hint: 'Lay out which towns to stay in, for how many nights and how you get between them, on a map. Then make it a trip.', values: all() },
      { label: 'Itinerary: day by day, calendar, Today', values: all() },
      { label: 'Flights, stays and transport', hint: 'With times, codes, terminals and layovers.', values: all() },
      { label: 'Ideas, moved onto a day in one tap', values: all() },
      { label: 'Budget: prices, total and your share', values: all() },
      { label: 'Files: tickets and bookings', hint: 'Tickets, boarding passes and bookings, private to the people planning the trip.', values: all() },
      { label: 'File space per trip', values: { free: '50 MB', traveller: '250 MB', explorer: '1 GB', jetsetter: '2 GB', planner: '5 GB' } },
      {
        label: 'Price watch on booked trips',
        hint: 'Booked flights and stays you can still cancel for free are checked every day. If the price drops, it lands in your 🔔.',
        values: { free: false, traveller: false, explorer: 'Every booking', jetsetter: 'Every booking', planner: 'Every booking' },
      },
      { label: 'Best order for a day’s stops', hint: 'Puts a day’s stops in the best order and adds stops along long drives.', values: all() },
      { label: 'Import ideas from links and screenshots', hint: 'Paste a TikTok, Instagram, YouTube, blog or Google Maps list, or a screenshot, and the places become ideas. A few Travel credits each.', values: all() },
      { label: 'Your cards on a trip', hint: 'See which of your cards fit each plan, and mark plans as paid in points or cash.', values: all() },
      { label: 'Packing list and country essentials', hint: 'Plugs, money, visas and rules for where you’re going.', values: all() },
      { label: 'Currency converter', hint: 'Live rates, in the trip and in Ask AI.', values: all() },
      { label: 'Trip check', hint: 'Finds nights with no stay, gaps between towns and clashes, on the trip page.', values: all() },
      { label: 'Trip check alerts', hint: 'We check your upcoming trips every day and tell you in your 🔔 (and by email) when a night has no stay, there’s no way between two towns, plans clash or a to-do is overdue.', values: pts() },
      { label: 'Trip recap and Year in travel', hint: 'A photo reel and journal of a finished trip, and your year in numbers.', values: all() },
      { label: 'Print or save the trip as a PDF', values: paid() },
      { label: 'Add the trip to your calendar', hint: 'Google, Apple or Outlook.', values: all() },
      { label: 'Duplicate a trip, or copy a shared one', hint: 'Trip tools → Duplicate trip makes a private copy you can change. Copy trip does the same for trips others share.', values: all() },
    ],
  },
  {
    title: 'Plan together',
    rows: [
      { label: 'Travel friends', values: all() },
      { label: "Join trips you're invited to", values: all() },
      { label: 'Invite people to your trips', hint: 'One paid planner is enough for the whole group.', values: paid() },
      {
        label: 'People on one trip',
        hint: 'Counts you and everyone invited, except people who can’t make it. Set by the best plan among the trip’s planners. Joining is free on every plan.',
        values: { free: 'Just you', traveller: '10', explorer: '20', jetsetter: '50', planner: 'No limit' },
      },
      { label: 'Split costs and settle up', hint: 'Each person’s share and who paid. Guests not on Getmethere, covered by their person. One paid planner unlocks it for the whole group.', values: paid() },
      { label: 'Group polls', hint: 'Put options side by side, everyone votes and a planner picks. Anyone on the trip can vote. One paid planner unlocks polls for the whole group.', values: paid() },
      { label: 'Find a date that works: date grid', hint: 'Everyone marks the days they can do; the best dates light up. On Free you can fill it in on trips you’re invited to.', values: { free: 'Trips you join', traveller: true, explorer: true, jetsetter: true, planner: true } },
      { label: 'Pay links and receipt scan', hint: 'Add a Venmo, PayPal or similar link, and scan a receipt to fill in an expense (a few Travel credits).', values: all() },
      { label: 'Roles: Viewer, Contributor or Planner', hint: 'Choose what each person you invite can do. On Free you get a role when you join someone’s trip.', values: paid() },
      { label: '👍 / 👎 votes and comments on plans', hint: 'Vote and comment on each plan with the people on the trip. On Free you can join in on trips you’re invited to.', values: { free: 'Trips you join', traveller: true, explorer: true, jetsetter: true, planner: true } },
      { label: 'Share a trip publicly, or copy one', values: all() },
      { label: 'Share on social: route video, carousel, story cards', values: all() },
    ],
  },
  {
    title: '✨ AI: uses Travel credits, on every plan',
    rows: [
      { label: 'Travel credits included', hint: 'Anyone can top up with a credit pack, Free included.', values: all('') },
      { label: 'AI trip planner', hint: 'Draft a whole trip, then change it by chat.', values: all() },
      { label: 'AI route builder', hint: 'Describe the trip and AI suggests the towns, nights and how to get between them. A few Travel credits a route.', values: all() },
      { label: 'Ask AI: travel questions', hint: 'Answers with real flights, hotels and places, from the ✨ bubble on every page. They link to our guides and your own trips.', values: all() },
      { label: 'Trip assistant', hint: 'Ask about your trip; it suggests and fixes plans.', values: all() },
      { label: 'Forward booking emails into trips', hint: 'We read flights, stays and tickets and file them for you to add. Uses a few Travel credits per email.', values: pts() },
      { label: 'Turn uploaded tickets into plans', hint: 'AI reads e-tickets and confirmations (PDFs or photos) in a trip’s Files and finds the plans. A few Travel credits per file.', values: pts() },
      { label: 'Wallet balances from statements', hint: 'Set up a mail filter once and your points, miles and status update themselves. A few Travel credits per statement.', values: pts() },
    ],
  },
  {
    title: 'Find and book',
    rows: [
      { label: 'City guides, lists and sample days', values: all() },
      { label: 'Flight search and deals', hint: 'Searching flights needs a free account.', values: all() },
      { label: 'Flight search prices', hint: 'Free searches reuse results up to 6 hours old (24 hours for dates more than 2 weeks away). Paid plans search live every time.', values: { free: 'Up to 24 h old', traveller: 'Live', explorer: 'Live', jetsetter: 'Live', planner: 'Live' } },
      {
        label: 'Live flight searches a month',
        hint: 'Results someone searched in the last few hours are free and don’t count. Past your plan’s searches, each live one uses 40 Travel credits; with none left you see recent prices.',
        values: { free: '30', traveller: '100', explorer: '300', jetsetter: '1,000', planner: '1,000' },
      },
      {
        label: 'Flight number lookups a month',
        hint: 'Type a flight number and date and the airports, terminals and times fill in. Past your plan’s lookups, each one uses 50 Travel credits, or you type the flight in yourself.',
        values: { free: '20', traveller: '50', explorer: '100', jetsetter: '300', planner: '300' },
      },
      { label: 'Hotel search with live prices', values: all() },
      { label: 'Airport, airline and hotel brand guides', values: all() },
    ],
  },
  {
    title: 'Points and miles',
    rows: [
      { label: 'Rewards program guides and how-tos', values: all() },
      { label: 'Lounge finder', values: all() },
      { label: 'Travel-day flight alerts', hint: 'Check-in and leave-now reminders are free. Live gate, delay and landing updates cover a number of flights a month, then 150 Travel credits each. Family can follow by email.', values: { free: 'Reminders only', traveller: 'Reminders only', explorer: '10 flights', jetsetter: '30 flights', planner: '100 flights' } },
      { label: 'Wallet: cards, points and status', hint: 'Typed in by you.', values: all() },
      { label: 'Travel documents', hint: 'Passport expiry, Known Traveler and member numbers. Text only, encrypted and private to you. Reminds you when a passport runs short for a trip.', values: paid() },
      { label: 'Points deals for flights and hotels', values: pts() },
      { label: 'Points value and transfer calculators', values: pts() },
      { label: 'Fare deal alerts', hint: 'Watch a route or region with your own price cap. Cheap cash fares land in your 🔔 and by email.', values: { free: '1', traveller: '5', explorer: '25', jetsetter: '100', planner: '100' } },
      { label: 'Transfer bonus alerts', hint: 'When a bank adds a transfer bonus to an airline or hotel, you hear about it, for the points your cards earn.', values: top() },
      { label: 'Card offer alerts', hint: 'When the sign-up bonus on a card you don’t have goes up.', values: top() },
      { label: 'Points expiry reminders', hint: 'From the expiry dates in your Wallet: 90 and 30 days before.', values: top() },
      { label: 'Points seat alerts', hint: 'Watch award seats by route, cabin and program. Save them now; sending starts when live award seat data is on.', values: top() },
    ],
  },
  {
    title: 'Your travel profile',
    rows: [
      { label: 'Public profile and share cards', values: all() },
      { label: 'Travel map with states and provinces', values: all() },
      { label: 'Travel badges and traveller rank', values: all() },
    ],
  },
  {
    title: 'Help when you need it',
    rows: [
      { label: 'Help & support', values: all() },
      { label: 'Priority support', hint: 'Your questions go to the front of the line.', values: top() },
    ],
  },
  {
    title: 'For travel planners',
    rows: [
      { label: 'Private client links', hint: 'Clients see the trip and leave 👍/👎 and comments without an account.', values: { ...top(false), planner: true } },
      { label: 'Your branding on client links and PDFs', values: { ...top(false), planner: true } },
      { label: 'Profile and listing in Find a travel planner', values: { ...top(false), planner: true } },
    ],
  },
  {
    title: 'Coming soon',
    rows: [
      { label: 'Offline trips', values: paid('Soon') },
      { label: 'Points seat alerts sending', hint: 'Points alerts start sending once live award seat data is switched on.', values: top('Soon') },
      { label: 'Team seats', values: { ...top(false), planner: 'Soon' } },
      { label: 'Travel credits shared across clients', values: { ...top(false), planner: 'Soon' } },
    ],
  },
];

/** Plans that can save travel documents (travel-documents.sql checks plan <> 'free'). */
export const DOCS_PLANS: PlanId[] = ['traveller', 'explorer', 'jetsetter', 'planner'];

/** Plans that can invite people to trips (paid-invites.sql enforces it). Anyone can accept an invite. */
export const INVITE_PLANS: PlanId[] = ['traveller', 'explorer', 'jetsetter', 'planner'];
/** Plans with the points tools (points deals, calculators). The Wallet itself and points guides are free. */
export const POINTS_PLANS: PlanId[] = ['explorer', 'jetsetter', 'planner'];
/** Plans whose Wallet balances update from forwarded statement emails (keep in step with STATEMENT_PLANS in api/email-in.ts). */
export const STATEMENT_PLANS: PlanId[] = ['explorer', 'jetsetter', 'planner'];
/** Plans that can save cash fare (deal) alerts: every plan, with DEAL_ALERT_LIMIT each (fare-alert-plans.sql enforces it). */
export const DEAL_ALERT_PLANS: PlanId[] = ['free', 'traveller', 'explorer', 'jetsetter', 'planner'];
/** Fare deal alerts per plan: one on Free as a taster (it can still lead to a booking), 5 on Traveller, 25 on Explorer, 100 from Jetsetter. Keep in step with fare-alert-plans-v2.sql and api/alerts-check.ts. */
export const DEAL_ALERT_LIMIT: Record<PlanId, number> = { free: 1, traveller: 5, explorer: 25, jetsetter: 100, planner: 100 };
/** Plans that can save points seat alerts. */
export const POINTS_ALERT_PLANS: PlanId[] = ['jetsetter', 'planner'];
/** Plans with any kind of alert (the Alerts page). */
export const ALERT_PLANS: PlanId[] = DEAL_ALERT_PLANS;
export const alertPlans = (kind: 'points' | 'cash'): PlanId[] => (kind === 'points' ? POINTS_ALERT_PLANS : DEAL_ALERT_PLANS);
/** Alerts one person can keep, both kinds together (plan-reshuffle.sql says the same). */
export const MAX_ALERTS = 100;

/**
 * Things that cost us per use (a paid API call). Each plan gets some free every month (UTC); past that each one
 * uses Travel credits, and with none left the app falls back (type the flight in, recent prices). Counted by
 * usage_allow() in usage-allowance.sql, which api/flight-lookup.ts and api/flight-search.ts call with these numbers.
 * Keep the pricing page rows (COMPARE) in step.
 */
/**
 * flight_watch = live travel-day updates for one flight (about 8 paid status checks), counted once per person per flight.
 * voice = one voice clip turned into text by a speech model (api/transcribe.ts, up to 2 minutes; a 15-second
 * question costs us about 0.08 cents). With none left the mic falls back to the browser's free dictation.
 */
export type MeteredUse = 'flight_lookup' | 'flight_search' | 'flight_watch' | 'voice';
export const MONTHLY_ALLOWANCE: Record<MeteredUse, Record<PlanId, number>> = {
  flight_lookup: { free: 20, traveller: 50, explorer: 100, jetsetter: 300, planner: 300 },
  flight_search: { free: 30, traveller: 100, explorer: 300, jetsetter: 1000, planner: 1000 },
  flight_watch: { free: 0, traveller: 0, explorer: 10, jetsetter: 30, planner: 100 },
  voice: { free: 100, traveller: 300, explorer: 600, jetsetter: 1500, planner: 1500 },
};
/** Travel credits one use costs past the allowance (1 credit = 1/100 of a cent; about twice what the call costs us). */
export const USE_CREDITS: Record<MeteredUse, number> = { flight_lookup: 50, flight_search: 40, flight_watch: 150, voice: 20 };
export const allowanceFor = (use: MeteredUse, plan: string | null | undefined) =>
  MONTHLY_ALLOWANCE[use][(plan && plan in MONTHLY_ALLOWANCE[use] ? plan : 'free') as PlanId];

/**
 * Plans with live travel-day updates (gate, delay, landing). Free and Traveller get the check-in and leave-now reminders only,
 * and never spends its Travel credits on them (api/flight-watch.ts).
 */
export const LIVE_FLIGHT_DAY_PLANS: PlanId[] = ['explorer', 'jetsetter', 'planner'];
/** Plans that can print a trip or save it as a PDF (the print page shows a preview and an upgrade card otherwise). */
export const PRINT_PLANS: PlanId[] = ['traveller', 'explorer', 'jetsetter', 'planner'];
/** Plans whose upcoming trips get a daily Trip check with 🔔 and email alerts (api/trip-check-alerts.ts). */
export const TRIP_CHECK_ALERT_PLANS: PlanId[] = ['explorer', 'jetsetter', 'planner'];
/** Plans with the points watch: transfer bonus, card offer and points expiry alerts (api/points-watch.ts). */
export const POINTS_WATCH_PLANS: PlanId[] = ['jetsetter', 'planner'];
/** Plans whose flight searches skip our result cache and always ask for live prices (api/flight-search.ts). */
export const LIVE_FLIGHT_PLANS: PlanId[] = ['traveller', 'explorer', 'jetsetter', 'planner'];
/** Plans whose support tickets go first in Admin → Support (marked Priority). */
export const PRIORITY_SUPPORT_PLANS: PlanId[] = ['jetsetter', 'planner'];
/** File space per trip, by the trip owner's plan, in MB (trip-storage-limits.sql). */
export const STORAGE_MB: Record<PlanId, number> = { free: 50, traveller: 250, explorer: 1024, jetsetter: 2048, planner: 5120 };
export const formatMb = (mb: number) => (mb >= 1024 ? `${+(mb / 1024).toFixed(1)} GB` : `${Math.max(0.1, +mb.toFixed(1))} MB`);
/**
 * How many people can be on one trip (you included), by the best plan among the people planning it. null = no limit.
 * Keep in step with trip_people_cap in trip-people-cap.sql. Joining someone's trip is free on every plan.
 */
export const PEOPLE_CAP: Record<PlanId, number | null> = { free: 1, traveller: 10, explorer: 20, jetsetter: 50, planner: null };
/** Schools, clubs and big organisers who need more than 50 people get in touch (Mark, 2026-12-17). */
export const BIG_GROUP_LINE = 'Planning for a school, club or a group bigger than 50? Get in touch.';
export const canInviteOnPlan = (plan: PlanId | undefined | null) => !!plan && INVITE_PLANS.includes(plan);

export function planById(id: PlanId): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

/** Trips a user owns count against their plan; trips they were invited to do not. */
export function canCreateTrip(plan: PlanId, ownedTripCount: number): boolean {
  const limit = planById(plan).tripLimit;
  return limit === null || ownedTripCount < limit;
}

/**
 * The ⓘ explanation for a plan card line (/pricing, /pro, Plan & billing), keyed by the line's exact words
 * ("Soon: …" lines without the "Soon: "). Card lines stay short enough for one line; anything that needs more
 * words goes here. Keep it to what the code does today.
 */
const n = (v: number) => v.toLocaleString('en-US');
const A = MONTHLY_ALLOWANCE;
export const FEATURE_HINTS: Record<string, string> = {
  'Up to 3 trips': 'Trips you own, past ones included. Trips you were invited to and archived trips never count.',
  'Route builder': 'Pick the towns, nights in each and how you get between them on a map, or let AI suggest a route. Then make it a trip.',
  'Trip check on the trip': 'Finds nights with no stay, gaps between towns and clashes when you open a trip. Explorer and up also get alerts.',
  'Deals and booking links': 'Flight deals, hotel prices and tickets, with links to book. Always free.',
  "Join friends' trips": 'Joining a trip is free on every plan. Inviting people needs a paid plan.',
  'AI planner and Ask AI': 'Draft a whole trip, ask travel questions and let the trip assistant fix plans. Runs on Travel credits on every plan.',
  'Flight and hotel search': `Flight prices may be a few hours old (up to 24 h). ${n(A.flight_search.free)} live searches and ${n(A.flight_lookup.free)} flight number lookups a month.`,
  '1 fare alert': 'Watch a route or region with your own price cap. Cheap cash fares land in your 🔔 and by email.',
  'Price watch on bookings': 'Every booked flight, and every stay you can still cancel for free, is checked daily. A lower price lands in your 🔔.',
  'Travel-day reminders': 'A check-in reminder a day before and a nudge when it’s time to leave. Live gate and delay updates come with Explorer.',
  'Trip check alerts': 'Every day we check your upcoming trips and tell you when a night has no stay, there’s no way between two towns, plans clash or a to-do is overdue.',
  'Live flight-day updates': `Gate changes, delays and landing, checked through the day: ${n(A.flight_watch.explorer)} flights a month, then ${USE_CREDITS.flight_watch} Travel credits a flight.`,
  'Print or save as PDF': 'A clean printout of the trip: key details, emergency page, day by day and ticket photos.',
  '5 fare alerts': 'Watch routes or regions with your own price cap. Cheap cash fares land in your 🔔 and by email.',
  '100 fare alerts': 'Watch up to 100 routes or regions with your own price caps.',
  'Transfer bonus alerts': 'When Chase, Amex, Capital One, Citi or Bilt adds a transfer bonus to an airline or hotel, you hear about it, for the points your cards earn.',
  'Card offer alerts': 'When the sign-up bonus on a card you don’t have goes up, you hear about it.',
  'Points expiry reminders': 'Add expiry dates to balances in your Wallet and we remind you 90 and 30 days before they go.',
  'Wallet: cards and status': 'Type in your cards, points, miles and status. Explorer updates balances from statement emails.',
  'Up to 10 people a trip': 'Invite people to plan with you: up to 10 on a trip, you included. One paid planner covers the whole group.',
  'Group polls': 'Put options side by side, everyone votes and a planner picks.',
  'Split costs, settle up': 'Each person’s share, who paid and who owes whom, guests included.',
  'Travel documents': 'Passport expiry, Known Traveler and member numbers. Text only, encrypted, private to you.',
  'Live flight prices': `Fresh prices on every search: ${n(A.flight_search.traveller)} a month, ${n(A.flight_lookup.traveller)} flight number lookups. Past that, ${USE_CREDITS.flight_search} credits a search.`,
  'Up to 20 people a trip': 'You included. Set by the best plan among the trip’s planners.',
  'Up to 50 people a trip': 'You included. Planning for a school, club or bigger group? Get in touch.',
  'Email bookings in': 'Forward flight, hotel and ticket emails to your trip and AI lines them up for you to add. A few credits per email.',
  'AI reads your tickets': 'Upload a PDF or photo of a ticket or confirmation and AI finds the plans in it. A few credits per file.',
  'Wallet from statements': 'Forward statement emails and your points, miles and status update themselves.',
  'Points deals and tools': 'Points deals for flights and hotels, plus points value and transfer calculators.',
  'Most flight searches': `${n(A.flight_search.jetsetter)} live flight searches and ${n(A.flight_lookup.jetsetter)} flight number lookups a month.`,
  'offline trips': 'Your trips on your phone without signal.',
  'points seat alerts': 'Watch award seats by route, cabin and program. You can save alerts now; sending starts when live award seat data is on.',
};
