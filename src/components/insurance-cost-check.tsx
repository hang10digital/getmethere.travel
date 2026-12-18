import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { estimateInsurance } from '@/lib/insurance-costs';

const COSTS = [2000, 5000, 10000, 20000];
const DAYS = [7, 14, 30];
const usd = (n: number) => `$${(Math.round(n / 5) * 5).toLocaleString('en-US')}`;
const range = ([a, b]: [number, number]) => `${usd(a)}–${usd(b)}`;

/** "What will travel insurance cost me?": prepaid trip cost and length → typical prices by kind of plan (insurance-costs.ts). */
export function InsuranceCostCheck() {
  const theme = useTheme();
  const [cost, setCost] = useState(5000);
  const [days, setDays] = useState(14);
  const e = estimateInsurance(cost, days);
  const lines = [
    { label: 'Medical only (no cancellation)', value: `about ${usd(e.medical)}`, note: 'Doctors and hospitals abroad. Nothing back if you cancel.' },
    { label: 'Comprehensive', value: range(e.comprehensive), note: `Cancellation, medical, bags and delays. About ${usd(e.typical)} at the 6% average.` },
    { label: 'Comprehensive + cancel for any reason', value: range(e.withCfar), note: `Pays ${range(e.cfarBack)} back if you cancel for any reason, 48+ hours before you leave.` },
  ];
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">What will travel insurance cost me?</ThemedText>
      <View style={styles.q}>
        <ThemedText type="small" themeColor="textSecondary">
          Prepaid, non-refundable trip cost
        </ThemedText>
        <Row style={styles.chips}>
          {COSTS.map((c) => (
            <Chip key={c} label={usd(c)} selected={cost === c} onPress={() => setCost(c)} />
          ))}
        </Row>
      </View>
      <View style={styles.q}>
        <ThemedText type="small" themeColor="textSecondary">
          Trip length
        </ThemedText>
        <Row style={styles.chips}>
          {DAYS.map((d) => (
            <Chip key={d} label={`${d} days`} selected={days === d} onPress={() => setDays(d)} />
          ))}
        </Row>
      </View>
      {lines.map((l) => (
        <View key={l.label} style={[styles.line, { borderTopColor: theme.backgroundSelected }]}>
          <Row style={{ justifyContent: 'space-between', gap: Spacing.two }}>
            <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
              {l.label}
            </ThemedText>
            <ThemedText type="smallBold">{l.value}</ThemedText>
          </Row>
          <ThemedText type="small" themeColor="textSecondary">
            {l.note}
          </ThemedText>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Typical prices from Squaremouth’s 2026 figures. Your age, destination and the cover limits you pick move the price.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  q: { gap: Spacing.one },
  chips: { gap: Spacing.two, flexWrap: 'wrap' },
  line: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two, gap: 2 },
});
