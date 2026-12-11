import { Link } from 'expo-router';
import { View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useCitiesOnce } from '@/hooks/use-cities';
import { cityKeyOf, placeId } from '@/lib/discover';
import type { ItineraryItem } from '@/lib/types';

import { cityHref, hasPlacePage, itemPlaceHref } from './place-card';
import { ThemedText } from './themed-text';

/**
 * Links from a trip item to its place's own page ("Hotel del Coronado: photos, hours, ratings") and the
 * city's page ("Things to do in Sydney"). Every hotel and activity has a place page; the city link shows
 * only when Explore has that city.
 */
export function ExploreLinks({ item }: { item: ItineraryItem }) {
  const cities = useCitiesOnce();
  if (item.details.loungeId) {
    return (
      <Link href={`/lounges/${item.details.loungeId}`}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          About {item.title.trim()}: hours, who gets in, ratings →
        </ThemedText>
      </Link>
    );
  }
  const where = item.category === 'travel' ? item.details.to : item.details.location;
  const key = cityKeyOf(where);
  const own = hasPlacePage(item);
  if (!key && !own) return null;
  const id = placeId(item.title);
  // The place can be listed under the city itself or as a day trip from another city.
  const place = cities.flatMap((c) => [...c.places, ...c.dayTrips, ...c.stays]).find((p) => p.key === id && (p.cityKey === key || cityKeyOf(p.location) === key));
  const city = cities.find((c) => c.key === (place?.cityKey ?? key));
  const others = place ? place.trips.filter((t) => t.id !== item.tripId).length : 0;
  if (!city && !own) return null;

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three }}>
      {own ? (
        <Link href={itemPlaceHref(item)}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            About {item.title.trim()}
            {others > 0 ? ` · in ${others} other ${others === 1 ? 'trip' : 'trips'}` : ''} →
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
