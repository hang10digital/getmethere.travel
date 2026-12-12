import type { Href } from 'expo-router';

import { useKnownCities } from '@/hooks/use-cities';
import { cityKeyOf } from '@/lib/discover';
import type { ItineraryItem } from '@/lib/types';

import { cityHref, hasPlacePage, itemPlaceHref } from './place-card';

/**
 * Where a trip item's ⓘ goes: the lounge's page, the place's own page (every hotel and activity has
 * one), or else the city's page when Explore has that city. Null when there is nothing to show.
 */
export function useInfoHref(item: ItineraryItem): Href | null {
  const where = item.category === 'travel' ? item.details.to : item.details.location;
  const key = cityKeyOf(where);
  const known = useKnownCities(key && !item.details.loungeId && !hasPlacePage(item) ? [key] : []);
  if (item.details.loungeId) return `/lounges/${item.details.loungeId}`;
  if (hasPlacePage(item)) return itemPlaceHref(item);
  return key && known.has(key) ? cityHref({ key }) : null;
}
