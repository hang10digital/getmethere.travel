import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { SearchBox } from '@/components/explore-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { countryByCode, flag, searchCountries } from '@/lib/countries';
import { holidayDate, upcoming, useHolidays } from '@/lib/live-tools';
import { usePageMeta } from '@/lib/page-meta';

/** Resources → Tools → Public holidays: the next holidays in any country (live), so you know when things close or fill up. */
export default function HolidaysTool() {
  usePageMeta({ title: 'Public holidays by country', description: 'The next public holidays in any country, so you know when shops close, trains fill up and hotel prices jump.' });
  const [code, setCode] = useState('MX');
  const [query, setQuery] = useState('');
  const hol = useHolidays(code);
  const c = countryByCode(code);
  const hits = query.trim().length > 1 ? searchCountries(query, 6) : [];
  const next = hol.data ? upcoming(hol.data).slice(0, 15) : [];
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage title="Public holidays" intro="When things close, trains fill up and hotel prices jump.">
        <SearchBox value={query} onChange={setQuery} placeholder="Search a country" compact />
        {hits.length ? (
          <View style={{ gap: Spacing.one }}>
            {hits.map((h) => (
              <Pressable key={h.code} onPress={() => { setCode(h.code); setQuery(''); }} accessibilityRole="button">
                <ThemedText style={{ color: Accent }}>
                  {flag(h.code)} {h.name}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        ) : null}
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {flag(code)} {c?.name}
        </ThemedText>
        {hol.status === 'loading' ? <ThemedText themeColor="textSecondary">Loading…</ThemedText> : null}
        {hol.status === 'error' ? <ThemedText themeColor="textSecondary">Holidays didn’t load just now. Try again in a minute.</ThemedText> : null}
        {hol.status === 'ok' && !next.length ? <ThemedText themeColor="textSecondary">We don’t have holidays for {c?.name}.</ThemedText> : null}
        {next.length ? <InfoTable head={['Date', 'Holiday', 'Where']} rows={next.map((h) => [holidayDate(h.date), h.local && h.local !== h.name ? `${h.name} (${h.local})` : h.name, h.national ? 'Whole country' : 'Some regions'])} note="From Nager.Date, a free public holiday database." /> : null}
      </ToolPage>
    </Screen>
  );
}
