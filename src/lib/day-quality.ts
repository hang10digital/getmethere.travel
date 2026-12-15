import { planKind } from './plan-kind';
import type { ItineraryItem } from './types';

/**
 * Whether one day of a trip is good enough to show other people as a sample day. A day someone threw
 * together while dreaming up a trip shouldn't read like a day someone actually had, so it must hold
 * together on its own:
 * - at least 3 stops;
 * - at least half of them with a time, and the times don't clash (two stops at the same time, or one
 *   starting before the last one ends);
 * - at least half of them real places (not loose ideas like "Somewhere for lunch").
 *
 * Whether the day actually happened, who made it and how people rate it are checked where the days are
 * listed (search_days in day-quality.sql), since those change after the day is indexed.
 */
export const MIN_DAY_STOPS = 3;

export function dayHoldsTogether(items: ItineraryItem[], cityName: string): boolean {
  if (items.length < MIN_DAY_STOPS) return false;
  const timed = items.filter((i) => /^\d{2}:\d{2}/.test(i.time ?? '')).sort((a, b) => a.time!.localeCompare(b.time!));
  if (timed.length * 2 < items.length) return false;
  for (let n = 1; n < timed.length; n++) {
    const prev = timed[n - 1];
    const start = timed[n].time!.slice(0, 5);
    if (start === prev.time!.slice(0, 5)) return false;
    const prevEnd = prev.details.endTime?.slice(0, 5);
    if (prevEnd && prevEnd > prev.time!.slice(0, 5) && start < prevEnd) return false;
  }
  const real = items.filter((i) => planKind(i, cityName).kind !== 'idea').length;
  return real * 2 >= items.length;
}
