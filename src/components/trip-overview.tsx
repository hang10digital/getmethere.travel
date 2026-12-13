import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, formatDay } from '@/lib/dates';
import { formatDistance, tripCountries, tripRoute, useTripDistance } from '@/lib/trip-stats';
import type { ItineraryItem, Trip } from '@/lib/types';

import { ThemedText } from './themed-text';

type Stat = { value: string; label: string };

/**
 * The trip at a glance: a countdown, a grid of figures, and the route as a timeline with nights.
 * Type-led on purpose: no icon tiles or flags, so the figures read at a glance. On wide screens it sits in a side column; on phones it runs above the plans.
 */
export function TripOverview({
  trip,
  items,
  countdown,
  budget,
  emptyText,
  compact,
  children,
}: {
  trip: Trip;
  items: ItineraryItem[];
  countdown: number | null;
  /** Planners only: the priced total, already formatted. */
  budget?: string | null;
  emptyText: string;
  /** Phones: figures in one strip, route on one line. */
  compact?: boolean;
  /** People and actions, shown at the foot of the panel. */
  children?: ReactNode;
}) {
  const theme = useTheme();
  const route = tripRoute(items);
  const destinations = route.filter((s) => !s.home);
  const countries = tripCountries(destinations.map((s) => s.name));
  const distance = useTripDistance(items);
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate).length : 0;
  const activities = items.filter((i) => i.category === 'activity').length;
  const nights = destinations.reduce((n, s) => n + s.nights, 0);

  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const stats: Stat[] = [];
  if (days) stats.push({ value: String(days), label: days === 1 ? 'day' : 'days' });
  if (nights) stats.push({ value: String(nights), label: nights === 1 ? 'night' : 'nights' });
  if (countries.length)
    stats.push({ value: String(countries.length), label: countries.length === 1 ? 'country' : 'countries' });
  if (destinations.length) stats.push({ value: String(destinations.length), label: destinations.length === 1 ? 'place' : 'places' });
  if (activities) stats.push({ value: String(activities), label: activities === 1 ? 'thing to do' : 'things to do' });
  if (distance && distance >= 20) {
    const d = formatDistance(distance);
    stats.push({ value: d.value, label: d.unit });
  }
  if (budget) stats.push({ value: budget, label: 'priced so far' });
  // Keep the grid balanced: when the count is odd, add the next figure this trip has (flights, stays, then people).
  const flights = items.filter((i) => i.category === 'travel' && i.subtype === 'flight').length;
  const stays = items.filter((i) => i.category === 'stay').length;
  const people = (trip.members ?? []).length;
  const extras: Stat[] = [];
  if (flights) extras.push({ value: String(flights), label: flights === 1 ? 'flight' : 'flights' });
  if (stays) extras.push({ value: String(stays), label: stays === 1 ? 'stay' : 'stays' });
  if (people > 1) extras.push({ value: String(people), label: 'travellers' });
  const cols = compact ? 3 : 2;
  for (const e of extras) {
    if (stats.length % cols === 0) break;
    stats.push(e);
  }
  // Still uneven (a very small trip): pad with an empty cell so the last row keeps its columns.
  const pad = (cols - (stats.length % cols)) % cols;

  const when =
    countdown === null ? null : countdown > 1 ? `Starts in ${countdown} days` : countdown === 1 ? 'Starts tomorrow' : countdown === 0 ? 'Starts today' : null;

  return (
    <View style={[styles.panel, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }, compact && styles.panelCompact]}>
      {when ? (
        <View style={styles.countdown}>
          <View style={[styles.dot, { backgroundColor: Accent }]} />
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            {when}
          </ThemedText>
          {trip.startDate ? (
            <ThemedText type="small" themeColor="textSecondary">
              · {formatDay(trip.startDate)}
            </ThemedText>
          ) : null}
        </View>
      ) : null}

      {!items.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          {emptyText}
        </ThemedText>
      ) : (
        <View style={[styles.stats, compact && styles.statsCompact]}>
          {stats.map((s) => (
            <View key={s.label} style={[styles.stat, compact ? styles.statCompact : styles.statWide]}>
              <ThemedText style={styles.value} numberOfLines={1}>
                {s.value}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.label} numberOfLines={1}>
                {s.label}
              </ThemedText>
            </View>
          ))}
          {Array.from({ length: stats.length ? pad : 0 }, (_, i) => (
            <View key={`pad${i}`} style={[styles.stat, compact ? styles.statCompact : styles.statWide]} />
          ))}
        </View>
      )}

      {route.length > 1 ? (
        compact ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ lineHeight: 20 }}>
            {route
              .map((s) => `${s.name}${s.nights ? ` (${plural(s.nights, 'night', 'nights')})` : ''}`)
              .join('  →  ')}
          </ThemedText>
        ) : (
          <View style={[styles.route, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.heading}>
              Route
            </ThemedText>
            {route.map((s, i) => (
              <View key={`${s.name}-${i}`} style={styles.stop}>
                <View style={styles.rail}>
                  <View style={[styles.node, s.home ? { borderColor: theme.textSecondary } : { borderColor: theme.text, backgroundColor: theme.text }]} />
                  {i < route.length - 1 ? <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: i < route.length - 1 ? Spacing.two + 2 : 0 }}>
                  <ThemedText type="smallBold">{s.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                    {[
                      s.day ? formatDay(s.day) : '',
                      s.home ? (i === 0 ? 'Start' : 'Home') : s.nights ? plural(s.nights, 'night', 'nights') : 'Day trip',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </ThemedText>
                </View>
              </View>
            ))}
          </View>
        )
      ) : null}

      {children ? <View style={[styles.foot, { borderColor: theme.backgroundSelected }]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.three },
  panelCompact: { padding: Spacing.three },
  countdown: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three, columnGap: Spacing.two },
  statsCompact: { rowGap: Spacing.two },
  stat: { gap: 0 },
  statWide: { width: '48%' },
  statCompact: { width: '31%' },
  value: { fontSize: 20, lineHeight: 26, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -0.3 },
  label: { fontSize: 12, lineHeight: 16 },
  route: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  heading: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  stop: { flexDirection: 'row', gap: Spacing.two + 2 },
  rail: { width: 12, alignItems: 'center', paddingTop: 5 },
  node: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  line: { width: 2, flex: 1, marginTop: 2 },
  foot: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.three },
});
