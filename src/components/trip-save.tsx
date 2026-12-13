import { Link, router } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addItem, createTrip, loadMyTrips, PlanLimitError } from '@/lib/api';
import { daysUntil } from '@/lib/dates';
import { slug } from '@/lib/discover';
import type { Heartable } from '@/lib/hearts';
import { canEditTrip, selectCurrentUser, selectMyTrips, useStore, type State } from '@/lib/store';
import { addTripResource, isResourceKind, RESOURCE_LABEL, tripsWith, type ResourceKind } from '@/lib/trip-resources';
import type { ItineraryItem, Trip } from '@/lib/types';

import { ItemSheet } from './itinerary-views';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/**
 * Save to a trip: keeps a guide, neighbourhood, city or sample day with a trip you're planning (the top
 * of its Ideas tab), or puts a place in as an idea. Offered two ways:
 * - right after you tap a Save bookmark, as a quiet bar at the bottom of the screen ("Saved · Add to a
 *   trip"), so saving for later and saving for a trip are one gesture apart;
 * - as a "Save to a trip" link on guide, neighbourhood and day pages (SaveToTripLink).
 */

// ---------- The bar after a save ----------

type Offer = { thing: Heartable; at: number } | null;
let offer: Offer = null;
let picking: Heartable | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Things that can go into a trip from a Save bookmark: places (as ideas) and guides, areas, cities, days. */
const tripSaveable = (t: Heartable) => t.kind === 'place' || isResourceKind(t.kind);

/** Called by the Save bookmark after something is saved: offers to put it in a trip too. */
export function offerTripSave(thing: Heartable) {
  if (!tripSaveable(thing)) return;
  offer = { thing, at: Date.now() };
  emit();
}

/** Opens the trip picker for a thing straight away. */
export function pickTripFor(thing: Heartable) {
  offer = null;
  picking = thing;
  emit();
}

const closePicker = () => {
  picking = null;
  emit();
};

/** Mounted once in the root layout: the bar after a save, and the trip picker. */
export function TripSaveHost() {
  const theme = useTheme();
  const current = useSyncExternalStore(subscribe, () => offer, () => null);
  const pick = useSyncExternalStore(subscribe, () => picking, () => null);
  useEffect(() => {
    if (!current) return;
    const t = setTimeout(() => {
      if (offer === current) {
        offer = null;
        emit();
      }
    }, 7000);
    return () => clearTimeout(t);
  }, [current]);

  return (
    <>
      {current ? (
        <View style={styles.barWrap} pointerEvents="box-none">
          <View style={[styles.bar, { backgroundColor: theme.text }]} accessibilityLiveRegion="polite">
            <LineIcon name="bookmark" color={theme.background} fill={theme.background} size={16} />
            <ThemedText type="small" numberOfLines={1} style={{ color: theme.background, flexShrink: 1 }}>
              Saved {current.thing.name}
            </ThemedText>
            <Pressable onPress={() => pickTripFor(current.thing)} hitSlop={8} accessibilityRole="button">
              <ThemedText type="smallBold" style={{ color: '#7FD8C6' }}>
                Add to a trip
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => {
                offer = null;
                emit();
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Dismiss">
              <LineIcon name="x" color={theme.background} size={14} />
            </Pressable>
          </View>
        </View>
      ) : null}
      {pick ? <TripPicker thing={pick} onClose={closePicker} /> : null}
    </>
  );
}

// ---------- The link on pages ----------

/** "Save to a trip" for a guide, neighbourhood or day page's header. */
export function SaveToTripLink({ thing, label = 'Save to a trip' }: { thing: Heartable; label?: string }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  return (
    <Pressable
      onPress={() => (user ? pickTripFor(thing) : router.push('/sign-in'))}
      hitSlop={8}
      accessibilityRole="button"
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <LineIcon name="luggage" color={theme.text} size={17} />
      <ThemedText type="small" style={{ fontWeight: '600', fontSize: 15 }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

// ---------- The picker ----------

const selectAllItems = (s: State) => s.items;

/** Your trips you can still plan: upcoming or undated first, ones that already go to this place on top. */
export function rankTrips(trips: Trip[], items: ItineraryItem[], where: string | undefined): Trip[] {
  const place = (where ?? '').split(',')[0].trim().toLowerCase();
  const goesThere = (t: Trip) =>
    !!place &&
    [t.title, t.destination ?? '', ...items.filter((i) => i.tripId === t.id).map((i) => `${i.details.location ?? ''} ${i.details.to ?? ''}`)]
      .join(' ')
      .toLowerCase()
      .includes(place);
  const live = trips.filter((t) => !t.endDate || (daysUntil(t.endDate) ?? 0) >= 0);
  const soon = (t: Trip) => (t.startDate ? daysUntil(t.startDate) ?? 9999 : 5000);
  return [...live].sort((a, b) => Number(goesThere(b)) - Number(goesThere(a)) || soon(a) - soon(b));
}

function TripPicker({ thing, onClose }: { thing: Heartable; onClose: () => void }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const allTrips = useStore(selectMyTrips);
  const items = useStore(selectAllItems);
  const trips = rankTrips(
    allTrips.filter((t) => canEditTrip(t, user?.id ?? null)),
    items,
    thing.kind === 'city' ? thing.name : thing.location,
  );
  const resource = isResourceKind(thing.kind);
  const [savedIn, setSavedIn] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tripIds = trips.map((t) => t.id).join(',');
  // Places: already an idea or plan in the trip (by name). Guides etc.: already saved with it.
  const already = resource ? savedIn : new Set(items.filter((i) => slug(i.title) === slug(thing.name)).map((i) => i.tripId));

  useEffect(() => {
    if (user) void loadMyTrips();
  }, [user]);
  useEffect(() => {
    if (!isResourceKind(thing.kind)) return;
    let live = true;
    void tripsWith(thing.kind, thing.key, tripIds ? tripIds.split(',') : []).then((s) => live && setSavedIn(s));
    return () => {
      live = false;
    };
  }, [thing.kind, thing.key, tripIds]);

  const put = async (tripId: string) => {
    if (isResourceKind(thing.kind)) {
      await addTripResource(tripId, { ...thing, kind: thing.kind as ResourceKind });
    } else {
      await addItem(tripId, {
        category: thing.category ?? 'activity',
        subtype: thing.subtype ?? (thing.category === 'stay' ? 'hotel' : 'sight'),
        title: thing.name,
        day: null,
        time: null,
        details: { location: thing.location, photoUrl: thing.photoUrl },
      });
    }
  };

  const save = async (trip: Trip) => {
    setBusy(trip.id);
    setError(null);
    try {
      await put(trip.id);
      setDone({ id: trip.id, title: trip.title });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const startTrip = async () => {
    const where = thing.kind === 'city' ? thing.name : thing.location?.split(',')[0].trim();
    setBusy('new');
    setError(null);
    try {
      const trip = await createTrip({ title: where ? `${where} trip` : 'New trip', visibility: 'private', coverEmoji: '✈️', destination: where });
      await put(trip.id);
      setDone({ id: trip.id, title: trip.title });
    } catch (e) {
      if (e instanceof PlanLimitError) {
        onClose();
        router.push('/pricing');
      } else setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const what = resource ? RESOURCE_LABEL[thing.kind as ResourceKind].toLowerCase() : 'idea';

  return (
    <ItemSheet onClose={onClose}>
      <View style={[styles.panel, { backgroundColor: theme.background }]}>
        <View style={{ gap: 2 }}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            {done ? 'Saved to your trip' : 'Save to a trip'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {done
              ? `${thing.name} is in ${done.title}, at the top of its Ideas.`
              : resource
                ? `Keep ${thing.name} with a trip you're planning. It shows at the top of the trip's Ideas for everyone planning it.`
                : `${thing.name} goes into the trip's Ideas, ready to put on a day.`}
          </ThemedText>
        </View>

        {done ? (
          <View style={styles.doneRow}>
            <Link href={`/trips/${done.id}`} onPress={onClose}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Open {done.title} →
              </ThemedText>
            </Link>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
              <ThemedText type="small" themeColor="textSecondary">
                Done
              </ThemedText>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.list, { borderColor: theme.backgroundSelected }]}>
            {trips.map((t, index) => {
              const has = already.has(t.id);
              const when = t.startDate ? daysUntil(t.startDate) : null;
              return (
                <Pressable
                  key={t.id}
                  disabled={has || !!busy}
                  onPress={() => save(t)}
                  accessibilityRole="button"
                  accessibilityLabel={`Save to ${t.title}`}
                  style={({ pressed }) => [
                    styles.row,
                    index > 0 && { borderTopWidth: 1, borderColor: theme.backgroundSelected },
                    pressed && { backgroundColor: theme.backgroundSelected },
                  ]}>
                  <View style={{ flex: 1, gap: 1 }}>
                    <ThemedText type="smallBold" numberOfLines={1}>
                      {t.title}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      {when === null ? 'No dates yet' : when > 0 ? `In ${when} ${when === 1 ? 'day' : 'days'}` : 'On now'}
                    </ThemedText>
                  </View>
                  <ThemedText type="small" themeColor="textSecondary">
                    {has ? 'Already saved' : busy === t.id ? 'Saving…' : `Add ${what}`}
                  </ThemedText>
                </Pressable>
              );
            })}
            <Pressable
              disabled={!!busy}
              onPress={startTrip}
              accessibilityRole="button"
              style={({ pressed }) => [styles.row, trips.length > 0 && { borderTopWidth: 1, borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundSelected }]}>
              <ThemedText type="smallBold" style={{ color: Accent, flex: 1 }}>
                ＋ New trip
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {busy === 'new' ? 'Starting it…' : trips.length ? '' : 'You have no trips to plan yet'}
              </ThemedText>
            </Pressable>
          </View>
        )}
        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}
      </View>
    </ItemSheet>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as 'absolute',
    left: 0,
    right: 0,
    bottom: Spacing.four,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    zIndex: 50,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderRadius: 14,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    maxWidth: 520,
    boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingHorizontal: Spacing.one, paddingVertical: 2, alignSelf: 'flex-start' },
  panel: { gap: Spacing.three, borderRadius: 18, padding: Spacing.four },
  list: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2 },
  doneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
