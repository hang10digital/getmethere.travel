import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Callout, InfoTable } from '@/components/article-ui';
import { SearchBox } from '@/components/explore-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Chip, Field, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { countryByCode, flag } from '@/lib/countries';
import { essentialsFor, TIPPING_CODES, usualTip } from '@/lib/country-essentials';
import { countryPath } from '@/lib/country-guide';
import { usePageMeta } from '@/lib/page-meta';

const countryName = (c: string) => countryByCode(c)?.name;

const PERCENTS = [0, 5, 10, 15, 18, 20];

/**
 * Resources → Tools → Tipping: a tip calculator that starts from the usual restaurant tip in the country you pick
 * (0 where service is included), split between people, then the tipping line for every country we know.
 */
export default function TippingTool() {
  usePageMeta({ title: 'Tipping by country and tip calculator', description: 'How much to tip in restaurants, taxis and bars in 45+ countries, and a calculator that splits the bill.' });
  const [code, setCode] = useState('US');
  const [bill, setBill] = useState('80');
  const [pct, setPct] = useState(usualTip('US'));
  const [people, setPeople] = useState('2');
  const [q, setQ] = useState('');
  const amount = Number(bill.replace(/[^\d.]/g, '')) || 0;
  const n = Math.max(1, Math.round(Number(people) || 1));
  const tip = (amount * pct) / 100;
  const money = (v: number) => v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sorted = useMemo(() => [...TIPPING_CODES].sort((a, b) => (countryName(a) ?? a).localeCompare(countryName(b) ?? b)), []);
  const shown = sorted.filter((c) => !q.trim() || (countryName(c) ?? c).toLowerCase().includes(q.trim().toLowerCase()));
  const pick = (c: string) => {
    setCode(c);
    setPct(usualTip(c));
  };
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Tipping by country"
        intro="What to leave, and a calculator that splits the bill."
        notes={
          <>
            <ThemedText type="smallBold">Every country we cover</ThemedText>
            <SearchBox value={q} onChange={setQ} placeholder="Search a country" />
            <InfoTable head={['Country', 'Usual tip', 'What to know']} flex={[1.2, 0.7, 3]} rows={shown.map((c) => [`[${flag(c)} ${countryName(c) ?? c}](${countryPath(c)})`, usualTip(c) ? `${usualTip(c)}%` : 'None extra', essentialsFor(c)?.tipping ?? ''])} />
            <Callout kind="tip" title="Check the bill first" text="Many countries add a service charge (often 10%). If it’s there, you don’t need to add more. In the US, check for “gratuity included” on group bills." />
          </>
        }>
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Where are you?</ThemedText>
          <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
            {['US', 'CA', 'MX', 'GB', 'FR', 'IT', 'ES', 'DE', 'JP', 'TH', 'AU'].map((c) => (
              <Chip key={c} label={`${flag(c)} ${countryName(c) ?? c}`} selected={code === c} onPress={() => pick(c)} />
            ))}
          </Row>
          <ThemedText type="small" themeColor="textSecondary">
            {essentialsFor(code)?.tipping}
          </ThemedText>
        </View>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <View style={{ width: 180 }}>
            <Field label="Bill" value={bill} onChangeText={setBill} keyboardType="decimal-pad" maxLength={10} />
          </View>
          <View style={{ width: 160 }}>
            <Field label="People" value={people} onChangeText={setPeople} keyboardType="number-pad" maxLength={2} />
          </View>
        </Row>
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {PERCENTS.map((p) => (
            <Chip key={p} label={`${p}%`} selected={pct === p} onPress={() => setPct(p)} />
          ))}
        </Row>
        <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
          <Stat big={money(tip)} label={`Tip (${pct}%)`} />
          <Stat big={money(amount + tip)} label="Total" />
          <Stat big={money((amount + tip) / n)} label={n === 1 ? 'You pay' : `Each of ${n}`} />
        </Row>
      </ToolPage>
    </Screen>
  );
}
