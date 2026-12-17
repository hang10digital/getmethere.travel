import { daysBetween } from './dates';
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
