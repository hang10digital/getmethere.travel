import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { geocode } from '@/lib/geocode';
import { checkTrip, unknownPlaces, type ExtraCoords, type TripIssue } from '@/lib/trip-check';
import type { ItineraryItem } from '@/lib/types';

/**
 * Trip check for a list of plans. Towns our bundled airport list can't place (Kyoto, Nara) are looked up
 * on the map (cached in the browser), and the check runs again once they're known.
 */
export function useTripCheck(items: ItineraryItem[]): TripIssue[] {
  const unknown = unknownPlaces(items);
  const sig = unknown.join('|');
  const [extra, setExtra] = useState<ExtraCoords>({});
  useEffect(() => {
    const todo = sig ? sig.split('|') : [];
    if (!todo.length) return;
    let live = true;
    void Promise.all(todo.map((n) => geocode(n).then((p) => [n, p ? ([p.lat, p.lng] as [number, number]) : null] as const).catch(() => [n, null] as const))).then((found) => {
      if (live) setExtra((e) => ({ ...e, ...Object.fromEntries(found) }));
    });
    return () => {
      live = false;
    };
  }, [sig]);
  return useMemo(() => checkTrip(items, extra), [items, extra]);
}

const IGNORED_KEY = 'getmethere-trip-check-ignored';

function readIgnored(): Record<string, string[]> {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(IGNORED_KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** Trip check issues someone said are fine on this trip, remembered in this browser. */
export function useIgnoredIssues(tripId: string): [Set<string>, (id: string) => void] {
  const [ignored, setIgnored] = useState<Set<string>>(() => new Set(readIgnored()[tripId] ?? []));
  const add = (id: string) => {
    const next = new Set(ignored).add(id);
    setIgnored(next);
    if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(IGNORED_KEY, JSON.stringify({ ...readIgnored(), [tripId]: [...next].slice(-50) }));
    } catch {
      // storage full: kept for this visit
    }
  };
  return [ignored, add];
}

const ICONS: Record<TripIssue['kind'], string> = { stay: '🛏️', gap: '🧭', clash: '⏰', connection: '✈️', overstay: '🗓️', car: '🚙' };

/**
 * The Trip check card: what's missing or won't work, each with its own fixes (`actions`), plus an optional
 * "Fix all" for the AI. Shows a quiet all-clear line when there's nothing to fix.
 */
export function TripCheckCard({
  issues,
  actions,
  fixAll,
  onDismiss,
  busy,
  allClear = true,
}: {
  issues: TripIssue[];
  /** The buttons for one issue. */
  actions: (issue: TripIssue) => ReactNode;
  /** "Fix all with AI" when there are two or more. */
  fixAll?: { label: string; onPress: () => void };
  /** Hide an issue the traveller knows about (staying with friends, sleeping on a night bus...). */
  onDismiss?: (issue: TripIssue) => void;
  busy?: boolean;
  /** Show "✓ Trip check: looks good" when there's nothing to fix. */
  allClear?: boolean;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(true);
  if (!issues.length) {
    return allClear ? (
      <ThemedText type="small" themeColor="textSecondary">
        <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>✓ Trip check:</ThemedText> every night has a stay, and nothing clashes.
      </ThemedText>
    ) : null;
  }
  const problems = issues.filter((i) => i.level === 'problem').length;
  return (
    <View style={[styles.card, { borderColor: problems ? '#E9B949' : theme.backgroundSelected, backgroundColor: theme.background }]}>
      <View style={styles.head}>
        <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flexShrink: 1, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            ⚠️ Trip check · {issues.length} {issues.length === 1 ? 'thing' : 'things'} to look at {open ? '▴' : '▾'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Gaps people often miss, like a night with nowhere to sleep or no way between two places.
          </ThemedText>
        </Pressable>
        {fixAll && issues.length > 1 ? (
          <Pressable onPress={fixAll.onPress} disabled={busy} accessibilityRole="button" style={[styles.fixAll, { opacity: busy ? 0.5 : 1 }]}>
            <ThemedText type="small" style={{ color: '#ffffff', fontWeight: '700' }}>
              {fixAll.label}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {open
        ? issues.map((i) => (
            <View key={i.id} style={[styles.row, { borderTopColor: theme.backgroundSelected }]}>
              <ThemedText style={{ fontSize: 20, lineHeight: 26 }}>{ICONS[i.kind]}</ThemedText>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <ThemedText type="smallBold">{i.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {i.detail}
                </ThemedText>
                <View style={styles.actions}>
                  {actions(i)}
                  {onDismiss ? (
                    <Pressable onPress={() => onDismiss(i)} accessibilityRole="button" accessibilityLabel={`Ignore: ${i.title}`} hitSlop={6}>
                      <ThemedText type="small" themeColor="textSecondary">
                        It’s fine
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          ))
        : null}
    </View>
  );
}

/** A small link-style action under an issue. */
export function CheckAction({ label, onPress, disabled, strong }: { label: string; onPress: () => void; disabled?: boolean; strong?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" hitSlop={6} style={{ opacity: disabled ? 0.5 : 1 }}>
      <ThemedText type="small" style={{ color: Accent, fontWeight: strong ? '800' : '700' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.three, flexWrap: 'wrap' },
  fixAll: { backgroundColor: Accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  row: { flexDirection: 'row', gap: Spacing.three, borderTopWidth: 1, paddingTop: Spacing.two },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.four, rowGap: Spacing.one, marginTop: Spacing.one },
});
