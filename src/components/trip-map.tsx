import { View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { tripStops } from '@/lib/trip-route';

import { MapPlans, type TripMapProps } from './map-plans';
import { ThemedText } from './themed-text';

/** The trip map is web-only for now; the phone apps get a native map later. Lists the route and the plans instead. */
export function TripMap(props: TripMapProps) {
  const stops = tripStops(props.items);
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText themeColor="textSecondary">
        {stops.length ? stops.map((s, i) => `${i + 1}. ${s.name}`).join('  →  ') : 'Add places to see your route.'}
      </ThemedText>
      <MapPlans {...props} />
    </View>
  );
}
