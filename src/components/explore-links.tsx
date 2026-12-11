import { Link } from 'expo-router';
import { View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useCitiesOnce } from '@/hooks/use-cities';
import { cityKeyOf, placeId } from '@/lib/discover';
import type { ItineraryItem } from '@/lib/types';

import { cityHref, placeHref } from './place-card';
import { ThemedText } from './themed-text';

/**
 * Quiet links from a trip item to Explore: the place's own page when other travellers have it in their
 * trips, and the city's page ("Things to do in Sydney"). Shows nothing when Explore has neither.
 */
export function ExploreLinks({ item }: { item: ItineraryItem }) {
  const cities = useCitiesOnce();
  const where = item.category === 'travel' ? item.details.to : item.details.location;
  const key = cityKeyOf(where);
  if (!key) return null;
  const id = placeId(item.title);
  // The place can be listed under the city itself or as a day trip from another city.
  const place = cities.flatMap((c) => [...c.places, ...c.dayTrips]).find((p) => p.key === id && (p.cityKey === key || cityKeyOf(p.location) === key));
  const city = cities.find((c) => c.key === (place?.cityKey ?? key));
  const others = place ? place.trips.filter((t) => t.id !== item.tripId).length : 0;
  if (!city && !place) return null;

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
      {place && others > 0 ? (
        <Link href={placeHref(place)}>
          <ThemedText type="small" style={{ color: Accent }}>
            In {others} other {others === 1 ? 'trip' : 'trips'}: tips and photos →
          </ThemedText>
        </Link>
      ) : null}
      {city ? (
        <Link href={cityHref(city)}>
          <ThemedText type="small" style={{ color: Accent }}>
            Things to do in {city.name} →
          </ThemedText>
        </Link>
      ) : null}
    </View>
  );
}
