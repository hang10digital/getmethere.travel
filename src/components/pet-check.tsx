import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PET_RULES, PET_TRIPS, type PetTrip } from '@/lib/pet-rules';

import { LineIcon } from './line-icon';

const RED = '#D93F3F';
const AMBER = '#C98A0C';

/**
 * "Can my pet fly?": pick the airline and the trip, see whether a pet can ride in the cabin, the fee each way,
 * the carrier limit and what it counts as. Rules come from pet-rules.ts, the same rows as the article's table.
 */
export function PetCheck() {
  const theme = useTheme();
  const [code, setCode] = useState('AS');
  const [trip, setTrip] = useState<PetTrip>('us');
  const r = PET_RULES.find((x) => x.code === code) ?? PET_RULES[0];
  const a = r.trips[trip];
  const head =
    a.ok === 'yes'
      ? `Yes, ${a.fee ?? r.feeText} each way`
      : a.ok === 'some'
        ? `Some routes${a.fee ? `, ${a.fee} each way` : ''}`
        : a.ok === 'no'
          ? 'Not in the cabin'
          : a.ok === 'na'
            ? `${r.airline} doesn’t fly this`
            : `Check with ${r.airline}`;
  const color = a.ok === 'yes' ? Accent : a.ok === 'no' ? RED : AMBER;
  const facts = a.ok === 'yes' || a.ok === 'some'
    ? [
        ['Carrier (inches)', r.carrier],
        ['Counts as', r.countsAs],
        ['Animals', r.animals],
        ['In the hold', r.hold],
      ]
    : [];
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Can my pet fly in the cabin?</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {PET_RULES.map((x) => (
          <Chip key={x.code} label={x.airline} selected={code === x.code} onPress={() => setCode(x.code)} />
        ))}
      </Row>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {PET_TRIPS.map((t) => (
          <Chip key={t.id} label={t.label} selected={trip === t.id} onPress={() => setTrip(t.id)} />
        ))}
      </Row>
      <View style={styles.line}>
        <LineIcon name={a.ok === 'yes' ? 'check' : a.ok === 'no' || a.ok === 'na' ? 'x' : 'info'} color={color} size={20} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }}>
            {head}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {a.text}
          </ThemedText>
        </View>
      </View>
      {facts.map(([k, v]) => (
        <View key={k} style={styles.fact}>
          <ThemedText type="smallBold">{k}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {v}
          </ThemedText>
        </View>
      ))}
      {r.more ? (
        <ThemedText type="small" themeColor="textSecondary">
          {r.more}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  fact: { gap: 2 },
});
