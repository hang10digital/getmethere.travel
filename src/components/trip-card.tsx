import { Link } from 'expo-router';
import { Children } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { formatRange } from '@/lib/dates';
import { selectUser, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

import { ThemedText } from './themed-text';
import { TripCover } from './trip-cover';
import { Card } from './ui';

export function TripCard({ trip, footer }: { trip: Trip; footer?: React.ReactNode }) {
  const owner = useStore(selectUser(trip.ownerId), trip.ownerId);
  return (
    <Card style={styles.card}>
      <Link href={`/trips/${trip.id}`} asChild>
        <Pressable>
          <TripCover trip={trip} height={200} style={styles.cover}>
            <View style={styles.overlay}>
              <ThemedText style={styles.dates}>
                {trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : 'Dates not set yet'}
              </ThemedText>
              <ThemedText style={styles.title}>{trip.title}</ThemedText>
            </View>
          </TripCover>
        </Pressable>
      </Link>
      <View style={styles.body}>
        <ThemedText type="small" themeColor="textSecondary">
          by {owner?.name ?? 'someone'} · {trip.likes} likes · {trip.copies} copies
        </ThemedText>
        {footer}
      </View>
    </Card>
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.three },
  card: { padding: 0, overflow: 'hidden', gap: 0, flex: 1 },
  cover: { borderRadius: 0 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  dates: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.95 },
  title: { color: '#ffffff', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  body: { padding: Spacing.three, gap: Spacing.two },
});
