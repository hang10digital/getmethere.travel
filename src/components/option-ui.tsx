import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

/**
 * A set of options on a day: two or three alternatives for the same slot, framed together so it's clear
 * only one will happen. The client picks one from their link (or the planner picks for them).
 */
export function OptionsBox({ count, note, children }: { count: number; note?: string; children: ReactNode }) {
  return (
    <View style={[styles.box, { borderColor: Accent + '88' }]}>
      <View style={styles.head}>
        <LineIcon name="sliders" color={Accent} size={14} />
        <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
          {count} options · pick one
        </ThemedText>
        {note ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
            {note}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ gap: Spacing.two }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 16, padding: Spacing.two, gap: Spacing.two },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap', paddingHorizontal: Spacing.one },
});
