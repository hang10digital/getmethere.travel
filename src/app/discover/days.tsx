import { useState } from 'react';

import { DayPreview } from '@/components/city-ui';
import { AiAnswer, AiSearchBar, useAiSearch } from '@/components/ai-search';
import { FilterBar, MultiSelect, ShowMore } from '@/components/explore-ui';
import { usePagedSearch, WhereField } from '@/components/library-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { TripTabs } from '@/components/trip-tabs';
import { ErrorText, Screen } from '@/components/ui';
import { useDebounced } from '@/hooks/use-debounced';
import { CITY_STYLES, type SampleDay } from '@/lib/discover';
import { searchDays, type DayPace, type LibrarySort } from '@/lib/discover-search';
import { usePageMeta } from '@/lib/page-meta';
import type { AiField } from '@/lib/discover-ai';

const SORTS: { value: LibrarySort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
];
const PACES: { value: DayPace; label: string }[] = [
  { value: 'easy', label: 'Easy (2 or 3 stops)' },
  { value: 'full', label: 'Full (4 or 5)' },
  { value: 'packed', label: 'Packed (6 or more)' },
];
const STYLE_OPTIONS = CITY_STYLES.map((s) => ({ value: s as string, label: s }));

/** Discover → Sample days: real days from travellers' trips in every city, most saved first. */
export default function DiscoverDaysScreen() {
  usePageMeta({ title: 'Sample days from real trips', description: 'Real days from travellers’ itineraries, stop by stop, in every city. Add any of them to your trip.' });
  const [to, setTo] = useState('');
  const [styles, setStyles] = useState<string[]>([]);
  const [paces, setPaces] = useState<DayPace[]>([]);
  const [sort, setSort] = useState<LibrarySort>('popular');
  const where = useDebounced(to);
  const search = { to: where.trim(), styles, paces, sort };
  const found = usePagedSearch<SampleDay>(JSON.stringify(search), async (offset, limit) => {
    const r = await searchDays(search, offset, limit);
    return { rows: r.days, total: r.total };
  });
  const filtered = !!(to || styles.length || paces.length);
  // ✨ AI search: the question becomes Where, Style and Pace.
  const aiFields: AiField[] = [
    { key: 'to', label: 'Where', kind: 'text', hint: 'One city, country or continent, or one word that is in the day ("museums", "hike"). One place or word only', get: () => to, set: setTo },
    { key: 'style', label: 'Style', kind: 'multi', options: STYLE_OPTIONS, get: () => styles, set: setStyles },
    { key: 'pace', label: 'Pace', kind: 'multi', options: PACES, get: () => paces, set: (v) => setPaces(v as DayPace[]) },
  ];
  const ai = useAiSearch({ page: 'days', fields: aiFields, sorts: SORTS, sort, setSort });

  return (
    <Screen>
      <TripTabs active="days" intro="One real day in a place, stop by stop, from travellers' trips. Add any of them to yours." />
      <AiSearchBar
        ai={ai}
        placeholder="Ask: an easy food day in Lisbon"
        ideas={['An easy food day in Lisbon', 'Outdoorsy days in California', 'A packed first day in Tokyo']}
        renderOff={(toggle) => <WhereField value={to} onChange={setTo} accessory={toggle} />}
      />
      <FilterBar
        count={found.total}
        noun={['day', 'days']}
        onClear={
          filtered
            ? () => {
                setTo('');
                setStyles([]);
                setPaces([]);
              }
            : undefined
        }
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <MultiSelect label="Style" values={styles} options={STYLE_OPTIONS} onChange={setStyles} />
        <MultiSelect label="Pace" values={paces} options={PACES} onChange={(v) => setPaces(v as DayPace[])} />
      </FilterBar>
      <AiAnswer ai={ai} />
      <ErrorText message={found.error} />
      {!found.loading && found.total === 0 && (
        <ThemedText themeColor="textSecondary">{filtered ? 'No days like that yet. Try a wider place, or fewer filters.' : 'No sample days yet.'}</ThemedText>
      )}
      <CardGrid>
        {found.rows.map((d) => (
          <DayPreview key={`${d.cityKey}|${d.id}`} day={d} showCity />
        ))}
      </CardGrid>
      <ShowMore shown={found.rows.length} total={found.total} noun="days" onPress={found.more} />
    </Screen>
  );
}
