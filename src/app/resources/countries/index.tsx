import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { BackLink } from '@/components/hero-top';
import { FilterBar, SearchBox, SearchDrop, SingleSelect } from '@/components/explore-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { ADVISORY_SOURCE, LEVELS, useAdvisories, type AdvisoryLevel } from '@/lib/advisories';
import { countryByCode, flag } from '@/lib/countries';
import { essentialsFor } from '@/lib/country-essentials';
import { countryPath, GUIDE_COUNTRIES, LEVEL_DOT } from '@/lib/country-guide';
import { bestEntry, entryShort } from '@/lib/entry-check';
import { ENTRY_MATRIX_DATE } from '@/lib/entry-matrix';
import { PassportPicker, usePassportChoice } from '@/components/passport-picker';
import { ENTRY_CHECKED } from '@/lib/entry-rules';
import { usePageMeta } from '@/lib/page-meta';
import type { Continent } from '@/lib/places';

const CONTINENTS: Continent[] = ['Europe', 'Asia', 'North America', 'South America', 'Africa', 'Oceania'];

/**
 * Resources → Tools → Countries: every country in one table: the live US travel advisory level, entry rules for a
 * US passport (checked by hand), plug types and which side of the road. Search, continent and level filters;
 * each name opens the country page.
 */
export default function CountriesTable() {
  usePageMeta({ title: 'Travel advisories, visas and plugs by country', description: 'Every country in one table: the live US State Department travel advisory level, visa and entry rules for US passports, plug types and which side of the road.' });
  const adv = useAdvisories();
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<Continent | null>(null);
  const [level, setLevel] = useState<AdvisoryLevel | null>(null);
  const choice = usePassportChoice();
  const passportKey = choice.codes.join(',');
  const passports = useMemo(() => passportKey.split(','), [passportKey]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    // Other passports see the US too (ESTA and visas for visitors).
    const list = passports.includes('US') ? GUIDE_COUNTRIES : [...GUIDE_COUNTRIES, countryByCode('US')!].sort((a, b) => a.name.localeCompare(b.name));
    return list.filter((c) => (!q || c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q) && (!continent || c.continent === continent) && (!level || adv.byCode.get(c.code)?.level === level)).map((c) => {
      const a = adv.byCode.get(c.code);
      const e = essentialsFor(c.code);
      return [
        `${flag(c.code)} [${c.name}](${countryPath(c.code)})`,
        a ? `${LEVEL_DOT[a.level]} ${LEVELS[a.level].short}` : adv.status === 'loading' ? '…' : '–',
        (() => {
          const a = bestEntry(passports, c.code);
          return a ? entryShort(a) : 'Check official sources';
        })(),
        e?.plugs ? `Type ${e.plugs}` : '–',
        e?.left ? 'Left' : e?.plugs ? 'Right' : '–',
      ];
    });
  }, [query, continent, level, adv, passports]);

  return (
    <Screen>
      <ResourcesTabs active="tools" intro="Travel advisories, entry rules, plugs and driving side for every country." />
      <View style={{ gap: Spacing.three }}>
        <BackLink parent={{ label: 'Tools', href: '/resources/tools' }} title="Travel advisories and visas" />
        <ThemedText type="subtitle" style={{ fontSize: 26, lineHeight: 32 }}>
          Travel advisories and visas
        </ThemedText>
        <PassportPicker codes={choice.codes} onChange={choice.set} yours={choice.yours} />
        {/* The same filter bar as Explore: one line on phones, filters in a sheet. */}
        <FilterBar
          search={
            <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
              {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="Search a country" onSubmit={close} />}
            </SearchDrop>
          }
          count={rows.length}
          noun={['country', 'countries']}
          onClear={query || continent || level ? () => { setQuery(''); setContinent(null); setLevel(null); } : undefined}
          sorts={[{ value: 'az', label: 'A to Z' }]}
          sort="az"
          onSort={() => {}}>
          <SingleSelect
            label="Region"
            value={continent ?? ''}
            options={[{ value: '', label: 'All regions' }, ...CONTINENTS.map((c) => ({ value: c, label: c }))]}
            onChange={(v) => setContinent((v || null) as Continent | null)}
          />
          {adv.status === 'ok' ? (
            <SingleSelect
              label="Advisory"
              value={level ?? 0}
              options={[{ value: 0, label: 'Any advisory' }, ...([1, 2, 3, 4] as AdvisoryLevel[]).map((l) => ({ value: l, label: `${LEVEL_DOT[l]} ${LEVELS[l].short}` }))]}
              onChange={(v) => setLevel((v || null) as AdvisoryLevel | null)}
            />
          ) : null}
        </FilterBar>
        {adv.status === 'error' ? (
          <Pressable onPress={() => Linking.openURL(ADVISORY_SOURCE)} accessibilityRole="link">
            <ThemedText type="small" themeColor="textSecondary">
              Live advisory levels didn’t load just now. <ThemedText type="small" style={{ color: Accent }}>See them on travel.state.gov →</ThemedText>
            </ThemedText>
          </Pressable>
        ) : null}
        <InfoTable
          head={['Country', 'US advisory', 'Entry', 'Plugs', 'Drives on'] /* short, so phone cards stay one line per fact; the passport is picked above */}
          flex={[1.4, 1.2, 1.6, 0.8, 0.6]}
          rows={rows}
          note={`Advisory levels are live from the US State Department. Entry rules are for a tourist trip: US passports checked by us (${ENTRY_CHECKED}), other passports from Passport Index data (${ENTRY_MATRIX_DATE}); dual citizens see the easiest way in. Always confirm with the official source before you book.`}
        />
      </View>
    </Screen>
  );
}
