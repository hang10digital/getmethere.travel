import { tripStops } from '@/lib/trip-route';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

/** The trip map is web-only for now; the phone apps get a native map later. Lists the route instead. */
export function TripMap({ items }: { items: ItineraryItem[]; onOpen: (item: ItineraryItem) => void }) {
  const stops = tripStops(items);
  return (
    <ThemedText themeColor="textSecondary">
      {stops.length ? stops.map((s, i) => `${i + 1}. ${s.name}`).join('  →  ') : 'Add places to see your route.'}
    </ThemedText>
  );
}
