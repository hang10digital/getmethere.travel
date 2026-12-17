import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { addItem, deleteItem } from '@/lib/api';
import { formatDay } from '@/lib/dates';
import { loadRoute, routeTitle, type Route } from '@/lib/routes';
import { routePlans } from '@/lib/route-trip';
import type { TripResource } from '@/lib/trip-resources';
import type { ItineraryItem } from '@/lib/types';

import { DayPicker } from './day-picker';
import { RouteLook } from './route-look';
import { routeLookCard, routePlanStops } from './route-ui';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * A route saved to a trip (one Route card on its Resources tab, Mark 2026-12-17), opened in the resource
 * sheet: the route's map, stops and hops, then two ways onto the trip. "Lay it out on the itinerary" puts a
 * dated stay per stop and the journey between them, starting on a day they pick; "Add stops as ideas" puts
 * one undated stay idea per stop. Either can be undone right here.
 */
export function RouteEntries({ resource: r, tripId, items, days, editable }: { resource: TripResource; tripId: string; items: ItineraryItem[]; days: string[]; editable: boolean }) {
  const [route, setRoute] = useState<Route | null | undefined>(undefined);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ ids: string[]; line: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useLoad(async () => {
    const got = await loadRoute(r.key).catch(() => null);
    setRoute(got?.route ?? null);
  }, `route-resource:${r.key}`);

  if (route === undefined) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Loading the route…
      </ThemedText>
    );
  }
  if (!route) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        This route isn’t in our list any more.
      </ThemedText>
    );
  }
  const stops = routePlanStops(route);

  const put = async (start: string | null) => {
    setPicking(false);
    setBusy(true);
    setError(null);
    const ids: string[] = [];
    try {
      for (const plan of routePlans(stops, start, route.modes)) ids.push(await addItem(tripId, plan));
      const on = start ? (days.includes(start) ? `Day ${days.indexOf(start) + 1}` : formatDay(start)) : null;
      setDone({
        ids,
        line: on ? `Laid out from ${on}` : `${stops.length} stays added to Ideas`,
      });
    } catch (e) {
      setError((e as Error).message);
      if (ids.length) setDone({ ids, line: `Added ${ids.length} plans` });
    } finally {
      setBusy(false);
    }
  };
  const undo = async () => {
    const was = done;
    setDone(null);
    try {
      for (const id of was?.ids ?? []) await deleteItem(tripId, id);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (picking) {
    const first = routePlans(stops, days[0] ?? null, route.modes).find((p) => p.category === 'stay');
    return (
      <DayPicker
        idea={{
          ...(first ?? {
            category: 'stay',
            subtype: 'other',
            title: routeTitle(route),
            time: null,
            details: {},
          }),
          id: 'route',
          tripId,
          day: null,
          createdBy: '',
        }}
        items={items}
        days={days}
        note={`Which day do you arrive in ${route.names[0]}? Each stop follows on from there.`}
        action="Lay it out"
        onPick={(day) => void put(day)}
        onClose={() => setPicking(false)}
      />
    );
  }

  return (
    <View style={{ gap: Spacing.three }}>
      <RouteLook card={routeLookCard(route)} inSheet />
      {done ? (
        <View style={styles.row}>
          <ThemedText type="small" style={{ flex: 1 }}>
            ✓ {done.line}
          </ThemedText>
          <Button label="Undo" variant="tertiary" onPress={() => void undo()} />
        </View>
      ) : editable ? (
        <View style={styles.row}>
          <Button label={busy ? 'Adding…' : 'Lay it out on the itinerary'} icon="🗓️" onPress={() => !busy && setPicking(true)} />
          <Button label="Add stops as ideas" variant="secondary" onPress={() => !busy && void put(null)} />
        </View>
      ) : null}
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
