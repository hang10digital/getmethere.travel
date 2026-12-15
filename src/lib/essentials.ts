import { ideaDateLabel } from './idea-date';
import { daysBetween, formatDay } from './dates';
import { formatDuration, journey, routeLabel, stopsLabel } from './flight-times';
import type { ItineraryItem } from './types';
import { formatTime } from './prefs';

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
  if (item.category === 'travel') return [item.time, d.endTime].filter(Boolean).map(formatTime).join(' → ');
  if (item.category === 'stay') return item.time ? `Check in ${formatTime(item.time)}` : item.day ? 'Check in' : '';
  // Same-day end time: "09:00 → 12:30". A later end day shows as "until ..." in the facts.
  const sameDay = !d.endDay || d.endDay === item.day;
  if (item.time && d.endTime && sameDay) return `${formatTime(item.time)} → ${formatTime(d.endTime)}`;
  if (!item.time && d.endTime && sameDay) return `until ${formatTime(d.endTime)}`;
  return formatTime(item.time);
}

/** Short type-specific facts, in order of importance. */
export function itemFacts(item: ItineraryItem, opts: { place?: boolean; booked?: boolean } = {}): string[] {
  const { place = true, booked = true } = opts;
  const d = item.details;
  const facts: string[] = [];
  // An idea with a date in mind says so first ("For Mon, Apr 5"); it's still only an idea.
  const forDay = item.day ? undefined : ideaDateLabel(item);
  if (forDay) facts.push(`For ${forDay}`);
  if (item.category === 'travel') {
    const j = journey(item);
    const flight = [d.airline, d.flightNumber].filter(Boolean).join(' ');
    if (flight) facts.push(flight);
    // Flights read by airport code ("SAN → MUC"), other travel by place.
    if (place && (d.from || d.to)) facts.push(item.subtype === 'flight' && j ? routeLabel(j) : [d.from, d.to].filter(Boolean).join(' → '));
    if (j?.minutes) facts.push(formatDuration(j.minutes));
    if (j && j.layovers.length) facts.push(stopsLabel(j));
    if (d.endDay && d.endDay !== item.day) facts.push(`arrives ${formatDay(d.endDay)}`);
    if (d.timesTypical && !d.confirmation) facts.push('AI-planned times, check with the operator');
  } else if (item.category === 'stay') {
    const n = stayNights(item);
    if (n) facts.push(`${n} ${n === 1 ? 'night' : 'nights'}`);
    if (d.endDay) facts.push(`out ${formatDay(d.endDay)}${d.endTime ? ` ${formatTime(d.endTime)}` : ''}`);
    if (place && d.location) facts.push(d.location);
  } else if (item.category === 'other' && item.subtype === 'car-rental') {
    if (place && d.location) facts.push(d.dropoff ? `${d.location} → ${d.dropoff}` : d.location);
    if (d.endDay && d.endDay !== item.day) facts.push(`back ${formatDay(d.endDay)}${d.endTime ? ` ${formatTime(d.endTime)}` : ''}`);
  } else {
    if (place && d.location) facts.push(d.location);
    if (d.endDay && d.endDay !== item.day) facts.push(`until ${formatDay(d.endDay)}${d.endTime ? ` ${formatTime(d.endTime)}` : ''}`);
  }
  if (booked && d.confirmation) facts.push('✓ Booked');
  return facts;
}

/**
 * How an item that spans several days shows up on the days after it starts:
 * - stays: "Night 2 of 4" in the evening, "Check out" on the last morning
 * - overnight travel: "Arrives" on the arrival day
 * - multi-day activities and events: "Day 2 of 3", then "Ends" on the last day
 */
export type SpanMarker =
  | { item: ItineraryItem; kind: 'night'; night: number; total: number }
  | { item: ItineraryItem; kind: 'checkout' }
  | { item: ItineraryItem; kind: 'arrive' }
  | { item: ItineraryItem; kind: 'continues'; dayNo: number; total: number }
  | { item: ItineraryItem; kind: 'ends' };

/**
 * What items that started on an earlier day add to `day`. `morning` goes before the day's own items
 * (check-outs, arrivals, events still running), `evening` after them (where you sleep).
 * The start day itself shows the item's own card.
 */
export function spanMarkers(items: ItineraryItem[], day: string): { morning: SpanMarker[]; evening: SpanMarker[] } {
  const morning: SpanMarker[] = [];
  const evening: SpanMarker[] = [];
  for (const item of items) {
    const end = item.details.endDay;
    if (!item.day || !end || item.day >= day || day > end) continue;
    if (item.category === 'stay') {
      if (day === end) morning.push({ item, kind: 'checkout' });
      else evening.push({ item, kind: 'night', night: daysBetween(item.day, day).length, total: stayNights(item) });
    } else if (item.category === 'travel') {
      if (day === end) morning.push({ item, kind: 'arrive' });
    } else if (day === end) {
      morning.push({ item, kind: 'ends' });
    } else {
      morning.push({ item, kind: 'continues', dayNo: daysBetween(item.day, day).length, total: daysBetween(item.day, end).length });
    }
  }
  const at = (m: SpanMarker) => (m.kind === 'arrive' || m.kind === 'ends' || m.kind === 'checkout' ? formatTime(m.item.details.endTime) : '');
  morning.sort((a, b) => at(a).localeCompare(at(b)));
  return { morning, evening };
}
