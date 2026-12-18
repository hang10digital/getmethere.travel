import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BASIC_FARES } from '@/lib/basic-fares';

import { LineIcon } from './line-icon';

type Need = 'carry' | 'together' | 'change' | 'miles';
const NEEDS: { id: Need; label: string }[] = [
  { id: 'carry', label: 'A full-size carry-on' },
  { id: 'together', label: 'Sitting together' },
  { id: 'change', label: 'Plans might change' },
  { id: 'miles', label: 'Earning miles' },
];

const RED = '#D93F3F';

/**
 * "Should I book basic?": pick the airline and what matters on this trip, and see which of those the cheapest
 * fare leaves out. Rules come from basic-fares.ts, the same rows as the comparison table above it.
 */
export function BasicFareCheck() {
  const theme = useTheme();
  const [code, setCode] = useState('UA');
  const [needs, setNeeds] = useState<Need[]>(['carry', 'together']);
  const f = BASIC_FARES.find((x) => x.code === code) ?? BASIC_FARES[0];
  const toggle = (n: Need) => setNeeds((xs) => (xs.includes(n) ? xs.filter((x) => x !== n) : [...xs, n]));
  // Each need: fine on this fare, or the reason it isn't.
  const lines = NEEDS.filter((n) => needs.includes(n.id)).map((n) => {
    switch (n.id) {
      case 'carry':
        return { label: n.label, ok: f.carryOn, text: f.carryOnText };
      case 'together':
        return f.kidsTogether
          ? { label: n.label, ok: true, warn: true, text: `${f.kidsTogether}. Adults travelling together aren’t guaranteed seats side by side.` }
          : { label: n.label, ok: false, text: `Not guaranteed. ${f.seat}.` };
      case 'change':
        return { label: n.label, ok: f.canChange, warn: f.canChange, text: f.changes };
      case 'miles':
        return { label: n.label, ok: f.earns, warn: f.earns, text: f.miles };
    }
  });
  const misses = lines.filter((l) => !l.ok).length;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Should you book basic?</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {BASIC_FARES.map((x) => (
          <Chip key={x.code} label={x.airline} selected={code === x.code} onPress={() => setCode(x.code)} />
        ))}
      </Row>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">What matters on this trip?</ThemedText>
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {NEEDS.map((n) => (
            <Chip key={n.id} label={n.label} selected={needs.includes(n.id)} onPress={() => toggle(n.id)} />
          ))}
        </Row>
      </View>
      <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }}>
        {lines.length === 0
          ? `${f.fare} on ${f.airline} should be fine`
          : misses === 0
            ? `${f.fare} on ${f.airline} covers what you need`
            : `Book the next fare up on ${f.airline}`}
      </ThemedText>
      {lines.map((l) => (
        <View key={l.label} style={styles.line}>
          <LineIcon name={l.ok ? 'check' : 'x'} color={l.ok ? (l.warn ? '#C98A0C' : Accent) : RED} size={16} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <ThemedText type="smallBold">{l.label}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {l.text}
            </ThemedText>
          </View>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        The next fare up on {f.airline} costs about ${f.gap} more for a domestic round trip, on average. Boarding on {f.fare}: {f.boarding}.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
