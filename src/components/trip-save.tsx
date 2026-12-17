import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { selectCurrentUser, useStore } from '@/lib/store';
import { isResourceKind, type TripSaveable } from '@/lib/trip-resources';
import { askToJoin } from '@/lib/join-prompt';

import { useTabBarSpace } from './main-nav';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { openTripPicker, subscribeTripPick, tripPickerOpened } from './trip-pick-state';

// The picker's code loads the first time it's opened, not with every page (Mark, 2026-12-17: 3-4 s loads).
const TripPickerHost = lazy(() => import('./trip-picker').then((m) => ({ default: m.TripPickerHost })));

/**
 * Save to a trip: keeps a guide, neighbourhood, city or sample day with a trip you're planning (its
 * Resources tab), or puts a place in as an idea. Offered two ways:
 * - right after you tap a Save bookmark, as a quiet bar at the bottom of the screen ("Saved · Add to a
 *   trip"), so saving for later and saving for a trip are one gesture apart;
 * - as a "Save to a trip" link on guide, neighbourhood and day pages (SaveToTripLink).
 */

// ---------- The bar after a save ----------

type Offer = { thing: TripSaveable; at: number } | null;
let offer: Offer = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Things that can go into a trip from a Save bookmark: places (as ideas) and guides, areas, cities, days. */
const tripSaveable = (t: TripSaveable) => t.kind === 'place' || isResourceKind(t.kind);

/** Called by the Save bookmark after something is saved: offers to put it in a trip too. */
export function offerTripSave(thing: TripSaveable) {
  if (!tripSaveable(thing)) return;
  offer = { thing, at: Date.now() };
  emit();
}

/** Opens the trip picker for a thing straight away. */
export function pickTripFor(thing: TripSaveable) {
  offer = null;
  emit();
  const where = thing.kind === 'city' || thing.kind === 'country' ? thing.name : thing.location;
  if (isResourceKind(thing.kind)) {
    openTripPicker({ name: thing.name, where, resource: { ...thing, kind: thing.kind } });
    return;
  }
  openTripPicker({
    name: thing.name,
    where,
    items: [
      {
        category: thing.category ?? 'activity',
        subtype: thing.subtype ?? (thing.category === 'stay' ? 'hotel' : 'sight'),
        title: thing.name,
        day: null,
        time: null,
        details: { location: thing.location, photoUrl: thing.photoUrl },
      },
    ],
  });
}

/** Mounted once in the root layout: the bar after a save, and the trip picker. */
export function TripSaveHost() {
  return (
    <>
      <TripSaveBar />
      <LazyTripPicker />
    </>
  );
}

/** Mounts the picker once something has asked for it, and keeps it (its Undo note outlives the sheet). */
function LazyTripPicker() {
  const opened = useSyncExternalStore(subscribeTripPick, tripPickerOpened, () => false);
  if (!opened) return null;
  return (
    <Suspense fallback={null}>
      <TripPickerHost />
    </Suspense>
  );
}

/**
 * The "Saved X · Add to a trip" bar after a save. The root layout has one; a pop-up (Modal) that has its
 * own Save button shows one too, since the page's bar sits behind the pop-up.
 */
export function TripSaveBar() {
  const theme = useTheme();
  // Clear of the bottom tabs on phones and tablets.
  const tabSpace = useTabBarSpace();
  const current = useSyncExternalStore(subscribe, () => offer, () => null);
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

  return current ? (
        <View style={[styles.barWrap, tabSpace ? { bottom: Spacing.three + tabSpace } : null]} pointerEvents="box-none">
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
      ) : null;
}

// ---------- The link on pages ----------

/** "Save to a trip" for a guide, neighbourhood or day page's header. */
export function SaveToTripLink({ thing, label = 'Save to a trip', quiet }: { thing: TripSaveable; label?: string; quiet?: boolean }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  // `quiet`: the small grey version for a meta line (a guide's "Updated … · 5 min read" row).
  const color = quiet ? theme.textSecondary : theme.text;
  return (
    <Pressable
      onPress={() => (user ? pickTripFor(thing) : askToJoin({ reason: 'add', name: thing.name, persist: { kind: 'pick', thing } }))}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <LineIcon name={quiet ? 'plus' : 'luggage'} color={color} size={quiet ? 14 : 17} />
      <ThemedText type="small" themeColor={quiet ? 'textSecondary' : undefined} style={quiet ? { fontWeight: '600' } : { fontWeight: '600', fontSize: 15 }}>
        {label}
      </ThemedText>
    </Pressable>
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
});
