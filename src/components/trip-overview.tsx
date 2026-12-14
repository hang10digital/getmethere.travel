import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, formatDay } from '@/lib/dates';
import { tripRoute } from '@/lib/trip-stats';
import type { ItineraryItem, Trip } from '@/lib/types';

import { isTripOngoing, localToday } from './today-view';
import { ThemedText } from './themed-text';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The few facts worth knowing before anything else, in one quiet line under the cover:
 * when it starts (or which day of it you're on), how long it is, and for planners what's priced so far.
 * Counts nobody plans by (miles, flights, things to do) are left out on purpose.
 */
export function TripFacts({ trip, items, budget }: { trip: Trip; items: ItineraryItem[]; budget?: string | null }) {
  const theme = useTheme();
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const nights = tripRoute(items)
    .filter((s) => !s.home)
    .reduce((n, s) => n + s.nights, 0);
  const today = localToday();
  const left = trip.startDate ? Math.round((Date.parse(`${trip.startDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) : null;

  let when: string | null = null;
  if (isTripOngoing(trip) && days.length) when = `Day ${days.indexOf(today) + 1} of ${days.length}`;
  else if (left !== null && left > 1) when = `Starts in ${left} days`;
  else if (left === 1) when = 'Starts tomorrow';
  else if (left === 0) when = 'Starts today';

  const parts: { value: string; label: string }[] = [];
  if (days.length) parts.push({ value: String(days.length), label: days.length === 1 ? 'day' : 'days' });
  if (nights) parts.push({ value: String(nights), label: nights === 1 ? 'night' : 'nights' });
  if (budget) parts.push({ value: budget, label: 'priced so far' });

  if (!when && !parts.length) return null;
  return (
    <View style={styles.facts} accessibilityRole="summary">
      {when ? (
        <View style={styles.when}>
          <View style={[styles.dot, { backgroundColor: Accent }]} />
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            {when}
          </ThemedText>
        </View>
      ) : null}
      {parts.map((p, i) => (
        <View key={p.label} style={styles.when}>
          {when || i > 0 ? (
            <ThemedText type="small" style={{ color: theme.backgroundSelected }}>
              |
            </ThemedText>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            <ThemedText type="smallBold">{p.value}</ThemedText> {p.label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/**
 * The side of the trip page: the route as a timeline with nights, then who's going (passed in).
 * On wide screens it sits in a sticky side column; on phones it runs above the plans, with the route on one line.
 */
export function TripOverview({
  items,
  emptyText,
  compact,
  peopleHeading = "Who's going",
  children,
}: {
  items: ItineraryItem[];
  /** "Who's going" for people on the trip; "Planned by" for everyone else. */
  peopleHeading?: string;
  emptyText: string;
  /** Phones: the route on one line. */
  compact?: boolean;
  /** Who's going, shown under the route. */
  children?: ReactNode;
}) {
  const theme = useTheme();
  const route = tripRoute(items);
  const hasRoute = route.length > 1;

  return (
    <View style={[styles.panel, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      {!items.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          {emptyText}
        </ThemedText>
      ) : null}

      {hasRoute ? (
        compact ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ lineHeight: 20 }}>
            {route.map((s) => `${s.name}${s.nights ? ` (${plural(s.nights, 'night', 'nights')})` : ''}`).join('  →  ')}
          </ThemedText>
        ) : (
          <View style={styles.route}>
            <Heading>Route</Heading>
            {route.map((s, i) => (
              <View key={`${s.name}-${i}`} style={styles.stop}>
                <View style={styles.rail}>
                  <View style={[styles.node, s.home ? { borderColor: theme.textSecondary } : { borderColor: theme.text, backgroundColor: theme.text }]} />
                  {i < route.length - 1 ? <View style={[styles.line, { backgroundColor: theme.backgroundSelected }]} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: i < route.length - 1 ? Spacing.two + 2 : 0 }}>
                  <ThemedText type="smallBold">{s.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                    {[s.day ? formatDay(s.day) : '', s.home ? (i === 0 ? 'Start' : 'Home') : s.nights ? plural(s.nights, 'night', 'nights') : 'Day trip']
                      .filter(Boolean)
                      .join(' · ')}
                  </ThemedText>
                </View>
              </View>
            ))}
          </View>
        )
      ) : null}

      {children ? (
        <View style={[styles.section, (hasRoute || !items.length) && { borderTopWidth: 1, paddingTop: Spacing.three, borderColor: theme.backgroundSelected }]}>
          {compact ? null : <Heading>{peopleHeading}</Heading>}
          {children}
        </View>
      ) : null}
    </View>
  );
}

/** The small grey caps heading used in the side column. */
export function Heading({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="small" themeColor="textSecondary" style={styles.heading}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two, rowGap: Spacing.one },
  when: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4 },
  panel: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.three },
  route: { gap: Spacing.two },
  section: { gap: Spacing.two },
  heading: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  stop: { flexDirection: 'row', gap: Spacing.two + 2 },
  rail: { width: 12, alignItems: 'center', paddingTop: 5 },
  node: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  line: { width: 2, flex: 1, marginTop: 2 },
});
