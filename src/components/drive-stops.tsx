import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Image } from '@/components/image';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { loadPlacesAlongRoute, type RoutePlace } from '@/lib/api';
import { durationText } from '@/lib/day-route';
import { geocode } from '@/lib/geocode';
import { isCarRental } from '@/lib/item-types';
import { formatTime } from '@/lib/prefs';
import { roadLine, type RoadLine } from '@/lib/roads';
import type { ItineraryItem } from '@/lib/types';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/** Drives at least this long get stops along the way. */
const LONG_DRIVE = 90 * 60;
/** How many stops to suggest, spread along the drive. */
const PICKS = 6;

/** A drive from one town to another (not a rental car pick-up). */
export const isDrive = (i: ItineraryItem) =>
  i.category === 'travel' && i.subtype === 'car' && !isCarRental(i) && !!(i.details.fromAddress || i.details.from) && !!(i.details.toAddress || i.details.to);

/**
 * Up to PICKS well-known places, spread along the road: the drive is cut into bands and each band
 * gives its best known places first. The start and end towns' own sights are left out (they're on the
 * city pages), and so is anything more than a short detour off the road.
 */
export function spreadPicks(places: RoutePlace[], picks = PICKS): RoutePlace[] {
  const middle = places.filter((p) => p.along > 0.08 && p.along < 0.92);
  const bands = 4;
  const byBand: RoutePlace[][] = Array.from({ length: bands }, () => []);
  for (const p of middle) byBand[Math.min(bands - 1, Math.floor(((p.along - 0.08) / 0.84) * bands))].push(p);
  for (const b of byBand) b.sort((x, y) => y.fame - x.fame || x.offKm - y.offKm);
  // Round by round, each band gives its next best; one per town first, a second from a town only if
  // there aren't enough others.
  const out: RoutePlace[] = [];
  for (const oneTown of [true, false])
    for (let round = 0; out.length < picks && round < middle.length; round++)
      for (const b of byBand) {
        const p = b.filter((x) => !out.includes(x) && (!oneTown || !out.some((o) => o.location === x.location)))[0];
        if (p && out.length < picks) out.push(p);
      }
  return out.sort((a, b) => a.along - b.along);
}

type State =
  | { status: 'loading' }
  | { status: 'none' }
  | { status: 'ready'; road: RoadLine; picks: RoutePlace[] };

/**
 * On an opened drive: how long it takes by road (OpenStreetMap, never Google), and for long drives a few
 * well-known places along the way from our catalog, each one tap to add to that day (planners).
 */
export function DriveStops({ item, onAdd }: { item: ItineraryItem; onAdd?: (place: RoutePlace, sortAt?: string) => void }) {
  const theme = useTheme();
  const d = item.details;
  const from = d.fromAddress || d.from || '';
  const to = d.toAddress || d.to || '';
  const routeKey = `${from}|${to}`;
  const [found, setFound] = useState<{ key: string; state: State } | null>(null);
  const state: State = found?.key === routeKey ? found.state : { status: 'loading' };
  const [added, setAdded] = useState<Set<string>>(new Set());
  useEffect(() => {
    let live = true;
    const setState = (st: State) => setFound({ key: `${from}|${to}`, state: st });
    (async () => {
      const [a, b] = await Promise.all([geocode(from), geocode(to)]);
      const road = a && b ? await roadLine(a, b) : null;
      if (!road) {
        if (live) setState({ status: 'none' });
        return;
      }
      const picks = road.seconds >= LONG_DRIVE ? spreadPicks(await loadPlacesAlongRoute(road.points)) : [];
      if (live) setState({ status: 'ready', road, picks });
    })();
    return () => {
      live = false;
    };
  }, [from, to]);

  if (state.status === 'none') return null;
  if (state.status === 'loading')
    return (
      <View style={styles.line}>
        <ActivityIndicator size="small" color={theme.textSecondary} />
        <ThemedText type="small" themeColor="textSecondary">
          Working out the drive…
        </ThemedText>
      </View>
    );
  const { road, picks } = state;
  const km = Math.round(road.metres / 1000);
  // Roughly when you'd reach a stop, from the drive's start time.
  const startMin = item.time ? Number(item.time.slice(0, 2)) * 60 + Number(item.time.slice(3, 5)) : null;
  const reachAt = (p: RoutePlace) => {
    if (startMin == null) return undefined;
    const m = Math.min(startMin + Math.round((p.along * road.seconds) / 60), 23 * 60 + 59);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.line}>
        <LineIcon name="car" color={theme.textSecondary} size={15} />
        <ThemedText type="small" themeColor="textSecondary">
          About {durationText(road.seconds)} by road, {km.toLocaleString()} km, without stops or traffic.
        </ThemedText>
      </View>
      {picks.length ? (
        <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
          <ThemedText style={[styles.heading, { color: theme.textSecondary }]}>Stops along the way</ThemedText>
          {picks.map((p) => {
            const key = `${p.cityKey}/${p.slug}`;
            const at = reachAt(p);
            const done = added.has(key);
            return (
              <View key={key} style={[styles.row, { borderColor: theme.backgroundSelected }]}>
                {p.photoUrl ? (
                  <Image source={{ uri: p.photoUrl }} style={styles.photo} contentFit="cover" />
                ) : (
                  <View style={[styles.photo, { backgroundColor: theme.backgroundElement, alignItems: 'center', justifyContent: 'center' }]}>
                    <LineIcon name="pin" color={theme.textSecondary} size={16} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 1 }}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {p.name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
                    {[
                      p.location,
                      `${durationText(p.along * road.seconds)} in${at ? ` (about ${formatTime(at)})` : ''}`,
                      p.offKm < 1 ? 'right by the road' : `${Math.round(p.offKm)} km off the road`,
                    ].join(' · ')}
                  </ThemedText>
                  {p.description ? (
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
                      {p.description}
                    </ThemedText>
                  ) : null}
                </View>
                {onAdd ? (
                  <Pressable
                    onPress={() => {
                      if (done) return;
                      setAdded(new Set([...added, key]));
                      onAdd(p, at);
                    }}
                    disabled={done}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={done ? `${p.name} added` : `Add ${p.name} to this day`}
                    style={({ pressed }) => [styles.add, { borderColor: done ? Accent : theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
                    <LineIcon name={done ? 'check' : 'plus'} color={done ? Accent : theme.textSecondary} size={14} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  box: { borderWidth: 1, borderRadius: 12, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.one },
  heading: { fontWeight: '700', fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two, borderTopWidth: StyleSheet.hairlineWidth },
  photo: { width: 44, height: 44, borderRadius: 8 },
  add: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
