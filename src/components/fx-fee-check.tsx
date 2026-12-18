import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { FX_ROWS } from '@/lib/fx-fees';

import { LineIcon } from './line-icon';

const SPEND = [500, 1000, 2500, 5000];
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/** "What do card fees cost on my trip?": pick what you'll spend abroad, see the fee on each kind of card (fx-fees.ts). */
export function FxFeeCheck() {
  const theme = useTheme();
  const [spend, setSpend] = useState(2500);
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">What do card fees cost on my trip?</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {SPEND.map((s) => (
          <Chip key={s} label={`${usd(s)} abroad`} selected={spend === s} onPress={() => setSpend(s)} />
        ))}
      </Row>
      {FX_ROWS.map((r) => {
        const lo = (spend * r.low) / 100;
        const hi = (spend * r.high) / 100;
        return (
          <View key={r.id} style={styles.line}>
            <LineIcon name={r.high === 0 ? 'check' : 'info'} color={r.high === 0 ? Accent : theme.textSecondary} size={16} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Row style={{ justifyContent: 'space-between', gap: Spacing.two }}>
                <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
                  {r.label}
                </ThemedText>
                <ThemedText type="smallBold">{hi === 0 ? '$0' : lo === hi ? usd(hi) : `${usd(lo)}–${usd(hi)}`}</ThemedText>
              </Row>
              <ThemedText type="small" themeColor="textSecondary">
                {r.note}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
