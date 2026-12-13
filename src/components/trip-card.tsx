import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatRange } from '@/lib/dates';
import { selectUser, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';

import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { Grid } from './ui';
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
export function CardAction({ label, onPress, active, icon, a11y }: { label: string; onPress: () => void; active?: boolean; icon?: LineIconName; a11y?: string }) {
  const theme = useTheme();
  const color = active ? Accent : theme.textSecondary;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={active !== undefined ? { selected: active } : undefined}
      accessibilityLabel={a11y}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {icon ? <LineIcon name={icon} color={color} fill={active ? color : undefined} size={15} /> : null}
      <ThemedText type="small" style={{ color }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Trip cards in a responsive grid: one column on phones, two on tablets, three on desktop. */
export function TripGrid({ children }: { children: React.ReactNode }) {
  return (
    <Grid minWidth={300} max={3}>
      {children}
    </Grid>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 2 },
  dates: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.95 },
  title: { color: '#ffffff', fontSize: 24, lineHeight: 30, fontWeight: '800' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, paddingHorizontal: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
