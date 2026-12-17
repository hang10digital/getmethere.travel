import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { FilterBar, MultiSelect, ShowMore } from '@/components/explore-ui';
import { usePagedSearch, WhereField } from '@/components/library-ui';
import { ListCard, newListHref } from '@/components/list-ui';
import { CardGrid } from '@/components/place-card';
import { ThemedText } from '@/components/themed-text';
import { WorldTabs } from '@/components/world-tabs';
import { ErrorText, Screen } from '@/components/ui';
import { useDebounced } from '@/hooks/use-debounced';
import { searchLists, type LibrarySort, type ListKind, type ListMaker, type ListSearch, type ListSize, type ListType } from '@/lib/discover-search';
import type { TravelList } from '@/lib/lists';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { Accent, Spacing } from '@/constants/theme';
import { usePageMeta } from '@/lib/page-meta';
import { LookGroup } from '@/components/look-group';

const SORTS: { value: LibrarySort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
];
const KINDS: { value: ListKind; label: string }[] = [
  { value: 'eat', label: 'Eat & drink' },
  { value: 'see', label: 'See & do' },
  { value: 'stay', label: 'Where to stay' },
];
const SIZES: { value: ListSize; label: string }[] = [
  { value: 'short', label: 'Short (up to 5 places)' },
  { value: 'mid', label: '6 to 10 places' },
  { value: 'long', label: 'Long (11 or more)' },
];
const MAKERS: { value: ListMaker; label: string }[] = [
  { value: 'local', label: 'Locals' },
  { value: 'visitor', label: 'Visitors' },
];
const TYPES: { value: ListType; label: string }[] = [
  { value: 'ranked', label: 'Ranked (top lists)' },
  { value: 'picks', label: 'Picks (in no order)' },
];

/** Discover → Lists: every public list from every city, most saved first. */
export default function DiscoverListsScreen() {
  usePageMeta({ title: 'Travel lists from real travellers', description: 'The best lists of places to eat, drink, see and stay, from travellers in every city.' });
  // ?to=Japan (from a country page's "View all") starts with that place in the To box.
  const params = useLocalSearchParams<{ to?: string }>();
  const [to, setTo] = useState(params.to ?? '');
  const [kinds, setKinds] = useState<ListKind[]>([]);
  const [sizes, setSizes] = useState<ListSize[]>([]);
  const [makers, setMakers] = useState<ListMaker[]>([]);
  const [types, setTypes] = useState<ListType[]>([]);
  const [sort, setSort] = useState<LibrarySort>('popular');
  const where = useDebounced(to);
  const search: ListSearch = { to: where.trim(), kinds, sizes, makers, types, sort };
  const found = usePagedSearch<TravelList>(JSON.stringify(search), async (offset, limit) => {
    const r = await searchLists(search, offset, limit);
    return { rows: r.lists, total: r.total };
  });
  const filtered = !!(to || kinds.length || sizes.length || makers.length || types.length);
  const clear = () => {
    setTo('');
    setKinds([]);
    setSizes([]);
    setMakers([]);
    setTypes([]);
  };
  // ✨ AI search: works out where ("tacos near the beach" → San Diego) and the kind of list.
  const aiFields: AiField[] = [
    {
      key: 'to',
      label: 'Where',
      kind: 'text',
      hint: 'One city, country or continent, or one word that is in the list ("tacos", "rooftop"). One place or word only',
      get: () => to,
      set: setTo,
    },
    { key: 'kind', label: 'Kind', kind: 'multi', options: KINDS, get: () => kinds, set: (v) => setKinds(v as ListKind[]) },
    { key: 'size', label: 'Size', kind: 'multi', options: SIZES, hint: 'Only when the question asks for a short or long list', get: () => sizes, set: (v) => setSizes(v as ListSize[]) },
    { key: 'maker', label: 'Made by', kind: 'multi', options: MAKERS, hint: 'Only when the question asks for locals or visitors', get: () => makers, set: (v) => setMakers(v as ListMaker[]) },
    { key: 'type', label: 'Type', kind: 'multi', options: TYPES, hint: 'Ranked only when the question asks for a ranking or "best"', get: () => types, set: (v) => setTypes(v as ListType[]) },
  ];
  const ai = useAiSearch<LibrarySort, TravelList>({
    page: 'lists',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'lists',
      load: async (v, s) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const q: ListSearch = {
          to: typeof v.to === 'string' ? v.to.trim() : '',
          kinds: arr('kind') as ListKind[],
          sizes: arr('size') as ListSize[],
          makers: arr('maker') as ListMaker[],
          types: arr('type') as ListType[],
          sort: s as LibrarySort,
        };
        return (await searchLists(q, 0, AI_JUDGE_MAX)).lists;
      },
      id: (l) => l.id,
      label: (l) =>
        [l.title, `in ${l.cityKey}`, l.intro?.slice(0, 100) ?? '', l.items.length ? `places: ${l.items.slice(0, 8).map((i) => i.name).join(', ')}` : ''].filter(Boolean).join(' · '),
    },
  });
  // While the AI's answer is showing, only the lists that really fit, best picks first.
  const fit = ai.matchedItems;

  return (
    <Screen>
      <LookGroup>
      <WorldTabs active="lists" intro="Travellers' favourite spots, ranked and explained. Find one for where you're going." />
      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: best taco lists in Mexico"
            ideas={['Best taco lists in Mexico', 'Rooftop bars in Europe', 'Coffee shops in Tokyo']}
            renderOff={(toggle) => <WhereField value={to} onChange={setTo} accessory={toggle} />}
          />
        }
        count={fit ? fit.length : found.total} noun={['list', 'lists']} onClear={filtered ? clear : undefined} sorts={SORTS} sort={sort} onSort={setSort}>
        <MultiSelect label="Kind" values={kinds} options={KINDS} onChange={(v) => setKinds(v as ListKind[])} />
        <MultiSelect label="Made by" values={makers} options={MAKERS} onChange={(v) => setMakers(v as ListMaker[])} />
        <MultiSelect label="Type" values={types} options={TYPES} onChange={(v) => setTypes(v as ListType[])} />
        <MultiSelect label="Size" values={sizes} options={SIZES} onChange={(v) => setSizes(v as ListSize[])} />
      </FilterBar>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Link href={newListHref()}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            ＋ Make a list
          </ThemedText>
        </Link>
      </View>
      <AiAnswer ai={ai} />
      <ErrorText message={found.error} />
      {!fit && !found.loading && found.total === 0 && (
        <ThemedText themeColor="textSecondary">{filtered ? 'No lists like that yet. Try a wider place, or fewer filters.' : 'No public lists yet. Tap Make a list to be the first.'}</ThemedText>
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
      </LookGroup>
    </Screen>
  );
}
