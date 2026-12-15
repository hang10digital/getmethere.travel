import { Image } from '@/components/image';
import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { eventCityOf, eventKind, occurrencesBetween, rangeLabel, useEventsFor, type CityEvent, type Occurrence } from '@/lib/city-events';
import type { ItineraryItem, Trip } from '@/lib/types';

import { eventAsPlan, eventHref } from './event-ui';
import { SaveToTrip } from './save-to-trip';
import { ThemedText } from './themed-text';

/**
 * The days a trip spends in each city it actually stays in or visits: a stay's nights and a plan's day.
 * Journeys don't count on their own, and the home city (where the first journey leaves from and the last
 * one lands) is left out unless the trip sleeps there, so a Mammoth ski weekend from San Diego doesn't get
 * San Diego's whale season.
 */
export function cityStretches(trip: Trip, items: ItineraryItem[]): Map<string, { from: string; to: string }> {
  const out = new Map<string, { from: string; to: string }>();
  const dated = items.filter((i) => i.day);
  const add = (key: string | null | undefined, from: string | null | undefined, to?: string | null) => {
    if (!key || !from) return;
    const end = to && to > from ? to : from;
    const had = out.get(key);
    out.set(key, had ? { from: from < had.from ? from : had.from, to: end > had.to ? end : had.to } : { from, to: end });
  };
  const journeys = dated
    .filter((i) => i.category === 'travel')
    .sort((a, b) => `${a.day}${a.time ?? ''}`.localeCompare(`${b.day}${b.time ?? ''}`));
  const home = new Set(
    [eventCityOf(journeys[0]?.details.from ?? undefined), eventCityOf(journeys[journeys.length - 1]?.details.to ?? undefined)].filter((k): k is string => !!k),
  );
  const slept = new Set(dated.filter((i) => i.category === 'stay').map((i) => eventCityOf(i.details.location)));
  const counts = (key: string | null | undefined): key is string => !!key && (!home.has(key) || slept.has(key));
  for (const i of dated) {
    if (i.category === 'travel') continue;
    const key = eventCityOf(i.details.location);
    if (counts(key)) add(key, i.day, i.details.endDay);
  }
  // A trip with dates but few plans yet: its destination for the whole trip.
  if (trip.destination && trip.startDate && trip.endDate) {
    const key = eventCityOf(trip.destination);
    if (key && counts(key) && !out.has(key)) add(key, trip.startDate, trip.endDate);
  }
  return out;
}

type Hit = { event: CityEvent; occurrence: Occurrence; cityName: string };

/**
 * "Happening while you're there": a city's signature events whose dates overlap the days the trip spends in
 * that city, with one tap to add them. Events already in the itinerary are left out.
 */
export function TripEvents({ trip, items }: { trip: Trip; items: ItineraryItem[] }) {
  const theme = useTheme();
  const [open, setOpen] = useState(true);
  const stretches = useMemo(() => cityStretches(trip, items), [trip, items]);
  const { events } = useEventsFor([...stretches.keys()]);
  const hits = useMemo(() => {
    const planned = new Set(items.map((i) => i.title.trim().toLowerCase()));
    const out: Hit[] = [];
    for (const e of events) {
      const s = stretches.get(e.cityKey);
      if (!s || planned.has(e.name.toLowerCase())) continue;
      const o = occurrencesBetween(e, s.from, s.to)[0];
      if (!o) continue;
      // The city's name as travellers wrote it ("San Diego"), from a plan there.
      const named = items.filter((i) => i.category !== 'travel').map((i) => i.details.location).find((w) => eventCityOf(w) === e.cityKey);
      out.push({ event: e, occurrence: o, cityName: named?.split(',')[0].trim() ?? e.cityKey });
    }
    return out.sort((a, b) => b.event.fame - a.event.fame || a.occurrence.start.localeCompare(b.occurrence.start)).slice(0, 6);
  }, [events, stretches, items]);

  if (!hits.length) return null;
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.head}>
        <ThemedText type="smallBold">
          Happening while you&apos;re there{hits.length > 1 ? ` (${hits.length})` : ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {open ? 'Hide' : 'Show'}
        </ThemedText>
      </Pressable>
      {open
        ? hits.map(({ event: e, occurrence: o, cityName }) => {
            const plan = eventAsPlan(e, cityName, o);
            return (
              <View key={e.id} style={[styles.row, { borderColor: theme.backgroundSelected }]}>
                <View style={[styles.thumb, { backgroundColor: theme.backgroundElement }]}>
                  {e.photoUrl ? (
                    <Image source={{ uri: e.photoUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <ThemedText style={{ fontSize: 22, lineHeight: 28 }}>{eventKind(e.kind).icon}</ThemedText>
                  )}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Link href={eventHref(e)}>
                    <ThemedText type="smallBold">{e.name}</ThemedText>
                  </Link>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {rangeLabel(o)}
                    {o.announced ? '' : ' (usual dates)'} · {plan.place.location}
                  </ThemedText>
                </View>
                <SaveToTrip place={plan.place} tip={plan.tip} label="+ Add" />
              </View>
            );
          })
        : null}
      {open ? (
        <ThemedText type="small" themeColor="textSecondary">
          From our list of each city&apos;s signature events. Dates can change, so check before you book.
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderTopWidth: 1, paddingTop: Spacing.two },
  thumb: { width: 48, height: 48, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
