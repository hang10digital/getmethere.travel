import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Stepper } from '@/components/ai-trip-details';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { TOLL_PLANS, tollFee } from '@/lib/rental-fees';

const usd = (n: number) => `$${n.toFixed(2).replace(/\.00$/, '')}`;

/**
 * "What will the toll box cost me?": rental days and days on toll roads → each company's toll program fee, against
 * its unlimited plan. Plans and caps: rental-fees.ts. Tolls themselves come on top either way.
 */
export function RentalExtrasCheck() {
  const theme = useTheme();
  const [days, setDays] = useState(7);
  const [tollDays, setTollDays] = useState(3);
  const used = Math.min(tollDays, days);
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">What will the rental company charge for tolls?</ThemedText>
      <View style={styles.row}>
        <Stepper label="Rental days" value={days} min={1} max={30} onChange={setDays} />
        <Stepper label="Days on toll roads" value={used} min={0} max={days} onChange={setTollDays} />
      </View>
      {TOLL_PLANS.map((p) => {
        const fee = tollFee(p, used);
        const flat = p.unlimited ? [p.unlimited[0] * days, p.unlimited[1] * days] : null;
        return (
          <View key={p.company} style={[styles.line, { borderTopColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">
              {p.company} ({p.program}): {used === 0 ? 'no fee' : `${usd(fee)} in fees`}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {p.maxFee !== undefined && p.perUseDay * used > p.maxFee ? `Capped at ${usd(p.maxFee)}. ` : ''}
              {flat ? `Unlimited plan for ${days} days: ${usd(flat[0])}–${usd(flat[1])}, tolls included. ` : ''}
              {p.company.startsWith('Hertz') ? 'Lowest state rate shown; up to $13.99 a day. ' : ''}
              Plus the tolls themselves.
            </ThemedText>
          </View>
        );
      })}
      <ThemedText type="small" themeColor="textSecondary">
        Bring your own toll transponder or pay the toll road online where you can, and keep the car’s toll box switched off.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  line: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.two, gap: 2 },
});
