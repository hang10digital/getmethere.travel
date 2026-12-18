import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ItemSheet } from '@/components/item-sheet';
import { FilterBar, SearchBox, SearchDrop, ShowMore, SingleSelect } from '@/components/explore-ui';
import { usePagedSearch } from '@/components/library-ui';
import { AskSheet, QA_TAGLINE, QuestionList } from '@/components/qa-ui';
import { heading, ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Screen } from '@/components/ui';
import { WorldTabs } from '@/components/world-tabs';
import { Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';
import { findCities } from '@/lib/api';
import { citySlug, cityKeyOf } from '@/lib/discover';
import { askToJoin } from '@/lib/join-prompt';
import { usePageMeta } from '@/lib/page-meta';
import { loadQaCities, loadQuestions, questionHref, type QaAbout, type QaQuestion, type QaSort } from '@/lib/qa';
import { selectCurrentUser, selectMyTripsAll, useStore, type State } from '@/lib/store';
import { LookGroup } from '@/components/look-group';

const SORTS: { value: QaSort; label: string }[] = [
  { value: 'new', label: 'Newest' },
  { value: 'active', label: 'Recently answered' },
];
const ALL = '';
type Answered = 'all' | 'yes' | 'no';
const ANSWERED: { value: Answered; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'yes', label: 'Answered' },
  { value: 'no', label: 'Unanswered' },
];
const selectAllItems = (s: State) => s.items;

type Mine = 'all' | 'mine' | 'home' | 'been' | 'going' | 'asked' | 'answered';
const MINE_LABEL: Record<Mine, string> = { all: 'Everywhere', mine: 'For you', home: 'Where you live', been: "Where you've been", going: "Where you're going", asked: 'Asked by you', answered: 'Answered by you' };
const BY_ME: Mine[] = ['asked', 'answered'];

/**
 * Your cities for "For you" (Mark, 2026-12-17): your home city, cities on trips that have ended (you can
 * answer there) and cities on trips still to come or happening now. City keys as on city pages.
 */
function useMyCities(): { home: string[]; been: string[]; going: string[] } {
  const user = useStore(selectCurrentUser);
  const trips = useStore(selectMyTripsAll);
  const items = useStore(selectAllItems);
  return useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const been = new Set<string>();
    const going = new Set<string>();
    for (const t of trips) {
      const keys = new Set<string>();
      const d = cityKeyOf(t.destination);
      if (d) keys.add(d);
      for (const i of items) {
        if (i.tripId !== t.id || (i.category !== 'stay' && i.category !== 'activity')) continue;
        const k = cityKeyOf((i.details as { location?: string } | undefined)?.location);
        if (k) keys.add(k);
      }
      const ended = !!t.startDate && (t.endDate ?? t.startDate) < today;
      for (const k of keys) (ended ? been : going).add(k);
    }
    const home = cityKeyOf(user?.homeCity);
    return { home: home ? [home] : [], been: [...been], going: [...going].filter((k) => !been.has(k)) };
  }, [user?.homeCity, trips, items]);
}

/**
 * Explore → Questions: every traveller question, newest first, with a city filter (?city=<slug>), a search
 * and sorts, so people who've been somewhere can find questions to answer. Ask opens the ask sheet for the
 * picked city, or a city search first. ?ask=<text> (from Ask AI's "Ask travellers who've been") starts the
 * ask sheet with that question typed in.
 */
export default function QuestionsScreen() {
  usePageMeta({ title: 'Travel questions answered by travellers', description: 'Ask about any city, neighbourhood or place and get answers from people who’ve been.' });
  const params = useLocalSearchParams<{ city?: string; ask?: string; show?: string }>();
  const user = useStore(selectCurrentUser);
  const [cities, setCities] = useState<{ key: string; name: string; questions: number }[]>([]);
  const [city, setCity] = useState<string>(ALL);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<QaSort>('new');
  // ?show=asked|answered opens your own questions (linked from your profile menu).
  const [mineChoice, setMine] = useState<Mine | null>(BY_ME.includes(params.show as Mine) ? (params.show as Mine) : null);
  const [answered, setAnswered] = useState<Answered>('all');
  const my = useMyCities();
  const [asking, setAsking] = useState<{ start: string } | null>(params.ask ? { start: String(params.ask) } : null);
  const [version, setVersion] = useState(0);
  const q = useDebounced(query);

  useEffect(() => {
    let live = true;
    loadQaCities().then((c) => {
      if (!live) return;
      setCities(c);
      const wanted = String(params.city ?? '');
      const hit = c.find((x) => citySlug(x.key) === wanted || x.key === wanted.toLowerCase().replace(/-/g, ' '));
      if (hit) setCity(hit.key);
      else if (wanted) setCity(decodeURIComponent(wanted).replace(/-/g, ' ').toLowerCase());
    });
    return () => {
      live = false;
    };
  }, [params.city]);

  // Opens on your home city when it has questions, so you see ones you can answer (Mark, 2026-12-17). A city
  // in the link, or a question to ask, opens everywhere instead.
  const homeHasQs = !!my.home[0] && cities.some((c) => c.key === my.home[0]);
  const mine: Mine = mineChoice ?? (user && homeHasQs && !params.city && !params.ask ? 'home' : 'all');
  const byMe = mine === 'asked' || mine === 'answered' ? mine : undefined;
  const myCities = mine === 'all' || byMe ? undefined : mine === 'mine' ? [...new Set([...my.home, ...my.been, ...my.going])] : my[mine as 'home' | 'been' | 'going'];
  const answeredQ = answered === 'all' ? undefined : answered === 'yes';
  const key = JSON.stringify({ city, q, sort, version, myCities, answeredQ, byMe });
  const found = usePagedSearch<QaQuestion>(key, async (offset, limit) => {
    const r = await loadQuestions({ city: city || undefined, cities: myCities, answered: answeredQ, by: byMe, query: q, sort, offset, limit });
    return { rows: r.list, total: r.total };
  });
  const cityName = cities.find((c) => c.key === city)?.name ?? (city ? city.replace(/\b\w/g, (m) => m.toUpperCase()) : '');
  const options = useMemo(() => [{ value: ALL, label: 'Everywhere' }, ...cities.map((c) => ({ value: c.key, label: `${c.name} (${c.questions})` }))], [cities]);
  const mineOptions = (Object.keys(MINE_LABEL) as Mine[])
    .filter((m) => m === 'all' || BY_ME.includes(m) || (m === 'mine' ? my.home.length + my.been.length + my.going.length > 0 : my[m as 'home' | 'been' | 'going'].length > 0))
    .map((m) => ({ value: m, label: MINE_LABEL[m] }));
  // Why a question is here, on "For you": you live there, you've been (so you can answer), or you're going.
  const tag = (x: QaQuestion) => (mine === 'all' ? null : mine === 'asked' ? null : mine === 'answered' ? null : my.been.includes(x.cityKey) ? "You've been" : my.home.includes(x.cityKey) ? 'Where you live' : my.going.includes(x.cityKey) ? 'Your trip' : null);
  const ask = () => (user ? setAsking({ start: '' }) : askToJoin({ reason: 'qanda', resume: () => setAsking({ start: '' }) }));

  return (
    <Screen>
      <LookGroup>
      <WorldTabs active="questions" titled />
      <View style={styles.head}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <ThemedText {...heading(1)} type="subtitle" style={styles.title}>
            {city ? `Questions about ${cityName}` : mine === 'home' ? `Questions about ${cities.find((c) => c.key === my.home[0])?.name ?? 'where you live'}` : mine === 'asked' ? 'Questions you asked' : mine === 'answered' ? 'Questions you answered' : mine !== 'all' ? 'Questions for you' : 'Questions from travellers'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {QA_TAGLINE}
          </ThemedText>
        </View>
        <Button label="Ask" icon="+" size="sm" onPress={ask} />
      </View>
      <FilterBar
        search={
          <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
            {(close) => <SearchBox value={query} onChange={setQuery} placeholder="Search questions" autoFocus onSubmit={close} />}
          </SearchDrop>
        }
        count={found.total}
        noun={['question', 'questions']}
        onClear={city || query || mine !== 'all' || answered !== 'all' ? () => (setCity(ALL), setQuery(''), setMine('all'), setAnswered('all')) : undefined}
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        {user && mineOptions.length > 1 ? <SingleSelect label="Show" value={mine} options={mineOptions} onChange={setMine} /> : null}
        <SingleSelect label="Answers" value={answered} options={ANSWERED} onChange={setAnswered} />
        <SingleSelect label="City" find value={city} options={options.some((o) => o.value === city) ? options : [...options, { value: city, label: cityName }]} onChange={setCity} />
      </FilterBar>
      <ErrorText message={found.error} />
      {!found.loading && found.total === 0 ? (
        <ThemedText themeColor="textSecondary">{city || query || mine !== 'all' || answered !== 'all' ? 'No questions like that yet. Ask the first one.' : 'No questions yet. Ask the first one.'}</ThemedText>
      ) : null}
      <QuestionList list={found.rows} showCity showAbout shade tag={tag} />
      <ShowMore shown={found.rows.length} total={found.total} noun="questions" onPress={found.more} />
      {asking ? (
        <AskAnywhere
          cityKey={city}
          cityName={cityName}
          start={asking.start}
          onClose={() => setAsking(null)}
          onAsked={(id) => {
            setAsking(null);
            setVersion((v) => v + 1);
            router.push(questionHref(id) as Href);
          }}
        />
      ) : null}
      </LookGroup>
    </Screen>
  );
}

/** Asking from Explore: with a city picked it's the normal ask sheet; otherwise pick a city first. */
function AskAnywhere({ cityKey, cityName, start, onClose, onAsked }: { cityKey: string; cityName: string; start: string; onClose: () => void; onAsked: (id: string) => void }) {
  const [about, setAbout] = useState<QaAbout | null>(cityKey ? { kind: 'city', key: cityKey, name: cityName, cityKey, cityName } : null);
  if (about) return <AskSheet about={about} start={start} onClose={onClose} onAsked={onAsked} />;
  return <CityPick onPick={(k, n) => setAbout({ kind: 'city', key: k, name: n, cityKey: k, cityName: n })} onClose={onClose} />;
}

function CityPick({ onPick, onClose }: { onPick: (key: string, name: string) => void; onClose: () => void }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [hits, setHits] = useState<{ key: string; name: string; country?: string }[]>([]);
  const t = useDebounced(text);
  useEffect(() => {
    let live = true;
    findCities({ query: t, sort: 'popular' }, 0, 8).then(
      (r) => live && setHits(r.cities.map((c) => ({ key: c.key, name: c.name, country: c.country }))),
      () => live && setHits([]),
    );
    return () => {
      live = false;
    };
  }, [t]);
  return (
    <ItemSheet onClose={onClose} panel={{ maxWidth: 520, backgroundColor: theme.background }}>
      <View style={{ gap: Spacing.three }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          Which city is it about?
        </ThemedText>
        <SearchBox value={text} onChange={setText} placeholder="Search cities" autoFocus />
        <View>
          {hits.map((h) => (
            <Pressable key={h.key} onPress={() => onPick(h.key, h.name)} style={({ pressed }) => [styles.hit, { borderBottomColor: theme.backgroundSelected }, pressed && { opacity: 0.7 }]}>
              <ThemedText type="smallBold">{h.name}</ThemedText>
              {h.country ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {h.country}
                </ThemedText>
              ) : null}
            </Pressable>
          ))}
        </View>
      </View>
    </ItemSheet>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  title: { fontSize: 22, lineHeight: 28 },
  hit: { paddingVertical: Spacing.two + 2, borderBottomWidth: StyleSheet.hairlineWidth, flexDirection: 'row', gap: Spacing.two, alignItems: 'baseline' },
});
