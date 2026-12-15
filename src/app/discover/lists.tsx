import { useState } from 'react';
import { View } from 'react-native';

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

  return (
    <Screen>
      <TripTabs active="lists" intro="Travellers' favourite spots, ranked and explained. Find one for where you're going." />
      <WhereField value={to} onChange={setTo} />
      <FilterBar count={found.total} noun={['list', 'lists']} onClear={to ? () => setTo('') : undefined} sorts={SORTS} sort={sort} onSort={setSort} />
      <ErrorText message={found.error} />
      {!found.loading && found.total === 0 && (
        <ThemedText themeColor="textSecondary">{searching ? 'No lists for there yet. Try a wider place, like a country or continent.' : 'No public lists yet. Make one from any city page.'}</ThemedText>
      )}
      <CardGrid>
        {found.rows.map((l) => (
          <ListCard key={l.id} list={l} showCity />
        ))}
      </CardGrid>
      <View>
        <ShowMore shown={found.rows.length} total={found.total} noun="lists" onPress={found.more} />
      </View>
    </Screen>
  );
}
