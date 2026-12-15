import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatTime, usePrefs } from '@/lib/prefs';
import { ThemedText } from './themed-text';

/** Every quarter hour in a day, "00:00" to "23:45". Shown in the person's own 12h/24h choice. */
const STEPS = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);

/** A time button that opens a short scrolling list of times. Value is "HH:MM" (24-hour). */
export function TimeSelect({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const theme = useTheme();
  usePrefs(); // redraw when the 12h/24h choice changes
  const [open, setOpen] = useState(false);
  return (
    <View style={{ position: 'relative', zIndex: open ? 10 : 0 }}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatTime(value)}`}
        style={[styles.btn, { backgroundColor: theme.background, borderColor: open ? Accent : theme.backgroundSelected }]}>
        <ThemedText type="small">{formatTime(value)}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          ▾
        </ThemedText>
      </Pressable>
      {open ? (
        <View style={[styles.list, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
          <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
            {STEPS.map((t) => (
              <Pressable
                key={t}
                onPress={() => {
                  onChange(t);
                  setOpen(false);
                }}
                style={[styles.item, t === value && { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="small" style={t === value ? { fontWeight: '700', color: Accent } : undefined}>
                  {formatTime(t)}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: 9, minWidth: 104 },
  list: { position: 'absolute', top: 44, left: 0, minWidth: 120, borderWidth: 1, borderRadius: 10, zIndex: 20, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  item: { paddingHorizontal: Spacing.three, paddingVertical: 8 },
});
