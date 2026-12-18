import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { searchPlaces, useGeoReady, type Place } from '@/lib/geo';
import { LIMITS } from '@/lib/limits';

import { ThemedText } from './themed-text';

/**
 * Dream destinations: search cities, regions, countries and continents from our own place list and tap
 * one to add it, so "Kyoto" or "Iceland" match the same places everywhere else. Enter adds the top match.
 * Places the list doesn't know (Patagonia, the Northern lights) can still be added as typed.
 */
export function DreamField({ taken, onAdd, disabled, placeholder }: { taken: string[]; onAdd: (label: string) => void; disabled?: boolean; placeholder?: string }) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const have = useMemo(() => new Set(taken.map((t) => t.toLowerCase())), [taken]);
  const q = query.trim();
  const geo = useGeoReady(focused);
  const hints = useMemo(
    () => (focused && q && geo ? searchPlaces(q, { continents: true, limit: 8 }).filter((p) => p.kind !== 'airport' && !have.has(p.label.toLowerCase())).slice(0, 6) : []),
    [focused, q, geo, have],
  );
  const add = (label: string) => {
    onAdd(label);
    setQuery('');
  };
  const exact = hints.some((h) => h.name.toLowerCase() === q.toLowerCase());

  return (
    <View style={{ gap: Spacing.one }}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={() => (hints[0] ? add(hints[0].label) : undefined)}
        editable={!disabled}
        maxLength={LIMITS.dream}
        placeholder={disabled ? 'That’s the most you can add' : (placeholder ?? 'Search a city, region or country')}
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
        onFocus={() => {
          if (blurTimer.current) clearTimeout(blurTimer.current);
          setFocused(true);
        }}
        // Wait a moment so a tap on a suggestion lands before the list goes away.
        onBlur={() => {
          blurTimer.current = setTimeout(() => setFocused(false), 200);
        }}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
        accessibilityLabel="Search dream destinations"
      />
      {hints.length ? (
        <View style={[styles.list, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          {hints.map((p: Place) => (
            <Pressable
              key={p.key}
              onPress={() => add(p.label)}
              accessibilityRole="button"
              accessibilityLabel={`Add ${p.label}`}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                {p.name}
                <ThemedText type="small" themeColor="textSecondary">
                  {'  '}
                  {p.detail}
                </ThemedText>
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                + Add
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
      {focused && q.length > 1 && !exact ? (
        <Pressable onPress={() => add(q)} hitSlop={6} style={{ alignSelf: 'flex-start' }}>
          <ThemedText type="small" themeColor="textSecondary">
            {hints.length ? 'Not listed? ' : 'No place by that name. '}Add “{q}” as typed
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  list: { borderWidth: 1, borderRadius: Spacing.two, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});
