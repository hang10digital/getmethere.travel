/**
 * Price watch on booked trips: the rules, shared by the daily checker (api/price-watch.ts) and the opened plan
 * (components/price-watch.tsx). Pure, so tests and the server bundle can use it.
 *
 * What's watched: a booked flight or stay (confirmation number or ✓ Booked) that is still ahead and has a price.
 * Stays only while they can still be cancelled for free (details.freeCancelUntil, or details.refundable), since
 * a cheaper rate is only worth knowing if you can rebook. Flights are compared with the cheapest fare that day
 * on the same airline, no more stops, from cached fares travellers found (Aviasales Data API, free). Hotels with
 * Stay22's live rates for the same hotel and dates (free with our affiliate key).
 *
 * A drop is worth a 🔔 when it is 5% or more and at least 10 (dollars, euros...) below what was paid, and again
 * only when it falls another 5% below the price we last told them.
 */
import type { ItemDetails, ItineraryItem, PlanId } from './types';

export type WatchKind = 'flight' | 'stay';

/**
 * Plans that watch every booking. Free and Traveller watch none (Mark, 2026-12-17: price watch is an Explorer feature; the opened
 * plan says what Traveller would do). Keep in step with api/price-watch.ts.
 */
export const WATCH_ALL_PLANS: PlanId[] = ['explorer', 'jetsetter', 'planner'];
export const FREE_WATCH_LIMIT: number = 0;

/** How far ahead we watch (the fare feed has little beyond this). */
export const WATCH_DAYS_AHEAD = 330;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const isBookedPlan = (d: Pick<ItemDetails, 'confirmation' | 'hasConfirmation' | 'booked'>) => !!d.confirmation?.trim() || !!d.hasConfirmation || !!d.booked;

/** A stay that can still be cancelled for free today. */
export function freeToCancel(d: ItemDetails, today: string): boolean {
  if (d.nonRefundable) return false;
  if (d.freeCancelUntil && DAY.test(d.freeCancelUntil)) return d.freeCancelUntil >= today;
  return !!d.refundable;
}

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** What kind of watch a plan gets, or why it gets none (a short line for the opened plan). */
export function watchStatus(
  item: Pick<ItineraryItem, 'category' | 'subtype' | 'day' | 'details'>,
  hasPrice: boolean,
  today: string,
): { kind: WatchKind } | { kind: null; why: string; hint?: 'price' | 'booked' | 'cancel' } | null {
  const isFlight = item.category === 'travel' && item.subtype === 'flight';
  const isStay = item.category === 'stay';
  if (!isFlight && !isStay) return null;
  const d = item.details ?? {};
  if (!item.day || d.idea || d.flightTbd) return null;
  if (item.day <= today) return null;
  if (item.day > addDays(today, WATCH_DAYS_AHEAD)) return { kind: null, why: 'We start watching prices within 11 months of the trip.' };
  if (!isBookedPlan(d)) return { kind: null, why: 'Mark it booked to watch for a lower price.', hint: 'booked' };
  if (!hasPrice) return { kind: null, why: 'Add what you paid and we’ll watch for a lower price.', hint: 'price' };
  if (isStay && !freeToCancel(d, today)) {
    if (d.nonRefundable) return { kind: null, why: 'Non-refundable, so we don’t watch its price.' };
    if (d.freeCancelUntil) return { kind: null, why: 'Free cancellation has ended, so we stopped watching.' };
    return { kind: null, why: 'Add the free cancellation date and we’ll watch for a lower rate.', hint: 'cancel' };
  }
  return { kind: isFlight ? 'flight' : 'stay' };
}

/** IATA codes at each end of a flight plan (first take-off, last landing), when known. */
export function flightCodes(d: ItemDetails): { from?: string; to?: string } {
  const legs = d.legs ?? [];
  const code = (s?: string) => (s && /^[A-Za-z]{3}$/.test(s.trim()) ? s.trim().toUpperCase() : undefined);
  const inText = (s?: string) => code(s?.match(/\(([A-Za-z]{3})\)/)?.[1]);
  return {
    from: code(legs[0]?.fromCode) ?? code(d.fromCode) ?? inText(d.from),
    to: code(legs[legs.length - 1]?.toCode) ?? code(d.toCode) ?? inText(d.to),
  };
}

/** The airline's 2-character code from a flight number ("AS 123", "BA0283"), when it has one. */
export function airlineCode(d: ItemDetails): string | undefined {
  const num = d.flightNumber ?? d.legs?.[0]?.flightNumber ?? '';
  const m = num.trim().toUpperCase().match(/^([A-Z0-9]{2})\s?\d{1,4}[A-Z]?$/);
  return m && /[A-Z]/.test(m[1]) ? m[1] : undefined;
}

/** Stops on a flight plan: one fewer than its legs. */
export const flightStops = (d: ItemDetails) => Math.max(0, (d.legs?.length ?? 1) - 1);

/** What one person paid for a flight: prices saved for the whole party are split by the people on it. */
export const paidPerPerson = (amount: number, perPerson: boolean, travellers: number) =>
  Math.round((perPerson ? amount : amount / Math.max(1, travellers)) * 100) / 100;

/** What the whole stay cost (a price saved per person is for each of them). */
export const stayPaid = (amount: number, perPerson: boolean, travellers: number) => (perPerson ? amount * Math.max(1, travellers) : amount);

/** Low enough to tell them: 5%+ and at least 10 below what they paid. */
export const isDrop = (paid: number, now: number) => now > 0 && now <= paid * 0.95 && paid - now >= 10;

/** Worth a new 🔔: the first drop, or 5% below the price we last told them. */
export const worthTelling = (now: number, notified: number | null | undefined) => notified == null || now <= notified * 0.95;

/** A fare from the feed, as far as the checker needs it. */
export type FeedFare = { airline: string; stops: number; price: number; link: string; departDay: string; flightNumber?: string };

/**
 * The fare to compare with: same day, same airline when we know it, no more stops than the booking.
 * The cheapest of those, or null when none fit.
 */
export function comparableFare(fares: FeedFare[], want: { day: string; airline?: string; stops: number }): FeedFare | null {
  const fit = fares.filter((f) => f.departDay === want.day && f.stops <= want.stops && (!want.airline || f.airline.toUpperCase() === want.airline) && f.price > 0);
  fit.sort((a, b) => a.price - b.price);
  return fit[0] ?? null;
}

const STOP_WORDS = new Set(['the', 'hotel', 'hotels', 'resort', 'and', 'by', 'a', 'an', 'at', 'of', 'inn', 'suites', 'spa', '&']);
const words = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w));

/**
 * How sure we are two hotel names are the same hotel, 0..1: shared words over the longer name, or 1 when every
 * word of the shorter name is in the longer one ("Memmo Alfama" and "Memmo Alfama - Design Hotels"). So
 * "Hilton San Diego Bayfront" is not "Hilton Garden Inn San Diego".
 */
export function nameMatch(a: string, b: string): number {
  const x = new Set(words(a));
  const y = new Set(words(b));
  if (!x.size || !y.size) return 0;
  let shared = 0;
  for (const w of x) if (y.has(w)) shared++;
  if (shared === Math.min(x.size, y.size) && shared >= 2) return 0.9 + (0.1 * shared) / Math.max(x.size, y.size);
  return shared / Math.max(x.size, y.size);
}

/** The one hotel in a list that is this stay, when one clearly is (0.8+ match, best wins). */
export function sameHotel<T extends { name: string }>(name: string, hotels: T[]): T | null {
  let best: T | null = null;
  let score = 0;
  for (const h of hotels) {
    const s = nameMatch(name, h.name);
    if (s > score) {
      best = h;
      score = s;
    }
  }
  return score >= 0.8 ? best : null;
}

const money = (n: number, currency: string) => {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: n >= 100 || Number.isInteger(n) ? 0 : 2 }).format(n);
  } catch {
    return `${currency} ${Math.round(n)}`;
  }
};
export { money as watchMoney };
