import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { ThemedText } from '@/components/themed-text';
import { Stat } from '@/components/tool-page';
import { Chip, Field, Row, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineHref, airlineInfo } from '@/lib/airline-guide';
import { bagFits, CARRY_ON_CHECKED, CARRY_ON_LIMITS, CM_PER_IN, dimsLabel } from '@/lib/carry-on';

const PRESETS: { label: string; inches: [number, number, number] }[] = [
  { label: '22 × 14 × 9 in', inches: [22, 14, 9] },
  { label: '24 × 16 × 10 in', inches: [24, 16, 10] },
  { label: 'Backpack 18 × 13 × 8 in', inches: [18, 13, 8] },
];

const num = (s: string) => Number(s.replace(',', '.').replace(/[^\d.]/g, '')) || 0;
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Will this bag fit? Three sides in inches or cm against every US airline's carry-on and personal item limits
 * (carry-on.ts): the carry-on size checker on Resources → Tools and inside the carry-on sizes article.
 */
export function CarryOnChecker({ boxed }: { boxed?: boolean }) {
  const theme = useTheme();
  const [unit, setUnit] = useState<'in' | 'cm'>('in');
  const [dims, setDims] = useState(['22', '14', '9']);
  const inches = dims.map((d) => (unit === 'cm' ? num(d) / CM_PER_IN : num(d)));
  const ready = inches.every((v) => v > 0);
  const switchUnit = (u: 'in' | 'cm') => {
    if (u === unit) return;
    setDims(dims.map((d) => String(round1(u === 'cm' ? num(d) * CM_PER_IN : num(d) / CM_PER_IN))));
    setUnit(u);
  };
  const carry = ready ? CARRY_ON_LIMITS.filter((a) => bagFits(inches, a.carryOn)) : [];
  const personal = ready ? CARRY_ON_LIMITS.filter((a) => a.personal && bagFits(inches, a.personal)) : [];
  return (
    <View style={[{ gap: Spacing.three }, boxed && [styles.box, { borderColor: theme.backgroundSelected }]]}>
      {boxed ? <ThemedText type="smallBold">Will your bag fit?</ThemedText> : null}
      <Segmented options={[{ value: 'in', label: 'Inches' }, { value: 'cm', label: 'Centimetres' }]} value={unit} onChange={switchUnit} small />
      <Row style={{ gap: Spacing.three, flexWrap: 'wrap' }}>
        {['Height', 'Width', 'Depth'].map((label, i) => (
          <Field key={label} width={120} label={`${label} (${unit})`} value={dims[i]} onChangeText={(v) => setDims(dims.map((d, j) => (j === i ? v : d)))} keyboardType="decimal-pad" maxLength={5} />
        ))}
      </Row>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {PRESETS.map((p) => (
          <Chip
            key={p.label}
            label={p.label}
            selected={unit === 'in' && dims.map(num).join() === p.inches.join()}
            onPress={() => {
              setUnit('in');
              setDims(p.inches.map(String));
            }}
          />
        ))}
      </Row>
      {ready ? (
        <View style={{ gap: Spacing.three }}>
          <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
            <Stat big={`${carry.length} of ${CARRY_ON_LIMITS.length}`} label="Airlines that take it as a carry-on" />
            <Stat big={`${personal.length}`} label="Take it as a free personal item" />
          </Row>
          <InfoTable
            head={['Airline', 'Carry-on limit', 'Your bag', 'On the cheapest fare']}
            rows={CARRY_ON_LIMITS.map((a) => [
              airlineInfo(a.code) ? `[${a.name}](${airlineHref(a.code)})` : a.name,
              dimsLabel(a.carryOn),
              a.personal && bagFits(inches, a.personal) ? '✓ Free personal item' : bagFits(inches, a.carryOn) ? '✓ Carry-on' : '✕ Too big',
              a.cheapest,
            ])}
            note={`Limits checked ${CARRY_ON_CHECKED}, wheels and handles included. ${unit === 'cm' ? `Your bag in inches: ${inches.map(round1).join(' × ')}.` : ''}`}
          />
        </View>
      ) : (
        <ThemedText themeColor="textSecondary">Put in all three sides.</ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four },
});
