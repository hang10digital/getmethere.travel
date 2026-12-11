import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { formatRange } from '@/lib/dates';
import { selectUser, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

import { ThemedText } from './themed-text';
import { Card } from './ui';

export function TripCard({ trip, footer }: { trip: Trip; footer?: React.ReactNode }) {
  const owner = useStore(selectUser(trip.ownerId), trip.ownerId);
  return (
    <Card>
      <Link href={`/trips/${trip.id}`} asChild>
        <Pressable style={styles.top}>
          <ThemedText style={styles.emoji}>{trip.coverEmoji}</ThemedText>
          <View style={styles.text}>
            <ThemedText type="smallBold" style={styles.title}>
              {trip.title}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : 'Dates not set yet'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              by {owner?.name ?? 'someone'} · {trip.likes} likes · {trip.copies} copies
            </ThemedText>
          </View>
        </Pressable>
      </Link>
      {footer}
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  emoji: { fontSize: 40, lineHeight: 48 },
  text: { flex: 1, gap: Spacing.half },
  title: { fontSize: 18, lineHeight: 24 },
});
