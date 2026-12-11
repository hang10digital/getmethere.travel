import { itemTime } from './item-types';
import type { ItineraryItem } from './types';

/** A place the trip passes through, in order. `via` is how you got there (e.g. "flight"), if known. */
export type Stop = { name: string; day: string; via?: string; items: ItineraryItem[] };

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The trip as a route: every dated item's place in time order (travel adds its from and to),
 * with repeats in a row merged into one stop.
 */
export function tripStops(items: ItineraryItem[]): Stop[] {
  const dated = items
    .filter((i) => i.day)
    .sort((a, b) => `${a.day}${itemTime(a)}`.localeCompare(`${b.day}${itemTime(b)}`));
  const stops: Stop[] = [];
  const visit = (name: string | undefined, item: ItineraryItem, via?: string) => {
    if (!name?.trim()) return;
    const last = stops[stops.length - 1];
    if (last && same(last.name, name)) {
      if (!last.items.includes(item)) last.items.push(item);
      return;
    }
    stops.push({ name: name.trim(), day: item.day!, via, items: [item] });
  };
  for (const item of dated) {
    if (item.category === 'travel') {
      visit(item.details.from, item);
      visit(item.details.to, item, item.subtype);
    } else {
      visit(item.details.location, item);
    }
  }
  return stops;
}
