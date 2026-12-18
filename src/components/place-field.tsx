import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { searchPlaces, useGeoReady } from '@/lib/geo';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

export type Hint = { label: string; detail?: string; badge?: string; kind?: 'airport' | 'city' | 'region' | 'country' | 'continent'; child?: boolean };

/**
 * A labelled place box ("From", "To") that suggests airports, cities, states, countries (and, with
 * `continents`, continents) as you type. `known` holds place keys that have trips, so those rank first.
 * `extra` adds free-typed places from trips that aren't in the gazetteer ("Bondi"). `idle` is shown when
 * the box is focused and empty, such as your home city.
 */
export function PlaceField({
  label,
  value,
  onChange,
  placeholder,
  continents,
  airports,
  known,
  extra = [],
  idle = [],
  autoFocus,
  inlineHints,
  onPick,
  onSubmit,
}: {
  autoFocus?: boolean;
  /** Suggestions in the flow under the box (inside a SearchDrop), not floating over the page. */
  inlineHints?: boolean;
  /** After a suggestion is picked. */
  onPick?: () => void;
  /** Enter / the keyboard's Search key. */
  onSubmit?: () => void;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  continents?: boolean;
  /** Flights: list a city's airports under it. */
  airports?: boolean;
  known?: Set<string>;
  extra?: string[];
  idle?: Hint[];
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  // The place list loads when the box is first focused.
  const geo = useGeoReady(focused);
  const hints = useMemo(() => {
    if (!focused) return [];
    if (!value.trim()) return idle;
    const places: Hint[] = geo ? searchPlaces(value, { continents, known, airports, limit: airports ? 8 : undefined }) : [];
    const q = value.trim().toLowerCase();
    for (const e of extra) {
      if (places.length >= 6) break;
      if (e.toLowerCase().startsWith(q) && !places.some((p) => p.label.toLowerCase() === e.toLowerCase())) places.push({ label: e });
    }
    // The exact match stays listed (first), so typing "Lisbon" shows Lisbon the city, not only Lisbon District.
    return places;
  }, [focused, geo, value, continents, airports, known, extra, idle]);
  return (
    <View style={styles.wrap}>
      <View style={[styles.box, { borderColor: focused ? theme.textSecondary : theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
          {label}
        </ThemedText>
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          onFocus={() => setFocused(true)}
          autoFocus={autoFocus}
          onSubmitEditing={onSubmit}
          returnKeyType={onSubmit ? 'search' : undefined}
          // Let a tap on a suggestion land before the list goes away.
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          style={[styles.input, { color: theme.text }]}
          accessibilityLabel={label}
        />
        {value ? (
          <Pressable onPress={() => onChange('')} hitSlop={8} accessibilityLabel={`Clear ${label}`}>
            <ThemedText themeColor="textSecondary">✕</ThemedText>
          </Pressable>
        ) : null}
      </View>
      {hints.length > 0 && (
        // Wider than the box, so names and details fit on a line (never wider than the screen).
        <View style={[styles.list, inlineHints ? styles.inline : width < 640 ? styles.phoneList : { minWidth: Math.min(440, width - 32) }, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
          {hints.map((h) => (
            <Pressable
              key={h.label}
              onPress={() => {
                onChange(h.label);
                setFocused(false);
                onPick?.();
              }}
              style={({ pressed }) => [styles.option, h.child ? styles.child : null, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
              <LineIcon name={h.kind === 'airport' ? 'plane' : h.kind === 'country' || h.kind === 'continent' || h.kind === 'region' ? 'globe' : 'pin'} color={theme.textSecondary} size={16} />
              <View style={styles.text}>
                <View style={styles.nameRow}>
                  <ThemedText type="small" style={styles.name}>
                    {h.label}
                  </ThemedText>
                  {h.badge ? (
                    <View style={[styles.badge, { backgroundColor: theme.backgroundSelected }]}>
                      <ThemedText type="small" style={styles.badgeText}>
                        {h.badge}
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
                {h.detail ? (
                  <ThemedText type="small" themeColor="textSecondary" style={styles.detail}>
                    {h.detail}
                  </ThemedText>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 220, zIndex: 10 },
  box: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two + 2 },
  label: { minWidth: 36, flexShrink: 0 },
  input: { flex: 1, minWidth: 0, fontSize: 16, paddingVertical: 2, outlineStyle: 'none' } as object,
  // Phones: exactly under the box, so it never runs off the right edge.
  phoneList: { left: 0, right: 0 },
  list: { position: 'absolute', top: '100%', left: Spacing.three, marginTop: 4, borderWidth: 1, borderRadius: 14, paddingVertical: Spacing.one, zIndex: 20 },
  inline: { position: 'relative', top: 0, left: 0, marginTop: Spacing.one, borderWidth: 0, paddingVertical: 0 },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  child: { paddingLeft: Spacing.three + 22 },
  text: { flex: 1, minWidth: 0, gap: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  name: { fontWeight: '600' },
  detail: { flexShrink: 1, fontSize: 12 },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  badgeText: { fontSize: 11, fontWeight: '600' },
});
