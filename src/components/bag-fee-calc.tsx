import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Stat } from '@/components/tool-page';
import { Chip, Row, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BAG_FEES } from '@/lib/bag-fees';

const COUNTS = ['0', '1', '2', '3'] as const;

/**
 * What checked bags add to a US domestic trip for a whole group, both ways: the bag fee calculator on
 * Resources → Tools and inside the "Checked bag fees by airline" article. Figures come from bag-fees.ts.
 */
export function BagFeeCalc({ boxed }: { boxed?: boolean }) {
  const theme = useTheme();
  const [code, setCode] = useState('AA');
  const [bags, setBags] = useState<(typeof COUNTS)[number]>('1');
  const [people, setPeople] = useState(2);
  const [round, setRound] = useState<'rt' | 'ow'>('rt');
  const [when, setWhen] = useState<'ahead' | 'late'>('ahead');
  const a = BAG_FEES.find((x) => x.code === code) ?? BAG_FEES[0];
  const late = when === 'late';
  const first = late ? (a.firstLate ?? a.first) : a.first;
  const second = late ? (a.secondLate ?? a.second) : a.second;
  const n = Number(bags);
  const perWay = (n >= 1 ? first : 0) + (n >= 2 ? second : 0) + (n >= 3 ? (a.third ?? 0) : 0);
  const legs = round === 'rt' ? 2 : 1;
  const total = perWay * people * legs;
  // The same group if everyone paid ahead: what leaving it to the airport costs.
  const aheadPerWay = (n >= 1 ? a.first : 0) + (n >= 2 ? a.second : 0) + (n >= 3 ? (a.third ?? 0) : 0);
  const extra = (perWay - aheadPerWay) * people * legs;
  return (
    <View style={[{ gap: Spacing.three }, boxed && [styles.box, { borderColor: theme.backgroundSelected }]]}>
      {boxed ? <ThemedText type="smallBold">Work out your group’s bag fees</ThemedText> : null}
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        {BAG_FEES.map((x) => (
          <Chip key={x.code} label={x.name} selected={code === x.code} onPress={() => setCode(x.code)} />
        ))}
      </Row>
      <Row style={{ gap: Spacing.four, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Bags each</ThemedText>
          <Segmented options={COUNTS.map((c) => ({ value: c, label: c }))} value={bags} onChange={setBags} small />
        </View>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">People</ThemedText>
          <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
            {[1, 2, 3, 4, 5, 6].map((p) => (
              <Chip key={p} label={String(p)} selected={people === p} onPress={() => setPeople(p)} />
            ))}
          </Row>
        </View>
      </Row>
      <Row style={{ gap: Spacing.three, flexWrap: 'wrap' }}>
        <Segmented options={[{ value: 'rt', label: 'Round trip' }, { value: 'ow', label: 'One way' }]} value={round} onChange={setRound} small />
        <Segmented options={[{ value: 'ahead', label: 'Paid ahead' }, { value: 'late', label: 'Paid late / at airport' }]} value={when} onChange={setWhen} small />
      </Row>
      <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
        <Stat big={`$${total}`} label={`${a.name}, ${people} ${people === 1 ? 'person' : 'people'}, ${round === 'rt' ? 'both ways' : 'one way'}`} />
        <Stat big={`$${perWay}`} label="Per person, each way" />
        {extra > 0 ? <Stat big={`+$${extra}`} label="For not paying ahead" /> : null}
      </Row>
      <ThemedText type="small" themeColor="textSecondary">
        {a.name}: 1st bag ${first}, 2nd ${second}
        {a.third ? `, 3rd $${a.third}` : ''}. {a.note}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four },
});
