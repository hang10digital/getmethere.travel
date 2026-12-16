import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { countryByCode, flag, searchCountries } from '@/lib/countries';

/**
 * Pick one country for a Resources tool: the current pick, a few quick chips and a search box. `only` limits
 * search results to countries the tool has data for.
 */
export function CountryPick({ label, value, onChange, quick = [], only }: { label: string; value: string; onChange: (code: string) => void; quick?: string[]; only?: (code: string) => boolean }) {
  const [query, setQuery] = useState('');
  const hits = query.trim().length > 1 ? searchCountries(query, 12).filter((c) => !only || only(c.code)).slice(0, 6) : [];
  const c = countryByCode(value);
  return (
    <View style={{ gap: Spacing.two, flex: 1, minWidth: 260 }}>
      <ThemedText type="smallBold">
        {label}: {flag(value)} {c?.name ?? value}
      </ThemedText>
      {quick.length ? (
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {quick.map((q) => (
            <Chip key={q} label={`${flag(q)} ${countryByCode(q)?.name ?? q}`} selected={q === value} onPress={() => onChange(q)} />
          ))}
        </Row>
      ) : null}
      <SearchBox value={query} onChange={setQuery} placeholder="Search a country" compact />
      {hits.length ? (
        <View style={{ gap: Spacing.one }}>
          {hits.map((h) => (
            <Pressable
              key={h.code}
              onPress={() => {
                onChange(h.code);
                setQuery('');
              }}
              accessibilityRole="button">
              <ThemedText style={{ color: Accent }}>
                {flag(h.code)} {h.name}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : query.trim().length > 1 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No country we have data for matches that.
        </ThemedText>
      ) : null}
    </View>
  );
}
