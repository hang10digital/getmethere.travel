import { View } from 'react-native';

import { Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import type { RouteMapProps } from './route-map-types';

/** Route maps are web-only for now (like the trip map); the phone apps list the stops instead. */
export function RouteMap({ stops }: RouteMapProps) {
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText themeColor="textSecondary">{stops.map((s, i) => `${i + 1}. ${s.name}`).join('  →  ')}</ThemedText>
    </View>
  );
}
