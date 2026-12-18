import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Field, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BUDGET_BAGS, fitsFree } from '@/lib/budget-bags';

import { LineIcon } from './line-icon';

const num = (s: string) => Math.max(0, Number(s.replace(',', '.').replace(/[^\d.]/g, '')) || 0);

/** "Does my bag fly free on Europe's budget airlines?": three sides in cm → free under-seat bag yes/no per airline (budget-bags.ts). */
export function BudgetBagCheck() {
  const theme = useTheme();
  const [sides, setSides] = useState(['40', '30', '20']);
  const bag = sides.map(num);
  const ready = bag.every((n) => n > 0);
  const set = (i: number) => (v: string) => setSides((s) => s.map((x, j) => (j === i ? v : x)));
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Does my bag fly free on Europe’s budget airlines?</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {['Height (cm)', 'Width (cm)', 'Depth (cm)'].map((label, i) => (
          <Field key={label} width={100} label={label} value={sides[i]} onChangeText={set(i)} keyboardType="decimal-pad" maxLength={5} />
        ))}
      </Row>
      {ready
        ? BUDGET_BAGS.map((a) => {
            const ok = fitsFree(bag, a.free);
            return (
              <View key={a.code} style={styles.line}>
                <LineIcon name={ok ? 'check' : 'x'} color={ok ? Accent : theme.textSecondary} size={16} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <ThemedText type="smallBold">
                    {a.name}: {ok ? 'free under the seat' : 'too big to go free'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Free bag {a.free.join(' × ')} cm{a.kg !== 'Not set' ? `, ${a.kg}` : ''}.{ok ? '' : ` Bigger bag: ${a.cabin}.`}
                  </ThemedText>
                </View>
              </View>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
