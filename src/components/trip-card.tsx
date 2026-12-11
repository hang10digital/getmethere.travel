import { Link, router } from 'expo-router';
import { Children } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { formatRange } from '@/lib/dates';
import { selectUser, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

import { ThemedText } from './themed-text';
import { TripCover } from './trip-cover';

/**
 * A trip as a big photo with its title over it, and one quiet line underneath.
 * `actions` sit at the right of that line (e.g. like and copy); `note` replaces the default stats.
 */
export function TripCard({ trip, actions, note }: { trip: Trip; actions?: React.ReactNode; note?: string }) {
  const owner = useStore(selectUser(trip.ownerId), trip.ownerId);
  return (
    <View style={styles.card}>
      <Link href={`/trips/${trip.id}`} asChild>
        <Pressable>
          <TripCover trip={trip} height={260}>
            <View style={styles.overlay}>
              <ThemedText style={styles.dates}>
                {trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : 'Dates not set yet'}
              </ThemedText>
              <ThemedText style={styles.title}>{trip.title}</ThemedText>
            </View>
          </TripCover>
        </Pressable>
      </Link>
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
          {note ?? (
            <>
              by{' '}
              <ThemedText type="small" themeColor="text" onPress={() => router.push(`/people/${trip.ownerId}`)}>
                {owner?.name ?? 'someone'}
              </ThemedText>
              {` · ${trip.copies} copies`}
            </>
          )}
        </ThemedText>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>
    </View>
  );
}

/** A small, quiet text button for card actions. */
export function CardAction({ label, onPress, active }: { label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <ThemedText type="small" themeColor={active ? undefined : 'textSecondary'} style={active ? { color: Accent } : undefined}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Lays trip cards out in a responsive grid: one column on phones, two on wider screens. */
export function TripGrid({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const columns = width >= 720 ? 2 : 1;
  return (
    <View style={styles.grid}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={{ width: columns === 2 ? '48.9%' : '100%' }}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.four },
  card: { flex: 1, gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  dates: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.95 },
  title: { color: '#ffffff', fontSize: 24, lineHeight: 30, fontWeight: '800' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, paddingHorizontal: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
