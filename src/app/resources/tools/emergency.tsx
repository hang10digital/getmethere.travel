import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Callout, InfoTable, PointList } from '@/components/article-ui';
import { CountryPick } from '@/components/country-pick';
import { SearchBox } from '@/components/explore-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { COUNTRIES, countryByCode, flag } from '@/lib/countries';
import { countryPath } from '@/lib/country-guide';
import { EMERGENCY_SOURCE, emergencyLabel, emergencyNumbers } from '@/lib/emergency-numbers';
import { usePageMeta } from '@/lib/page-meta';

/** The first number in "112 or 999", for the tap-to-call button. */
const dialable = (s: string) => s.split(' or ')[0].replace(/\s/g, '');

/**
 * Resources → Tools → Emergency numbers: the number to call in any country we have (police, ambulance, fire),
 * big and tappable, then every country in a table. Data: src/lib/emergency-numbers.ts (sourced).
 */
export default function EmergencyTool() {
  usePageMeta({ title: 'Emergency numbers by country', description: 'Police, ambulance and fire numbers for 150+ countries, the one number to remember, and what to do if you have no signal or no local SIM.' });
  const [code, setCode] = useState('MX');
  const [q, setQ] = useState('');
  const n = emergencyNumbers(code);
  const c = countryByCode(code);
  const all = useMemo(() => COUNTRIES.filter((x) => emergencyNumbers(x.code)), []);
  const shown = all.filter((x) => !q.trim() || x.name.toLowerCase().includes(q.trim().toLowerCase()));
  const call = (num: string) => Linking.openURL(`tel:${dialable(num)}`).catch(() => undefined);
  const big = (num: string, label: string) => (
    <Pressable onPress={() => call(num)} accessibilityRole="button" accessibilityLabel={`Call ${num}`}>
      <Stat big={num} label={label} />
    </Pressable>
  );
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Emergency numbers"
        intro="Who to call for police, an ambulance or a fire, wherever you are."
        notes={
          <>
            <Callout kind="tip" title="Save it before you go" text="Put the number in your phone with the country name, and your hotel’s address in the local language. In an emergency you won’t want to search for either." />
            <ThemedText type="smallBold">Every country we have</ThemedText>
            <SearchBox value={q} onChange={setQ} placeholder="Search a country" />
            <InfoTable head={['Country', 'Call']} rows={shown.map((x) => [`[${flag(x.code)} ${x.name}](${countryPath(x.code)})`, emergencyLabel(emergencyNumbers(x.code)!)])} note={`From ${EMERGENCY_SOURCE.name}, checked ${EMERGENCY_SOURCE.checked}. Countries where sources disagreed are left out.`} />
            <PointList icon="link" items={['[Scams and safety](/how-to/scams-and-safety)', '[Travel insurance](/how-to/travel-insurance)', '[Travel advisories by country](/resources/countries)']} />
          </>
        }>
        <CountryPick label="Where you’ll be" value={code} onChange={setCode} quick={['MX', 'GB', 'FR', 'IT', 'JP', 'TH']} only={(x) => !!emergencyNumbers(x)} />
        {n ? (
          <View style={{ gap: Spacing.three }}>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              {n.all ? big(n.all, n.police || n.ambulance || n.fire ? 'All emergencies' : 'Police, ambulance and fire') : null}
              {n.police ? big(n.police, 'Police') : null}
              {n.ambulance && n.ambulance === n.fire ? big(n.ambulance, 'Ambulance and fire') : (
                <>
                  {n.ambulance ? big(n.ambulance, 'Ambulance') : null}
                  {n.fire ? big(n.fire, 'Fire') : null}
                </>
              )}
            </Row>
            {n.note ? (
              <ThemedText type="small" themeColor="textSecondary">
                {n.note}
              </ThemedText>
            ) : null}
            <ThemedText type="small" style={{ color: Accent }}>
              On a phone, tap a number to call it.
            </ThemedText>
            <Callout kind="note" title="No local SIM?" text={`Emergency calls work from a roaming phone too. In many countries 112 or 911 also connects from a mobile, but dial ${c?.name ?? 'the country'}’s own number when you can.`} />
          </View>
        ) : (
          <ThemedText themeColor="textSecondary">We don’t list {c?.name ?? 'that country'} yet, because our sources didn’t agree. Ask your hotel, or check the US State Department or your own government’s country page.</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}
