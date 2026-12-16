import { useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { InfoTable } from '@/components/article-ui';
import { SearchBox } from '@/components/explore-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Chip, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { ADVISORY_SOURCE, LEVELS, useAdvisories, type AdvisoryLevel } from '@/lib/advisories';
import { flag } from '@/lib/countries';
import { essentialsFor } from '@/lib/country-essentials';
import { countryPath, entryLine, GUIDE_COUNTRIES, LEVEL_DOT } from '@/lib/country-guide';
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
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GUIDE_COUNTRIES.filter((c) => (!q || c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q) && (!continent || c.continent === continent) && (!level || adv.byCode.get(c.code)?.level === level)).map((c) => {
      const a = adv.byCode.get(c.code);
      const e = essentialsFor(c.code);
      return [
        `${flag(c.code)} [${c.name}](${countryPath(c.code)})`,
        a ? `${LEVEL_DOT[a.level]} ${LEVELS[a.level].short}` : adv.status === 'loading' ? '…' : '–',
        entryLine(c.code) ?? 'Check official sources',
        e?.plugs ? `Type ${e.plugs}` : '–',
        e?.left ? 'Left' : e?.plugs ? 'Right' : '–',
      ];
    });
  }, [query, continent, level, adv]);

  return (
    <Screen>
      <ResourcesTabs active="tools" intro="Travel advisories, entry rules, plugs and driving side for every country." />
      <View style={{ gap: Spacing.three }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search a country" compact />
        <Row>
          <Chip label="All regions" selected={!continent} onPress={() => setContinent(null)} />
          {CONTINENTS.map((c) => (
            <Chip key={c} label={c} selected={continent === c} onPress={() => setContinent(continent === c ? null : c)} />
          ))}
        </Row>
        {adv.status === 'ok' ? (
          <Row>
            <Chip label="Any advisory" selected={!level} onPress={() => setLevel(null)} />
            {([1, 2, 3, 4] as AdvisoryLevel[]).map((l) => (
              <Chip key={l} label={`${LEVEL_DOT[l]} ${LEVELS[l].short}`} selected={level === l} onPress={() => setLevel(level === l ? null : l)} />
            ))}
          </Row>
        ) : null}
        {adv.status === 'error' ? (
          <Pressable onPress={() => Linking.openURL(ADVISORY_SOURCE)} accessibilityRole="link">
            <ThemedText type="small" themeColor="textSecondary">
              Live advisory levels didn’t load just now. <ThemedText type="small" style={{ color: Accent }}>See them on travel.state.gov →</ThemedText>
            </ThemedText>
          </Pressable>
        ) : null}
        <InfoTable
          head={['Country', 'US travel advisory', 'Entry with a US passport', 'Plugs', 'Drives on']}
          flex={[1.4, 1.2, 1.6, 0.8, 0.6]}
          rows={rows}
          note={`Advisory levels are live from the US State Department. Entry rules are for US passports on a tourist trip, checked ${ENTRY_CHECKED}; other passports, check the IATA Travel Centre. Always confirm with the official source before you book.`}
        />
      </View>
    </Screen>
  );
}
