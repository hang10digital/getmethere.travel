import { daysBetween, formatDay } from './dates';
import type { ItineraryItem } from './types';

/**
 * The essentials of an item that every itinerary view shows without tapping:
 * when it happens, and a few type-specific facts (flight + route, nights, place, booked).
 */

/** Nights in a stay, or 0 if it has no check-out day. */
export function stayNights(item: ItineraryItem): number {
  if (item.category !== 'stay' || !item.day || !item.details.endDay) return 0;
  return Math.max(0, daysBetween(item.day, item.details.endDay).length - 1);
}

/** When it happens, e.g. "11:40 → 15:25", "Check in 15:00", "09:00". Empty if there's no time. */
export function itemWhen(item: ItineraryItem): string {
  const d = item.details;
  if (item.category === 'travel') return [item.time, d.endTime].filter(Boolean).join(' → ');
  if (item.category === 'stay') return item.time ? `Check in ${item.time}` : item.day ? 'Check in' : '';
  return item.time ?? '';
}

/** Short type-specific facts, in order of importance. */
export function itemFacts(item: ItineraryItem, opts: { place?: boolean; booked?: boolean } = {}): string[] {
  const { place = true, booked = true } = opts;
  const d = item.details;
  const facts: string[] = [];
  if (item.category === 'travel') {
    const flight = [d.airline, d.flightNumber].filter(Boolean).join(' ');
    if (flight) facts.push(flight);
    if (place && (d.from || d.to)) facts.push([d.from, d.to].filter(Boolean).join(' → '));
    if (d.endDay && d.endDay !== item.day) facts.push(`arrives ${formatDay(d.endDay)}`);
  } else if (item.category === 'stay') {
    const n = stayNights(item);
    if (n) facts.push(`${n} ${n === 1 ? 'night' : 'nights'}`);
    if (d.endDay) facts.push(`out ${formatDay(d.endDay)}`);
    if (place && d.location) facts.push(d.location);
  } else {
    if (place && d.location) facts.push(d.location);
    if (d.endDay && d.endDay !== item.day) facts.push(`until ${formatDay(d.endDay)}`);
  }
  if (booked && d.confirmation) facts.push('✓ Booked');
  return facts;
}

/** A stay's later nights and its check-out, shown on the days after check-in. */
export type StayMarker = { item: ItineraryItem; kind: 'night'; night: number; total: number } | { item: ItineraryItem; kind: 'checkout' };

/**
 * What multi-night stays add to a day: check-outs (shown first, it's the morning) and nights 2..N
 * (shown last, it's where you sleep). The check-in day shows the stay's own card, which is night 1.
 */
export function stayMarkers(items: ItineraryItem[], day: string): { checkouts: StayMarker[]; nights: StayMarker[] } {
  const checkouts: StayMarker[] = [];
  const nights: StayMarker[] = [];
  for (const item of items) {
    if (item.category !== 'stay' || !item.day || !item.details.endDay || item.day >= day) continue;
    const end = item.details.endDay;
    if (day === end) checkouts.push({ item, kind: 'checkout' });
    else if (day < end) {
      const total = stayNights(item);
      nights.push({ item, kind: 'night', night: daysBetween(item.day, day).length, total });
    }
  }
  return { checkouts, nights };
}
