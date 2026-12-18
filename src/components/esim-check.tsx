import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { cheapestPlan, ESIM_SELLERS, ESIM_USE, planLabel } from '@/lib/esim-prices';

import { LineIcon } from './line-icon';

const DAYS = [3, 5, 7, 10, 15, 30];

/**
 * "Cheapest eSIM for my Europe trip": pick trip length and data use, see each seller's cheapest single plan that
 * covers it, cheapest first. Prices come from esim-prices.ts.
 */
export function EsimCheck() {
  const theme = useTheme();
  const [days, setDays] = useState(7);
  const [use, setUse] = useState('normal');
  const per = ESIM_USE.find((u) => u.id === use)?.gbPerDay ?? 1;
  const gb = Math.round(per * days * 10) / 10;
  const rows = ESIM_SELLERS.map((s) => ({ s, plan: cheapestPlan(s, days, gb) })).sort(
    (a, b) => (a.plan?.price ?? 9999) - (b.plan?.price ?? 9999),
  );
  const best = rows[0]?.plan?.price;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Cheapest eSIM for a trip around Europe</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {DAYS.map((d) => (
          <Chip key={d} label={`${d} days`} selected={days === d} onPress={() => setDays(d)} />
        ))}
      </Row>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {ESIM_USE.map((u) => (
          <Chip key={u.id} label={u.label} selected={use === u.id} onPress={() => setUse(u.id)} />
        ))}
      </Row>
      <ThemedText type="small" themeColor="textSecondary">
        About {gb} GB for the trip ({per} GB a day).
      </ThemedText>
      {rows.map(({ s, plan }) => (
        <View key={s.id} style={styles.line}>
          <LineIcon name={plan && plan.price === best ? 'check' : plan ? 'wifi' : 'x'} color={plan && plan.price === best ? Accent : theme.textSecondary} size={16} />
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Row style={{ justifyContent: 'space-between', gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
                {s.name}
              </ThemedText>
              <ThemedText type="smallBold">{plan ? `$${plan.price % 1 ? plan.price.toFixed(2) : plan.price}` : 'No single plan'}</ThemedText>
            </Row>
            <ThemedText type="small" themeColor="textSecondary">
              {plan ? `${planLabel(plan)}. ` : 'Nothing on its Europe page covers this in one plan. '}
              {s.note}
            </ThemedText>
            {s.partner ? (
              <Pressable onPress={() => openPartner(s.url, 'esim')} accessibilityRole="link" hitSlop={4}>
                <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                  See {s.name} plans ↗
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Europe plans, US dollars, from each seller’s own page in December 2026. Single-country plans can cost less. We may earn a commission on “See plans” links; it doesn’t change the price.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
