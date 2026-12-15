import { Image } from '@/components/image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { airlineCode, airlineLogoUrl } from '@/lib/airlines';
import { subtypeOf } from '@/lib/item-types';
import { kindOf } from '@/lib/thing-kinds';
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

/**
 * What a sight really is, for activities filed under the catch-all Tour or Other types: Balboa Park is a
 * park and the San Diego Zoo a zoo, not tours. Read from the name with the See & do kinds
 * (src/lib/thing-kinds.ts); a plan that fits none keeps its own type.
 */
const SIGHT_KINDS: Record<string, [string, string]> = {
  parks: ['🌳', 'Park'],
  animals: ['🦁', 'Zoo & aquarium'],
  museums: ['🏛️', 'Museum'],
  landmarks: ['🏰', 'Landmark'],
  beaches: ['🏖️', 'Beach'],
  hikes: ['🥾', 'Walk & hike'],
  views: ['🌅', 'Viewpoint'],
  theme: ['🎢', 'Theme park'],
  water: ['🛶', 'On the water'],
  shows: ['🎭', 'Show & sport'],
  shopping: ['🛍️', 'Shopping'],
  neighbourhoods: ['🏘️', 'Neighbourhood'],
};

const sightKind = (item: ItineraryItem): [string, string] | undefined => {
  if (item.category !== 'activity' || (item.subtype !== 'tour' && item.subtype !== 'other')) return undefined;
  // A real tour ("Walking tour of the Gaslamp", "Harbor cruise") stays a tour.
  if (item.subtype === 'tour' && /\b(tours?|guided|cruise|safari|excursion)\b/i.test(item.title)) return undefined;
  return SIGHT_KINDS[kindOf({ title: item.title, tips: [], subtype: 'other' }).value];
};

/** An item's type label: "Ride" for an Uber filed under Other, "Park" for Balboa Park filed as a Tour. */
export const planLabel = (item: ItineraryItem): string =>
  otherTravelLabel(item) ?? sightKind(item)?.[1] ?? subtypeOf(item.category, item.subtype).label;

/** The emoji for an item's type (travel "other" guessed from its title, sights by what they are). */
export function itemEmoji(item: ItineraryItem): string {
  const hit = otherTravel(item);
  if (hit) return hit[1];
  return sightKind(item)?.[0] ?? subtypeOf(item.category, item.subtype).icon;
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
