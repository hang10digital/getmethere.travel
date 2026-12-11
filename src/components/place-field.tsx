import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { suggest } from '@/lib/explore';

import { ThemedText } from './themed-text';

/** A labelled place box ("From", "To") that suggests matching cities, countries and continents as you type. */
export function PlaceField({
  label,
  value,
  onChange,
  placeholder,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: string[];
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const hints = focused ? suggest(options, value) : [];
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
        <View style={[styles.list, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
          {hints.map((h) => (
            <Pressable
              key={h}
              onPress={() => {
                onChange(h);
                setFocused(false);
              }}
              style={({ pressed }) => [styles.option, pressed ? { backgroundColor: theme.backgroundElement } : null]}>
              <ThemedText type="small">{h}</ThemedText>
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
  label: { width: 36 },
  input: { flex: 1, fontSize: 16, paddingVertical: 2, outlineStyle: 'none' } as object,
  list: { position: 'absolute', top: '100%', left: Spacing.three, right: Spacing.three, marginTop: 4, borderWidth: 1, borderRadius: 14, paddingVertical: Spacing.one, zIndex: 20 },
  option: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});
