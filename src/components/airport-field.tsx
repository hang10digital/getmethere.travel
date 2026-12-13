import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LIMITS } from '@/lib/limits';
import { airportByCode, airportLabel, findAirport, searchAirports } from '@/lib/flight-times';

import { ThemedText } from './themed-text';

/**
 * A flight's From or To. Type a code, a city or an airport's name ("Newark", "New York", "EWR") and pick
 * from the airports it suggests; picking stores the airport's code. Under the box: the airport it means.
 */
export function AirportField({
  label,
  value,
  onChange,
  placeholder,
  style,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const picked = /^[A-Za-z]{3}$/.test(value.trim()) ? airportByCode(value.trim()) : null;
  const meant = picked ?? findAirport(value);
  const hints = useMemo(() => (focused && !picked ? searchAirports(value) : []), [focused, picked, value]);

  return (
    <View style={[styles.field, style]}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.textSecondary}
        maxLength={LIMITS.itemPlace}
        autoCorrect={false}
        onFocus={() => {
          if (blurTimer.current) clearTimeout(blurTimer.current);
          setFocused(true);
        }}
        // Wait a moment so a tap on a suggestion lands before the list goes away.
        onBlur={() => {
          blurTimer.current = setTimeout(() => setFocused(false), 200);
        }}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      {hints.length ? (
        <View style={[styles.list, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          {hints.map((a) => (
            <Pressable
              key={a.code}
              onPress={() => {
                onChange(a.code);
                setFocused(false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${a.code}, ${airportLabel(a)}, ${a.city}`}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold" style={styles.code}>
                {a.code}
              </ThemedText>
              <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                {airportLabel(a)}
                <ThemedText type="small" themeColor="textSecondary">
                  {' '}
                  · {a.city}
                </ThemedText>
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {meant ? `${airportLabel(meant)} · ${meant.city}` : value.trim() ? 'Pick an airport from the list' : ' '}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.one, flexGrow: 1, flexBasis: 0, minWidth: 160 },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  list: { borderWidth: 1, borderRadius: Spacing.two, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  code: { width: 36 },
});
