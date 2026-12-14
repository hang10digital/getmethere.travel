import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { TripStage } from '@/lib/trip-stage';
import type { ItineraryItem, Trip } from '@/lib/types';

import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { shortRange, tripDays } from './trip-card';
import { TripCover } from './trip-cover';
import { Button } from './ui';

/** Whole days from `from` to `to` (YYYY-MM-DD), negative when `to` is earlier. */
const dayDiff = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

/** "Happening now · day 3 of 8", "Tomorrow", "In 12 days", "In 5 weeks", "In 4 months". */
export function countdown(trip: Trip, today: string) {
  const start = trip.startDate!;
  const end = trip.endDate ?? start;
  const until = dayDiff(today, start);
  if (until <= 0) return { big: 'Now', label: `Happening now · day ${dayDiff(start, today) + 1} of ${tripDays(start, end)}` };
  if (until === 1) return { big: '1', unit: 'day to go', label: 'Tomorrow' };
  if (until < 21) return { big: `${until}`, unit: 'days to go', label: `In ${until} days` };
  if (until < 70) return { big: `${Math.round(until / 7)}`, unit: 'weeks to go', label: `In ${Math.round(until / 7)} weeks` };
  return { big: `${Math.round(until / 30.4)}`, unit: 'months to go', label: `In ${Math.round(until / 30.4)} months` };
}

/**
 * The top of My travel: your next (or current) trip, big, with a countdown, what's booked so far and who's
 * going. Wide screens put the details beside the photo; phones stack them.
 */
export function NextTrip({ trip, items, today, stage }: { trip: Trip; items: ItineraryItem[]; today: string; stage?: TripStage }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const wide = width >= 760;
  const when = countdown(trip, today);
  const count = (pick: (i: ItineraryItem) => boolean) => items.filter(pick).length;
  const booked: [LineIconName, number, string, string][] = [
    ['plane', count((i) => i.category === 'travel'), 'flight or ride', 'flights and rides'],
    ['bed', count((i) => i.category === 'stay'), 'stay', 'stays'],
    ['pin', count((i) => i.category === 'activity' || i.category === 'other'), 'plan', 'plans'],
  ];
  const people = trip.memberIds.length + 1;
  const range = shortRange(trip.startDate!, trip.endDate ?? trip.startDate!);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.wrap, wide && { flexDirection: 'row' }]}>
      <Link href={`/trips/${trip.id}`} asChild>
        <Pressable style={wide ? { flex: 1.6 } : undefined} accessibilityLabel={`${trip.title}, ${when.label}`}>
          <TripCover trip={trip} height={wide ? 300 : 230}>
            <View style={styles.overlay}>
              <View style={styles.badge}>
                <ThemedText style={styles.badgeText}>{when.big === 'Now' ? 'HAPPENING NOW' : `NEXT UP · ${when.label.toUpperCase()}`}
                  {stage === 'booked' ? ' · ✓ BOOKED' : stage === 'planning' ? ' · NOT BOOKED YET' : ''}</ThemedText>
              </View>
              <ThemedText style={[styles.title, !wide && { fontSize: 26, lineHeight: 31 }]} numberOfLines={2}>
                {trip.title}
              </ThemedText>
              <ThemedText style={styles.sub} numberOfLines={1}>
                {[range, trip.destination].filter(Boolean).join(' · ')}
              </ThemedText>
            </View>
          </TripCover>
        </Pressable>
      </Link>
      <View style={[styles.panel, { backgroundColor: theme.backgroundElement }, wide ? { flex: 1 } : styles.panelNarrow]}>
        <View style={styles.countRow}>
          <ThemedText style={[styles.big, { color: Accent }]}>{when.big}</ThemedText>
          {when.unit ? (
            <ThemedText type="smallBold" themeColor="textSecondary">
              {when.unit}
            </ThemedText>
          ) : (
            <ThemedText type="smallBold" themeColor="textSecondary">
              {when.label.replace('Happening now · ', '')}
            </ThemedText>
          )}
        </View>
        <View style={[styles.facts, !wide && styles.factsNarrow]}>
          {booked.map(([icon, n, one, many]) => (
            <View key={icon} style={styles.fact}>
              <LineIcon name={icon} size={16} color={n ? theme.text : theme.textSecondary} />
              <ThemedText type="small" themeColor={n ? 'text' : 'textSecondary'}>
                {n ? `${n} ${n === 1 ? one : many}` : `No ${many} yet`}
              </ThemedText>
            </View>
          ))}
          <View style={styles.fact}>
            <LineIcon name="users" size={16} color={theme.text} />
            <ThemedText type="small">{people === 1 ? 'Just you so far' : `${people} people going`}</ThemedText>
          </View>
        </View>
        {wide ? <Button label="Open trip" onPress={() => router.push(`/trips/${trip.id}`)} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 6 },
  badge: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: '#10302a', fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 0.6 },
  title: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.9)', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  panel: { borderRadius: 20, padding: Spacing.four, gap: Spacing.three, justifyContent: 'space-between' },
  countRow: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  big: { fontSize: 40, lineHeight: 44, fontWeight: '800' },
  facts: { gap: Spacing.two },
  factsNarrow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.one },
  panelNarrow: { padding: Spacing.three, gap: Spacing.two },
  fact: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
