import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airportWhere, resolvePlace, searchPlaces, type Place } from '@/lib/geo';
import { LIMITS } from '@/lib/limits';

import { ThemedText } from './themed-text';
import '@/lib/geo-now';

/** The city a saved home city means, or undefined when it isn't one we know. */
export function homeCityPlace(text: string): Place | undefined {
  const p = text.trim() ? resolvePlace(text, { gazetteer: false }) : undefined;
  return p?.kind === 'city' ? p : undefined;
}

/** The city an airport serves: SAN → San Diego. */
function airportCity(code: string): Place | undefined {
  const w = airportWhere(code);
  return w ? homeCityPlace([w.city, w.region, w.country].filter(Boolean).join(', ')) : undefined;
}

/** Airport codes in a city, biggest first (the city's place keys list them that way). */
export const cityAirportCodes = (p: Place | undefined) => (p ? p.keys.filter((k) => k.startsWith('a:')).map((k) => k.slice(2)) : []);

/**
 * Home city, picked from the same list of cities as trip search and city pages, so "San Diego" here is the
 * San Diego everywhere else. Typing an airport code ("SAN") finds its city too. Under the box: where it is.
 */
export function HomeCityField({ value, onChange }: { value: string; onChange: (v: string, place?: Place) => void }) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const picked = homeCityPlace(value);
  const hints = useMemo(() => {
    if (!focused || !value.trim()) return [];
    const out: Place[] = [];
    for (const p of searchPlaces(value, { limit: 20 })) {
      const city = p.kind === 'city' ? p : p.kind === 'airport' ? airportCity(p.key.slice(2)) : undefined;
      if (city && !out.some((c) => c.key === city.key)) out.push(city);
      if (out.length >= 6) break;
    }
    return out.filter((c) => c.label !== value.trim());
  }, [focused, value]);

  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">Home city</ThemedText>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t)}
        placeholder="Search for your city"
        placeholderTextColor={theme.textSecondary}
        maxLength={LIMITS.homeCity}
        autoCorrect={false}
        autoComplete="off"
        onFocus={() => {
          if (blurTimer.current) clearTimeout(blurTimer.current);
          setFocused(true);
        }}
        // Wait a moment so a tap on a suggestion lands before the list goes away.
        onBlur={() => {
          blurTimer.current = setTimeout(() => setFocused(false), 200);
        }}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
        accessibilityLabel="Home city"
      />
      {hints.length ? (
        <View style={[styles.list, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          {hints.map((c) => (
            <Pressable
              key={c.key}
              onPress={() => {
                onChange(c.label, c);
                setFocused(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${c.name}, ${c.detail}`}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                {c.name}
                <ThemedText type="small" themeColor="textSecondary">
                  {'  '}
                  {c.detail.replace(/^City · /, '')}
                </ThemedText>
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {picked ? picked.detail.replace(/^City · /, '') : value.trim() ? 'Pick your city from the list, or the nearest big one' : ' '}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.one, flexGrow: 1, flexBasis: 0, minWidth: 200 },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  list: { borderWidth: 1, borderRadius: Spacing.two, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});
