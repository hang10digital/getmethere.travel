import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { daysBetween } from '@/lib/dates';
import { flagsOf, formatDistance, tripCountries, tripDestinations, useTripDistance } from '@/lib/trip-stats';
import type { ItineraryItem, Trip } from '@/lib/types';

import { ThemedText } from './themed-text';

type Stat = { value: string; label: string };

/**
 * The trip at a glance, as a row of numbers: days, countries, places, activities, distance and (for
 * planners) what's priced so far. Under it, the route in order with flags, and the countdown.
 */
export function TripSummary({
  trip,
  items,
  countdown,
  budget,
  emptyText,
}: {
  trip: Trip;
  items: ItineraryItem[];
  countdown: number | null;
  /** Planners only: the priced total, already formatted. */
  budget?: string | null;
  emptyText: string;
}) {
  const places = tripDestinations(items);
  const countries = tripCountries(places);
  const distance = useTripDistance(items);
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate).length : 0;
  const activities = items.filter((i) => i.category === 'activity').length;

  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
  const stats: Stat[] = [];
  if (days) stats.push({ value: String(days), label: plural(days, 'day', 'days') });
  if (countries.length) stats.push({ value: String(countries.length), label: plural(countries.length, 'country', 'countries') });
  if (places.length) stats.push({ value: String(places.length), label: plural(places.length, 'place', 'places') });
  if (activities) stats.push({ value: String(activities), label: plural(activities, 'thing to do', 'things to do') });
  if (distance && distance >= 20) {
    const d = formatDistance(distance);
    stats.push({ value: d.value, label: d.unit });
  }
  if (budget) stats.push({ value: budget, label: 'priced so far' });

  const route = places.length > 6 ? [...places.slice(0, 5), `${places.length - 5} more`] : places;
  const when = countdown === null ? '' : countdown === 0 ? 'Leaving today' : countdown > 0 ? `${countdown} days to go` : '';

  if (!items.length) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        {emptyText}
      </ThemedText>
    );
  }
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <ThemedText style={styles.value}>{s.value}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              {s.label}
            </ThemedText>
          </View>
        ))}
      </View>
      {route.length || when ? (
        <ThemedText type="small" themeColor="textSecondary">
          {countries.length ? `${flagsOf(countries)}  ` : ''}
          {route.join(' → ')}
          {when ? `${route.length ? '  ·  ' : ''}${when}` : ''}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.two, columnGap: Spacing.four },
  stat: { gap: 0 },
  value: { fontSize: 22, lineHeight: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  label: { fontSize: 12, lineHeight: 16 },
});
