import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { airlineCode, airlineLogoUrl } from '@/lib/airlines';
import { subtypeOf } from '@/lib/item-types';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

/** "Other" journeys guessed from their title, so an Uber gets a taxi rather than a compass. */
const OTHER_TRAVEL: [RegExp, string, string][] = [
  [/\b(uber|lyft|taxi|cab|rideshare|ride share|grab|bolt|transfer|shuttle|car service)\b/i, '🚕', 'Ride'],
  [/\b(metro|subway|tube|underground|tram|light rail|trolley|streetcar)\b/i, '🚇', 'Metro'],
  [/\b(walk|walking|on foot)\b/i, '🚶', 'Walk'],
  [/\b(bike|cycle|cycling|e-?bike|scooter)\b/i, '🚲', 'Bike'],
  [/\b(boat|water taxi|cruise)\b/i, '⛴️', 'Boat'],
  [/\b(helicopter|seaplane)\b/i, '🚁', 'Helicopter'],
  [/\b(drive|road trip|car)\b/i, '🚗', 'Drive'],
];

const otherTravel = (item: ItineraryItem) =>
  item.category === 'travel' && (!item.subtype || item.subtype === 'other') ? OTHER_TRAVEL.find(([re]) => re.test(item.title)) : undefined;

/** A journey's type label, "Ride" for an Uber filed under Other; null when the type's own label fits. */
export const otherTravelLabel = (item: ItineraryItem): string | null => otherTravel(item)?.[2] ?? null;

/** The emoji for an item's type (travel "other" guessed from its title). */
export function itemEmoji(item: ItineraryItem): string {
  const hit = otherTravel(item);
  if (hit) return hit[1];
  return subtypeOf(item.category, item.subtype).icon;
}

/** An item's icon: the airline's logo for flights, otherwise its type's emoji. */
export function ItemIcon({ item, size = 22 }: { item: ItineraryItem; size?: number }) {
  const code = airlineCode(item);
  const [failed, setFailed] = useState<string | null>(null);
  if (code && failed !== code) {
    return (
      <View style={[styles.logo, { width: size * 1.45, height: size * 1.45, borderRadius: size }]}>
        <Image
          source={{ uri: airlineLogoUrl(code) }}
          style={{ width: size * 1.15, height: size * 1.15 }}
          contentFit="contain"
          accessibilityLabel={item.details.airline ?? code}
          onError={() => setFailed(code)}
        />
      </View>
    );
  }
  return <ThemedText style={{ fontSize: size, lineHeight: size * 1.3 }}>{itemEmoji(item)}</ThemedText>;
}

const styles = StyleSheet.create({
  logo: { backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
