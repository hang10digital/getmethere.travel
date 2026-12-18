import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ROAMING_PLANS, ROAMING_USE } from '@/lib/phone-roaming';

import { LineIcon } from './line-icon';

const DAYS = [3, 7, 10, 14, 21];
const AMBER = '#C98A0C';

/**
 * "What will my phone cost abroad?": pick trip length and how much data you use, see each big US plan's extra
 * cost and whether its fast data lasts the trip. Rules come from phone-roaming.ts.
 */
export function RoamingCheck() {
  const theme = useTheme();
  const [days, setDays] = useState(7);
  const [use, setUse] = useState('normal');
  const per = ROAMING_USE.find((u) => u.id === use)?.gbPerDay ?? 1;
  const gb = Math.round(per * days * 10) / 10;
  const rows = ROAMING_PLANS.map((p) => ({ p, cost: Math.round(p.cost(days, gb)), enough: p.fastGb(days) >= gb }));
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">What will my phone cost abroad?</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {DAYS.map((d) => (
          <Chip key={d} label={`${d} days`} selected={days === d} onPress={() => setDays(d)} />
        ))}
      </Row>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {ROAMING_USE.map((u) => (
          <Chip key={u.id} label={u.label} selected={use === u.id} onPress={() => setUse(u.id)} />
        ))}
      </Row>
      <ThemedText type="small" themeColor="textSecondary">
        About {gb} GB for the trip ({per} GB a day).
      </ThemedText>
      {rows.map(({ p, cost, enough }) => (
        <View key={p.id} style={styles.line}>
          <LineIcon name={enough ? 'check' : 'info'} color={enough ? Accent : AMBER} size={16} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Row style={{ justifyContent: 'space-between', gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
                {p.carrier} {p.plan}
              </ThemedText>
              <ThemedText type="smallBold">{cost === 0 ? 'Included' : `$${cost}`}</ThemedText>
            </Row>
            <ThemedText type="small" themeColor="textSecondary">
              {enough ? 'Fast data lasts the trip. ' : `Fast data runs out (${p.fastGb(days)} GB), then ${p.after}. `}
              {p.note}
            </ThemedText>
          </View>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Plus taxes, outside Canada and Mexico. AT&T caps day fees at 10 a bill, so a trip across two bills can cost more.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
