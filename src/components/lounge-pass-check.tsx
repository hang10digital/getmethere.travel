import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { DAY_PASSES, PP_TIERS, ppCost } from '@/lib/lounge-passes';

const VISITS = [1, 2, 3, 5, 8, 10, 15, 20, 25];

/**
 * "Which lounge pass is cheapest?": pick how many lounge visits a year and compare Priority Pass tiers with
 * buying airline day passes. Prices come from lounge-passes.ts.
 */
export function LoungePassCheck() {
  const theme = useTheme();
  const [visits, setVisits] = useState(3);
  const day = [...DAY_PASSES].filter((d) => d.price > 0).sort((a, b) => a.price - b.price)[0];
  const cheapestDay = day.price;
  const options = [
    ...PP_TIERS.map((t) => ({ label: `Priority Pass ${t.name}`, cost: ppCost(t, visits), note: t.included ? `${t.included} visits included, then $38` : '$38 a visit' })),
    { label: `${day.club} day passes`, cost: cheapestDay * visits, note: `$${cheapestDay} a visit, only when you fly ${day.name}` },
  ].sort((a, b) => a.cost - b.cost);
  const max = Math.max(...options.map((o) => o.cost));
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Lounge visits a year (just you)</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {VISITS.map((v) => (
          <Chip key={v} label={String(v)} selected={visits === v} onPress={() => setVisits(v)} />
        ))}
      </Row>
      <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }}>
        Cheapest: {options[0].label}, ${options[0].cost.toLocaleString('en-US')} a year
      </ThemedText>
      {options.map((o, i) => (
        <View key={o.label} style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between', gap: Spacing.two }}>
            <ThemedText type={i === 0 ? 'smallBold' : 'small'} style={{ flexShrink: 1 }}>
              {o.label}
            </ThemedText>
            <ThemedText type="smallBold">${o.cost.toLocaleString('en-US')}</ThemedText>
          </Row>
          <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
            <View style={[styles.fill, { width: `${Math.max(4, (o.cost / max) * 100)}%`, backgroundColor: i === 0 ? Accent : theme.textSecondary }]} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {o.note}
          </ThemedText>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Priority Pass prices from 6 January 2027. Check your cards first: many include Priority Pass or club visits for free.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
