import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { originCode } from '@/lib/fares';
import { resolvePlace } from '@/lib/geo';

const POPULAR = ['LHR', 'CDG', 'FCO', 'NRT', 'CUN', 'HNL', 'LIS', 'JFK', 'BCN', 'MEX'];
const RECENT_KEY = 'gmt.recentFlightSearches';
type Recent = { from: string; to: string };

function readRecent(): Recent[] {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return [];
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((r) => r && typeof r.from === 'string' && typeof r.to === 'string').slice(0, 4) : [];
  } catch {
    return [];
  }
}

/** Keeps the last few routes searched on this device, newest first. */
export function rememberSearch(from: string, to: string) {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return;
  try {
    const next = [{ from, to }, ...readRecent().filter((r) => !(r.from === from && r.to === to))].slice(0, 4);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or blocked; recent searches are a nicety.
  }
}

const placeName = (code: string) => (resolvePlace(code)?.label ?? code).replace(/\s*\(.*\)$/, '');

/** What the page shows until the first search: a nudge, popular routes from the traveller's airport, and recent searches. */
export function FlightSearchEmpty({ from, onPick, onRoute }: { from: string; onPick: (code: string) => void; onRoute: (from: string, to: string) => void }) {
  const theme = useTheme();
  const [recent, setRecent] = useState<Recent[]>([]);
  useEffect(() => setRecent(readRecent()), []);
  const origin = originCode(from) ?? (/^[A-Za-z]{3}$/.test(from.trim()) ? from.trim().toUpperCase() : undefined);
  const popular = POPULAR.filter((c) => c !== origin).slice(0, 8);
  const chip = (label: string, onPress: () => void, key: string) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.chip,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: hovered ? theme.textSecondary : theme.backgroundSelected,
        },
      ]}
    >
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
  return (
    <View style={{ gap: Spacing.three }}>
      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText style={{ fontSize: 28 }}>✈️</ThemedText>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">Where to? Pick a route above and search.</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            We list every flight, then you book with the airline or Aviasales.
          </ThemedText>
        </View>
      </View>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundElement,
            flexDirection: 'column',
            alignItems: 'flex-start',
          },
        ]}
      >
        <ThemedText type="smallBold">{origin ? `Popular from ${placeName(origin)}` : 'Popular places to fly'}</ThemedText>
        <View style={styles.chips}>{popular.map((c) => chip(`${placeName(c)} · ${c}`, () => onPick(c), c))}</View>
      </View>
      {recent.length ? (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.backgroundElement,
              flexDirection: 'column',
              alignItems: 'flex-start',
            },
          ]}
        >
          <ThemedText type="smallBold">Recent searches</ThemedText>
          <View style={styles.chips}>{recent.map((r) => chip(`${r.from} → ${r.to}`, () => onRoute(r.from, r.to), r.from + r.to))}</View>
        </View>
      ) : null}
      <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText style={{ fontSize: 28 }}>🏷️</ThemedText>
        {/* Wide enough to read in one or two lines; on narrow screens the button drops under it. */}
        <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
          <ThemedText type="smallBold">Not sure where to go?</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Browse the cheapest fares right now.
          </ThemedText>
        </View>
        <Button label="See flight deals" variant="secondary" onPress={() => router.push('/flights/deals')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, padding: Spacing.three, borderRadius: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: 999, borderWidth: 1 },
});
