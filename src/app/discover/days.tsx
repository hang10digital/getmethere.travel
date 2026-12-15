import { useState } from 'react';
import { View } from 'react-native';

import { DayPreview } from '@/components/city-ui';
import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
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
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { Spacing } from '@/constants/theme';

const SORTS: { value: LibrarySort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
];
const PACES: { value: DayPace; label: string }[] = [
  { value: 'easy', label: 'Easy (2 or 3 stops)' },
  { value: 'full', label: 'Full (4 or 5)' },
  { value: 'packed', label: 'Packed (6 or more)' },
];
const dayKey = (d: SampleDay) => `${d.cityKey}|${d.id}`;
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
  const ai = useAiSearch<LibrarySort, SampleDay>({
    page: 'days',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'days',
      load: async (v, s) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const r = await searchDays({ to: typeof v.to === 'string' ? v.to.trim() : '', styles: arr('style'), paces: arr('pace') as DayPace[], sort: s as LibrarySort }, 0, AI_JUDGE_MAX);
        return r.days;
      },
      id: dayKey,
      label: (d) => [d.title, `in ${d.cityKey}`, `stops: ${d.items.slice(0, 8).map((i) => i.title).join(', ')}`].join(' · '),
    },
  });
  // While the AI's answer is showing, only the days that really fit, best picks first.
  const fit = ai.matchedItems;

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
        count={fit ? fit.length : found.total}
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
      {!fit && !found.loading && found.total === 0 && (
        <ThemedText themeColor="textSecondary">{filtered ? 'No days like that yet. Try a wider place, or fewer filters.' : 'No sample days yet.'}</ThemedText>
      )}
      {fit ? (
        <>
          <AiPicksHead ai={ai} noun="days" />
          <CardGrid>
            {fit.map((d) => (
              <View key={dayKey(d)} style={{ flex: 1, gap: Spacing.one }}>
                {ai.whyOf(dayKey(d)) ? <PickWhy why={ai.whyOf(dayKey(d))!} /> : null}
                <DayPreview day={d} showCity />
              </View>
            ))}
          </CardGrid>
          {!fit.length ? <ThemedText themeColor="textSecondary">Nothing here fits that question. Try asking it another way.</ThemedText> : null}
        </>
      ) : (
        <>
          <CardGrid>
            {found.rows.map((d) => (
              <DayPreview key={dayKey(d)} day={d} showCity />
            ))}
          </CardGrid>
          <ShowMore shown={found.rows.length} total={found.total} noun="days" onPress={found.more} />
        </>
      )}
    </Screen>
  );
}
