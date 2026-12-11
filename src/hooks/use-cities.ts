import { useMemo } from 'react';

import { loadPublicTrips } from '@/lib/api';
import { buildCities } from '@/lib/discover';
import { selectPublicTrips, useStore, type State } from '@/lib/store';

import { useLoad } from './use-load';

const selectAllItems = (s: State) => s.items;

/** Every city and place found in public trips. Loads public trips if they aren't cached yet. */
export function useCities() {
  const trips = useStore(selectPublicTrips);
  const items = useStore(selectAllItems);
  const { loading, error } = useLoad(loadPublicTrips, 'public');
  const cities = useMemo(() => {
    const ids = new Set(trips.map((t) => t.id));
    return buildCities(trips, items.filter((i) => ids.has(i.tripId)));
  }, [trips, items]);
  return { cities, loading, error };
}
