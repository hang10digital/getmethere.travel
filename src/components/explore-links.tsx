import type { Href } from 'expo-router';

import { useKnownCities } from '@/hooks/use-cities';
import { cityKeyOf, citySlug } from '@/lib/discover';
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
  if (!key || !known.has(key)) return null;
  // A loose idea ("Dinner in Old Town") goes to the city's ideas, next to the places people picked there.
  if (item.category === 'activity') return { pathname: '/places/[city]/things-to-do', params: { city: citySlug(key), view: 'ideas' } };
  return cityHref({ key });
}
