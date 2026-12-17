/**
 * How long anything people type can be. The database enforces the same numbers
 * (supabase/migrations/20261212210000_text_limits.sql), so keep the two in step:
 * raising a number here alone makes saves fail; lowering it here alone is harmless.
 */
export const LIMITS = {
  // Profile
  name: 60,
  firstName: 30,
  lastName: 29, // first + space + last fits name (60)
  instagram: 30,
  homeCity: 80,
  bio: 200,
  dream: 60,
  // Trips and their plans
  tripTitle: 120,
  itemTitle: 160,
  itemPlace: 160, // where, from, to, airline
  itemNotes: 500,
  confirmation: 60,
  flightNumber: 12,
  fileName: 200,
  chat: 2000,
  // Tips and lists
  tip: 1000,
  /** Traveller Q&A (traveller-qa.sql; also QA_LIMITS in qa-rules.ts, which the server uses). */
  qaQuestion: 300,
  qaAnswer: 800,
  listTitle: 120,
  listIntro: 2000,
  listNote: 500,
  // Help & support
  supportSubject: 120,
  supportMessage: 4000,
  // Reports (friend-messages.sql: content_reports.note)
  reportNote: 500,
  // Friends and admin
  email: 254,
  adminReason: 500,
} as const;

/** Cut a typed value to its limit, e.g. text that came in from somewhere other than an input. */
export const clip = (value: string, max: number) => (value.length > max ? value.slice(0, max) : value);

/** A file name cut to the limit with its extension kept ("Boarding pa….pdf"). */
export function clipFileName(name: string, max: number = LIMITS.fileName) {
  if (name.length <= max) return name;
  const dot = name.lastIndexOf('.');
  const ext = dot > 0 && name.length - dot <= 8 ? name.slice(dot) : '';
  return name.slice(0, max - ext.length - 1) + '…' + ext;
}

/** Counters stay hidden until someone is close to the limit, so forms stay quiet. */
export const nearLimit = (length: number, max: number) => length >= Math.floor(max * 0.8);

/**
 * "Slow down" limits against bots and spam (supabase/migrations/20261217110000_slow_down_limits.sql enforces
 * them; the database refuses with a plain-English message the app shows as it is). Free is tighter; paid is laxer.
 */
export const SLOW_DOWN = {
  free: { savesPerDay: 300, savesTotal: 5000, plansPerTrip: 300, votesPerDay: 200, invitesPerDay: 50 },
  paid: { savesPerDay: 1000, savesTotal: 25000, plansPerTrip: 1000, votesPerDay: 600, invitesPerDay: 150 },
} as const;

/**
 * Live flight searches (the ones that cost us a paid lookup; results served from our cache don't count).
 * supabase/migrations/20261221100000_flight_search_cache.sql counts them; api/flight-search.ts passes these in.
 */
export const FLIGHT_SEARCH_LIMITS = {
  free: { perHour: 20, perDay: 60 },
  paid: { perHour: 60, perDay: 300 },
} as const;

/**
 * Flight number lookups in the Add to your trip form (api/flight-lookup.ts, paid per call; stored answers are
 * free). Counted by flight_search_allow, so live searches and lookups share one counter for the account.
 */
export const FLIGHT_LOOKUP_LIMITS = { perHour: 30, perDay: 100 } as const;

/**
 * Messages between travel friends (friend-messages.sql enforces these; each message is up to LIMITS.chat).
 * Reports are capped at 20 a day; 3 different people reporting an account in 30 days pauses its messaging.
 */
export const DM_LIMITS = { perMinute: 20, perDay: { free: 300, paid: 1000 }, reportsPerDay: 20, pauseAfterReporters: 3 } as const;
