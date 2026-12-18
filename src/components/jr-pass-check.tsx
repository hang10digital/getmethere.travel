import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Stepper } from '@/components/ai-trip-details';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { JR_RIDES, jrPassCheck, yen } from '@/lib/rail-passes';

import { LineIcon } from './line-icon';

/**
 * "Is the JR Pass worth it?": count your bullet train rides (one way each), see what they cost as single tickets
 * against the 7-, 14- and 21-day pass bought on the official site. Fares and prices: rail-passes.ts.
 */
export function JrPassCheck() {
  const theme = useTheme();
  const [counts, setCounts] = useState<Record<string, number>>({ 'tyo-kyo': 1, 'kyo-hij': 1, 'tyo-hij': 1 });
  const { singles, passes } = jrPassCheck(counts);
  const week = passes[0];
  const worth = week.saves > 0;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Is the Japan Rail Pass worth it for my trip?</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Count each one-way bullet train ride. Starts with the classic Tokyo, Kyoto, Hiroshima loop.
      </ThemedText>
      <View style={styles.grid}>
        {JR_RIDES.map((r) => (
          <View key={r.id} style={styles.cell}>
            <Stepper label={`${r.label} · ${yen(r.yen)}`} value={counts[r.id] ?? 0} min={0} max={9} onChange={(n) => setCounts((c) => ({ ...c, [r.id]: n }))} />
          </View>
        ))}
      </View>
      <View style={styles.line}>
        <LineIcon name={worth ? 'check' : 'x'} color={worth ? Accent : theme.textSecondary} size={20} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }}>
            {singles === 0 ? 'Add a ride' : worth ? `The 7-day pass saves ${yen(week.saves)}` : `Single tickets are ${yen(-week.saves)} cheaper`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Single tickets: {yen(singles)}. Pass online: {passes.map((p) => `${p.days} days ${yen(p.price)}`).join(', ')}.
          </ThemedText>
        </View>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Fares are reserved Nozomi seats in regular season. The pass doesn’t cover Nozomi: pass holders ride the Hikari free or buy a Nozomi ticket. Local JR trains you’d take anyway add to the pass’s value.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.three },
  cell: { minWidth: 200, flexGrow: 1, flexBasis: 200, flexShrink: 1 },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
