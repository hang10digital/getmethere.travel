import { timeOf } from './dates';
import type { ItineraryItem } from './types';

/** Sort key (HH:MM) so items within a day appear in time order. Untimed activities sort last. */
export function itemTime(item: Pick<ItineraryItem, 'details'>): string {
  const d = item.details;
  if (d.kind === 'flight' || d.kind === 'transport') return timeOf(d.departAt);
  if (d.kind === 'activity') return d.startsAt ?? '99:99';
  return '15:00'; // hotel check-in
}
