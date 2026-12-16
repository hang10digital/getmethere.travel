import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { FilterBar, FilterRow, MultiSelect, Pill, SearchBox, SearchDrop, ShowMore, usePaging, usePhone } from '@/components/explore-ui';
import { NothingSaved, useSavedShelves, type Entry } from '@/components/liked-things';
import { filterVotes, useMyVotes, VoteFilterChips, type VoteFilter } from '@/components/my-votes';
import { CardGrid } from '@/components/place-card';
import { Shelf } from '@/components/shelf';
import { ThemedText } from '@/components/themed-text';
import { TripGrid } from '@/components/trip-card';
import { Row, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByName, flag } from '@/lib/countries';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { usePageMeta } from '@/lib/page-meta';
import { selectAuthReady, selectCurrentUser, selectThingStats, useStore, type State } from '@/lib/store';

type Sort = 'recent' | 'name' | 'popular' | 'place';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'recent', label: 'Recently saved' },
  { value: 'name', label: 'A–Z' },
  { value: 'popular', label: 'Most popular' },
  { value: 'place', label: 'Place' },
];
type View_ = 'cards' | 'list';

/** Lowercase and without accents, so "cancun" finds "Cancún". */
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type Filters = { query: string; kinds: string[]; countries: string[]; cities: string[] };

/** The saves that pass the search and filters. */
function pick(entries: Entry[], f: Filters) {
  const q = fold(f.query.trim());
  return entries.filter(
    (e) =>
      (!f.kinds.length || f.kinds.includes(e.kind ?? '')) &&
      (!f.countries.length || f.countries.includes(e.country ?? '')) &&
      (!f.cities.length || f.cities.includes(e.city ?? '')) &&
      (!q || fold(`${e.name} ${e.where} ${e.city ?? ''} ${e.country ?? ''} ${e.about ?? ''}`).includes(q)),
  );
}

/** How popular a save is with everyone: saves, trips it's in and votes; a trip's saves and copies. */
function popularity(e: Entry, s: State) {
  if (!e.stat) return e.likes ?? 0;
  const t = selectThingStats(e.stat.kind, e.stat.key)(s);
  return t ? t.hearts + t.trips + (t.ups - t.downs) : 0;
}

function arrange(entries: Entry[], sort: Sort, s: State) {
  const list = [...entries];
  if (sort === 'name') return list.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'place') return list.sort((a, b) => (a.city ?? a.country ?? '~').localeCompare(b.city ?? b.country ?? '~') || a.name.localeCompare(b.name));
  if (sort === 'popular') return list.sort((a, b) => popularity(b, s) - popularity(a, s) || a.name.localeCompare(b.name));
  return list.sort((a, b) => (b.added ?? '').localeCompare(a.added ?? ''));
}

/**
 * Saved, the second tab of Travel (Trips · Saved · Alerts): everything you've bookmarked on one page (private to
 * you). Search, kind chips, country and city, sort, and a Cards / List switch, plus the ✨ Ask AI switch ("beach
 * things I saved for Mexico"). Your votes sit below, with their own Upvoted / Downvoted filter.
 */
export default function SavedScreen() {
  usePageMeta({ title: 'Saved', description: 'Everything you’ve saved, in one place.' });
  const params = useLocalSearchParams<{ kind?: string }>();
  const user = useStore(selectCurrentUser);
  const phone = usePhone();
  const authReady = useStore(selectAuthReady);
  const snapshot = useStore((s) => s);
  const groups = useSavedShelves();
  const all = groups.flatMap((g) => g.entries);

  const [query, setQuery] = useState('');
  const [kinds, setKinds] = useState<string[]>(params.kind ? params.kind.split(',') : []);
  const [countries, setCountries] = useState<string[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('recent');
  const [view, setView] = useState<View_>('cards');
  const theme = useTheme();
  const myVotes = useMyVotes();
  const [voteFilter, setVoteFilter] = useState<VoteFilter>('all');
  const votes = filterVotes(myVotes.group, voteFilter);
  const voteCount = myVotes.group.entries.length;

  const kindOptions = groups.map((g) => ({ value: g.value, label: g.label }));
  const count = (pickOne: (e: Entry) => string | undefined) => {
    const m = new Map<string, number>();
    for (const e of all) {
      const v = pickOne(e);
      if (v) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };
  const countryOptions = count((e) => e.country).map(([c, n]) => {
    const code = countryByName(c)?.code;
    return { value: c, label: `${code ? `${flag(code)} ` : ''}${c}`, hint: `${n}` };
  });
  // Cities follow the countries picked, so the list stays short.
  const cityOptions = count((e) => (!countries.length || countries.includes(e.country ?? '') ? e.city : undefined)).map(([c, n]) => ({ value: c, label: c, hint: `${n}` }));

  const filters: Filters = { query, kinds, countries, cities };
  const filtered = !!(query.trim() || kinds.length || countries.length || cities.length);
  const clear = () => {
    setQuery('');
    setKinds([]);
    setCountries([]);
    setCities([]);
  };

  // ✨ AI search: the question sets the kind, country and city filters, then the judge keeps what fits.
  const aiFields: AiField[] = [
    { key: 'kind', label: 'Kind', kind: 'multi', options: kindOptions, hint: 'Only the kinds the question asks for ("hotels" = Stays, "restaurants" = Eat & drink, "things to do" = See & do and Experiences)', get: () => kinds, set: setKinds },
    { key: 'country', label: 'Country', kind: 'multi', options: countryOptions.map((o) => ({ value: o.value, label: o.value })), hint: 'Only when the question names a country, or a city or region in one', get: () => countries, set: setCountries },
    { key: 'city', label: 'City', kind: 'multi', options: cityOptions.map((o) => ({ value: o.value, label: o.value })), hint: 'Only when the question names a city. Leave empty when it names only a country', get: () => cities, set: setCities },
  ];
  const ai = useAiSearch<Sort, Entry>({
    page: 'saved',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'saves',
      load: async (v, s) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        return arrange(pick(all, { query: '', kinds: arr('kind'), countries: arr('country'), cities: arr('city') }), s as Sort, snapshot).slice(0, AI_JUDGE_MAX);
      },
      id: (e) => e.id,
      label: (e) => [e.name, e.about, [e.city, e.country].filter(Boolean).join(', ') || e.where].filter(Boolean).join(' · '),
    },
  });

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const shown = ai.matchedItems ?? arrange(pick(all, filters), sort, snapshot);
  const onlyTrips = shown.length > 0 && shown.every((e) => e.kind === 'trips');
  const toggleKind = (k: string) => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k]);

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <Row style={{ alignItems: 'baseline', gap: Spacing.two }}>
          <ThemedText type="subtitle" style={{ fontSize: 30, lineHeight: 36 }}>
            Saved
          </ThemedText>
          {all.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              {all.length}
            </ThemedText>
          ) : null}
        </Row>
        {phone ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            Everything you&apos;ve bookmarked, in one place. Only you can see this page.
          </ThemedText>
        )}
      </View>

      {!all.length ? (
        <NothingSaved />
      ) : (
        <>
          <View style={{ zIndex: 6, gap: Spacing.three }}>
            <FilterRow>
              <Pill label={`All ${all.length}`} selected={!kinds.length} onPress={() => setKinds([])} />
              {groups.map((g) => (
                <Pill key={g.value} label={`${g.label} ${g.entries.length}`} selected={kinds.includes(g.value)} onPress={() => toggleKind(g.value)} />
              ))}
            </FilterRow>
            <FilterBar
              search={
                <AiSearchBar
                  ai={ai}
                  placeholder="Ask: beach things I saved for Mexico"
                  ideas={['Beach things I saved for Mexico', 'Where should I eat in my saved cities?', 'Saves for a rainy day']}
                  renderOff={(toggle) => (
                    <>
                      <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
                        {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="A name or place" onSubmit={close} />}
                      </SearchDrop>
                      {toggle}
                    </>
                  )}
                />
              }
              count={shown.length}
              noun={['save', 'saves']}
              onClear={filtered ? clear : undefined}
              sorts={SORTS}
              sort={sort}
              onSort={setSort}
              action={
                <Segmented
                  options={[
                    { value: 'cards', label: 'Cards' },
                    { value: 'list', label: 'List' },
                  ]}
                  value={view}
                  onChange={setView}
                  accessibilityLabel="Show saves as"
                  small
                />
              }>
              <MultiSelect label="Country" values={countries} options={countryOptions} onChange={(v) => {
                setCountries(v);
                setCities(cities.filter((c) => all.some((e) => e.city === c && (!v.length || v.includes(e.country ?? '')))));
              }} />
              <MultiSelect label="City" values={cities} options={cityOptions} onChange={setCities} />
            </FilterBar>
            <AiAnswer ai={ai} />
          </View>

          {ai.matchedItems ? <AiPicksHead ai={ai} noun="saves" /> : null}
          <Results key={`${view}:${sort}:${JSON.stringify(filters)}:${ai.matchedItems ? 'ai' : ''}`} entries={shown} view={view} trips={onlyTrips} whyOf={ai.matchedItems ? ai.whyOf : undefined} />

          {!shown.length ? (
            <ThemedText themeColor="textSecondary">
              {ai.matchedItems ? 'Nothing you’ve saved fits that question. Try asking it another way.' : 'Nothing you’ve saved matches. '}
              {!ai.matchedItems ? (
                <ThemedText style={{ color: Accent }} onPress={clear}>
                  Clear filters
                </ThemedText>
              ) : null}
            </ThemedText>
          ) : null}
        </>
      )}

      {voteCount > 0 && !filtered && !ai.matchedItems ? (
        <View style={{ gap: Spacing.two }}>
          <View style={[styles.votesHead, { borderTopColor: theme.backgroundSelected }]}>
            <Row style={{ alignItems: 'baseline', gap: Spacing.two }}>
              <ThemedText type="subtitle" style={{ fontSize: 24, lineHeight: 30 }}>
                Your votes
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {voteCount}
              </ThemedText>
            </Row>
            <ThemedText type="small" themeColor="textSecondary">
              Everything you&apos;ve voted up or down.
              {myVotes.counted ? '' : ' New accounts’ votes start counting toward scores after a week and a trip or a few saves.'}
            </ThemedText>
            <VoteFilterChips value={voteFilter} ups={myVotes.ups} downs={myVotes.downs} onChange={setVoteFilter} />
          </View>
          {votes.entries.length ? (
            <Shelf title={voteFilter === 'up' ? 'Upvoted' : voteFilter === 'down' ? 'Downvoted' : 'Upvoted and downvoted'}
              onViewAll={() => router.push(voteFilter === 'all' ? '/trips?show=votes' : `/trips?show=votes&votes=${voteFilter}`)}>
              {votes.entries.map((e) => e.node)}
            </Shelf>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {voteFilter === 'up' ? 'No upvotes yet.' : 'No downvotes yet.'}
            </ThemedText>
          )}
        </View>
      ) : null}
    </Screen>
  );
}

/** The saves as a card grid or a compact list, a page at a time. */
function Results({ entries, view, trips, whyOf }: { entries: Entry[]; view: View_; trips: boolean; whyOf?: (id: string) => string | undefined }) {
  const { page, more, shown, total } = usePaging(entries, 'all', view === 'list' ? 60 : 24);
  if (!total) return null;
  const withWhy = (e: Entry, node: React.ReactNode) => {
    const why = whyOf?.(e.id);
    return why ? (
      <View key={e.id} style={{ flex: 1, gap: Spacing.one }}>
        <PickWhy why={why} />
        {node}
      </View>
    ) : (
      <View key={e.id} style={{ flex: 1 }}>
        {node}
      </View>
    );
  };
  return (
    <View style={{ gap: Spacing.three }}>
      {view === 'list' ? (
        <View style={styles.list}>{page.map((e) => withWhy(e, e.row ?? e.node))}</View>
      ) : trips ? (
        <TripGrid>{page.map((e) => withWhy(e, e.node))}</TripGrid>
      ) : (
        <CardGrid>{page.map((e) => withWhy(e, e.node))}</CardGrid>
      )}
      <ShowMore shown={shown} total={total} noun="saves" onPress={more} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  votesHead: { gap: 4, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.four, marginTop: Spacing.two },
});
