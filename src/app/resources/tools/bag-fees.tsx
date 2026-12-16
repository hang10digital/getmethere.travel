import { useState } from 'react';
import { View } from 'react-native';

import { Callout, PointList } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Chip, Row, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';

/** Online, each way, US domestic economy. Same figures as the "Checked bag fees" comparison (checked Dec 2026). */
const AIRLINES = [
  { code: 'AA', name: 'American', first: 45, second: 55, note: '$5 more each at the airport.' },
  { code: 'UA', name: 'United', first: 45, second: 55, note: 'Prepay at least a day before; $5 more later.' },
  { code: 'DL', name: 'Delta', first: 45, second: 55, note: 'Same price online or at the airport.' },
  { code: 'WN', name: 'Southwest', first: 45, second: 55, note: 'No longer free since May 2025.' },
  { code: 'AS', name: 'Alaska / Hawaiian', first: 45, second: 55, note: 'Cheaper between the Hawaiian islands.' },
  { code: 'B6', name: 'JetBlue', first: 50, second: 70, note: 'Lowest price shown: more on peak days and at the airport.' },
];

const COUNTS = ['0', '1', '2'] as const;

/**
 * Resources → Tools → Bag fee calculator: what checked bags add to a US domestic trip on the big airlines, for
 * everyone and both ways, next to the ways to pay nothing (status, co-brand cards, fares that include bags).
 */
export default function BagFeeTool() {
  usePageMeta({ title: 'Checked bag fee calculator', description: 'Work out what checked bags will cost on American, United, Delta, Southwest, Alaska and JetBlue for your whole group, both ways.' });
  const [code, setCode] = useState('AA');
  const [bags, setBags] = useState<(typeof COUNTS)[number]>('1');
  const [people, setPeople] = useState(2);
  const [round, setRound] = useState<'rt' | 'ow'>('rt');
  const a = AIRLINES.find((x) => x.code === code) ?? AIRLINES[0];
  const perWay = (Number(bags) >= 1 ? a.first : 0) + (Number(bags) >= 2 ? a.second : 0);
  const legs = round === 'rt' ? 2 : 1;
  const total = perWay * people * legs;
  return (
    <Screen>
      <ResourcesTabs active="tools" />
      <ToolPage
        title="Bag fee calculator"
        intro="What checked bags add to a US flight, for everyone, both ways."
        notes={
          <>
            <Callout kind="tip" title="Ways to pay nothing" text="Most airline credit cards give the cardholder (and often a few companions on the same booking) a free first bag. Elite status, premium cabins and many international fares include bags too." />
            <PointList icon="link" items={['[Checked bag fees by airline](/how-to/checked-bag-fees)', '[Carry-on sizes by airline](/how-to/carry-on-sizes)', '[Airline credit cards](/rewards/cards)']} />
            <ThemedText type="small" themeColor="textSecondary">
              US domestic economy, paid online, checked December 2026. Basic Economy and some routes cost a little more; overweight bags (over 50 lb) cost extra.
            </ThemedText>
          </>
        }>
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {AIRLINES.map((x) => (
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
            <Row style={{ gap: Spacing.two }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <Chip key={n} label={String(n)} selected={people === n} onPress={() => setPeople(n)} />
              ))}
            </Row>
          </View>
          <Segmented options={[{ value: 'rt', label: 'Round trip' }, { value: 'ow', label: 'One way' }]} value={round} onChange={setRound} small />
        </Row>
        <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
          <Stat big={`$${total}`} label={`${a.name}, ${people} ${people === 1 ? 'person' : 'people'}, ${round === 'rt' ? 'both ways' : 'one way'}`} />
          <Stat big={`$${perWay}`} label="Per person, each way" />
        </Row>
        <ThemedText type="small" themeColor="textSecondary">
          1st bag ${a.first}, 2nd bag ${a.second}. {a.note}
        </ThemedText>
      </ToolPage>
    </Screen>
  );
}
