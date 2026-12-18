import type { ItineraryItem } from './types';

/**
 * The first run of nights with nowhere to sleep yet, as a stay's check-in and check-out (Mark, 2026-12-18:
 * a hotel found for Tokyo went on as one night on whatever day the sheet opened on). `days` are the trip's
 * days in order; the last one is the day you leave, so it has no night. Only nights from `from` to `to`
 * (both days, inclusive of the check-out day) count, so a town's stretch can be asked about on its own.
 * Null when every night in that range already has a stay.
 */
export function openNights(items: ItineraryItem[], days: string[], range?: { from?: string; to?: string }): { day: string; endDay: string } | null {
  if (days.length < 2) return null;
  const from = range?.from ?? days[0];
  const to = range?.to ?? days[days.length - 1];
  const covered = (night: string) =>
    items.some(
      (i) =>
        !!i.day &&
        i.day <= night &&
        // A stay's nights, or an overnight flight or train (you sleep on board).
        ((i.category === 'stay' && night < (i.details.endDay && i.details.endDay > i.day ? i.details.endDay : addDays(i.day, 1))) ||
          (i.category === 'travel' && !!i.details.endDay && night < i.details.endDay)),
    );
  // Nights: every day in range that has a next day in the range (you check out on the next one).
  const nights = days.filter((d, n) => n < days.length - 1 && d >= from && days[n + 1] <= to);
  const start = nights.findIndex((d) => !covered(d));
  if (start < 0) return null;
  let end = start;
  while (end + 1 < nights.length && !covered(nights[end + 1])) end++;
  return { day: nights[start], endDay: addDays(nights[end], 1) };
}

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
