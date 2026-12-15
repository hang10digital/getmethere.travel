import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent } from '@/constants/theme';

/*
 * The plan the trip assistant last added or changed, ringed on the trip page ("✨ Just changed") and scrolled
 * into view, like the AI draft page. One per trip, kept until the next change or an Undo, for this visit only.
 */

let flashed: { tripId: string; itemId: string; n: number } | null = null;
let count = 0;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const emit = () => listeners.forEach((fn) => fn());

/** The assistant just added or changed this plan. */
export const flashPlan = (tripId: string, itemId: string) => {
  flashed = { tripId, itemId, n: ++count };
  emit();
};
/** Undo: take the ring off that plan. */
export const unflashPlan = (itemId: string) => {
  if (flashed?.itemId !== itemId) return;
  flashed = null;
  emit();
};

/** The ringed plan's id on this trip, and a number that changes with each new change (to scroll again). */
export function useFlashedPlan(tripId: string): { itemId: string | null; n: number } {
  const itemId = useSyncExternalStore(subscribe, () => (flashed?.tripId === tripId ? flashed.itemId : null), () => null);
  const n = useSyncExternalStore(subscribe, () => (flashed?.tripId === tripId ? flashed.n : 0), () => 0);
  return { itemId, n };
}

export const justChangedId = (itemId: string) => `just-changed-${itemId}`;

/** Scrolls the ringed plan into view each time a new change lands (web; the page has to show it first). */
export function useScrollToFlashed(itemId: string | null, n: number) {
  useEffect(() => {
    if (!itemId || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const t = setTimeout(() => document.getElementById(justChangedId(itemId))?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350);
    return () => clearTimeout(t);
  }, [itemId, n]);
}

/** The ring and tag around the plan (any view), or the plan as it is. */
export function JustChanged({ itemId, flashedId, children }: { itemId: string; flashedId: string | null; children: ReactNode }) {
  if (itemId !== flashedId) return <>{children}</>;
  return (
    <View nativeID={justChangedId(itemId)} style={[styles.ring, { borderColor: Accent }]}>
      <View style={[styles.tag, { backgroundColor: Accent }]}>
        <ThemedText style={styles.tagText}>✨ Just changed</ThemedText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 2, borderRadius: 16, padding: 3, paddingTop: 14, marginTop: 10 },
  tag: { position: 'absolute', top: -11, left: 12, zIndex: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  tagText: { color: '#ffffff', fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 0.3 },
});
