import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ChipRow, Field, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { bumpPay, DBC_CAPS } from '@/lib/passenger-rights';

const LATE: { id: string; label: string; hours: number | null }[] = [
  { id: 'h1', label: 'Under 1 hour', hours: 1 },
  { id: 'h2', label: '1–2 hours', hours: 2 },
  { id: 'h4', label: '2–4 hours', hours: 4 },
  { id: 'h5', label: 'More than 4 hours', hours: 5 },
  { id: 'none', label: 'No new flight', hours: null },
];

/**
 * "Bumped off a US flight: what am I owed?": one-way fare, domestic or leaving the US, and how late the new
 * flight lands → the cash the airline owes under 14 CFR 250.5. Rules: passenger-rights.ts.
 */
export function BumpPayCheck() {
  const theme = useTheme();
  const [fare, setFare] = useState('320');
  const [intl, setIntl] = useState(false);
  const [late, setLate] = useState('h4');
  const pick = LATE.find((l) => l.id === late) ?? LATE[2];
  const amount = Number(fare.replace(/[^\d.]/g, ''));
  const result = amount > 0 ? bumpPay(amount, intl, pick.hours) : null;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Bumped off a US flight: what you’re owed</ThemedText>
      <ChipRow>
        <Chip label="Within the US" selected={!intl} onPress={() => setIntl(false)} />
        <Chip label="Leaving the US" selected={intl} onPress={() => setIntl(true)} />
      </ChipRow>
      <Row>
        <Field width={150} label="One-way fare ($)" value={fare} onChangeText={setFare} keyboardType="decimal-pad" maxLength={6} />
      </Row>
      <ThemedText type="small" themeColor="textSecondary">
        How late does the new flight get you there?
      </ThemedText>
      <ChipRow>
        {LATE.map((l) => (
          <Chip key={l.id} label={l.label} selected={late === l.id} onPress={() => setLate(l.id)} />
        ))}
      </ChipRow>
      {result ? (
        <View style={[styles.result, { borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="subtitle">{result.owed ? `$${result.owed.toLocaleString('en-US')}` : '$0'}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {result.why}
          </ThemedText>
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Type the one-way fare you paid, taxes included.
        </ThemedText>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        {`For passengers who checked in on time and were bumped against their will on flights from US airports with 30+ seats. Caps: $${DBC_CAPS.low.toLocaleString('en-US')} and $${DBC_CAPS.high.toLocaleString('en-US')}. Paid in cash or check the same day; a voucher only if you agree.`}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  result: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.three, gap: Spacing.one },
});
