import { useState } from 'react';
import { View } from 'react-native';

import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { FilterBar, ShowMore } from '@/components/explore-ui';
import { usePagedSearch, WhereField } from '@/components/library-ui';
import { ListCard } from '@/components/list-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { TripTabs } from '@/components/trip-tabs';
import { ErrorText, Screen } from '@/components/ui';
import { useDebounced } from '@/hooks/use-debounced';
import { searchLists, type LibrarySort } from '@/lib/discover-search';
import type { TravelList } from '@/lib/lists';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';

const SORTS: { value: LibrarySort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
];

/** Discover → Lists: every public list from every city, most saved first. */
export default function DiscoverListsScreen() {
  usePageMeta({ title: 'Travel lists from real travellers', description: 'The best lists of places to eat, drink, see and stay, from travellers in every city.' });
  const [to, setTo] = useState('');
  const [sort, setSort] = useState<LibrarySort>('popular');
  const where = useDebounced(to);
  const found = usePagedSearch<TravelList>(`${where.trim()}|${sort}`, async (offset, limit) => {
    const r = await searchLists(where, sort, offset, limit);
    return { rows: r.lists, total: r.total };
  });
  const searching = !!where.trim();
  // ✨ AI search: lists only filter by place, so the AI mostly works out where ("tacos near the beach" → San Diego).
  const aiFields: AiField[] = [
    {
      key: 'to',
      label: 'Where',
      kind: 'text',
      hint: 'One city, country or continent, or one word that is in the list ("tacos", "rooftop"). One place or word only',
      get: () => to,
      set: setTo,
    },
  ];
  const ai = useAiSearch<LibrarySort, TravelList>({
    page: 'lists',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'lists',
      load: async (v, s) => (await searchLists(typeof v.to === 'string' ? v.to.trim() : '', s as LibrarySort, 0, AI_JUDGE_MAX)).lists,
      id: (l) => l.id,
      label: (l) =>
        [l.title, `in ${l.cityKey}`, l.intro?.slice(0, 100) ?? '', l.items.length ? `places: ${l.items.slice(0, 8).map((i) => i.name).join(', ')}` : ''].filter(Boolean).join(' · '),
    },
  });
  // While the AI's answer is showing, only the lists that really fit, best picks first.
  const fit = ai.matchedItems;

  return (
    <Screen>
      <TripTabs active="lists" intro="Travellers' favourite spots, ranked and explained. Find one for where you're going." />
      <AiSearchBar
        ai={ai}
        placeholder="Ask: best taco lists in Mexico"
        ideas={['Best taco lists in Mexico', 'Rooftop bars in Europe', 'Coffee shops in Tokyo']}
        renderOff={(toggle) => <WhereField value={to} onChange={setTo} accessory={toggle} />}
      />
      <FilterBar count={fit ? fit.length : found.total} noun={['list', 'lists']} onClear={to ? () => setTo('') : undefined} sorts={SORTS} sort={sort} onSort={setSort} />
      <AiAnswer ai={ai} />
      <ErrorText message={found.error} />
      {!fit && !found.loading && found.total === 0 && (
        <ThemedText themeColor="textSecondary">{searching ? 'No lists for there yet. Try a wider place, like a country or continent.' : 'No public lists yet. Make one from any city page.'}</ThemedText>
      )}
      {fit ? (
        <>
          <AiPicksHead ai={ai} noun="lists" />
          <CardGrid>
            {fit.map((l) => (
              <View key={l.id} style={{ flex: 1, gap: Spacing.one }}>
                {ai.whyOf(l.id) ? <PickWhy why={ai.whyOf(l.id)!} /> : null}
                <ListCard list={l} showCity />
              </View>
            ))}
          </CardGrid>
          {!fit.length ? <ThemedText themeColor="textSecondary">Nothing here fits that question. Try asking it another way.</ThemedText> : null}
        </>
      ) : (
        <>
          <CardGrid>
            {found.rows.map((l) => (
              <ListCard key={l.id} list={l} showCity />
            ))}
          </CardGrid>
          <View>
            <ShowMore shown={found.rows.length} total={found.total} noun="lists" onPress={found.more} />
          </View>
        </>
      )}
    </Screen>
  );
}
