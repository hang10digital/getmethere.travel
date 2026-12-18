import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AWARD_NIGHT_RULES } from '@/lib/award-night-rules';

import { LineIcon } from './line-icon';

const NIGHTS = [3, 4, 5, 7, 10, 14];
const RATES = [20000, 40000, 60000, 80000];
const k = (n: number) => `${Math.round(n / 1000).toLocaleString('en-US')}k`;

/**
 * "What will my points stay cost?": pick nights and points a night, see each program's free nights and the points
 * you pay. Rules come from award-night-rules.ts; assumes the same price every night.
 */
export function AwardNightCheck() {
  const theme = useTheme();
  const [nights, setNights] = useState(5);
  const [rate, setRate] = useState(40000);
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">What will my points stay cost?</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {NIGHTS.map((n) => (
          <Chip key={n} label={`${n} nights`} selected={nights === n} onPress={() => setNights(n)} />
        ))}
      </Row>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {RATES.map((r) => (
          <Chip key={r} label={`${k(r)} a night`} selected={rate === r} onPress={() => setRate(r)} />
        ))}
      </Row>
      {AWARD_NIGHT_RULES.map((r) => {
        const free = r.free(nights);
        return (
          <View key={r.id} style={styles.line}>
            <LineIcon name={free ? 'check' : 'info'} color={free ? Accent : theme.textSecondary} size={16} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Row style={{ justifyContent: 'space-between', gap: Spacing.two }}>
                <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
                  {r.program}
                </ThemedText>
                <ThemedText type="smallBold">{k((nights - free) * rate)} points</ThemedText>
              </Row>
              <ThemedText type="small" themeColor="textSecondary">
                {free ? `${free} free night${free > 1 ? 's' : ''}, saving ${k(free * rate)}. ` : 'No free night at this length. '}
                {r.who}.
              </ThemedText>
            </View>
          </View>
        );
      })}
      <ThemedText type="small" themeColor="textSecondary">
        Without a free night you’d pay {k(nights * rate)} points. Hyatt, Accor, Wyndham and Choice have no such deal.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
