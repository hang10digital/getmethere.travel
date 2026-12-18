import { Link, Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { FilterBar, MultiSelect, SearchBox, SearchDrop, ShowMore, SingleSelect } from '@/components/explore-ui';
import { cityHref } from '@/components/place-card';
import { PlaceField } from '@/components/place-field';
import { FindPlannerLink } from '@/components/planner-ui';
import { ThemedText } from '@/components/themed-text';
import { WorldTabs } from '@/components/world-tabs';
import { CardAction, TripCard, TripGrid } from '@/components/trip-card';
import { ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useKnownCities, useTripSearch } from '@/hooks/use-cities';
import { useDebounced } from '@/hooks/use-debounced';
import { useLoad } from '@/hooks/use-load';
import { copyTrip, exploreFilterOptions, findCities, loadFollows, loadFriends, PlanLimitError, searchPublicTrips, toggleLike, type ExploreOptions } from '@/lib/api';
import { cityKeyOf } from '@/lib/discover';
import { AI_JUDGE_MAX, type AiField } from '@/lib/discover-ai';
import { BUDGETS, LENGTHS, STOPS, WHENS, compile, EMPTY_FILTERS, MONTH_ORDER, STYLE_ICONS, STYLES, type Budget, type Filters, type LengthBucket, type Stops, type Style, type TripFacts, type When } from '@/lib/explore';
import { resolvePlace } from '@/lib/geo';
import { followGraph, friendLists, selectCurrentUser, selectFollowEdges, selectFriendships, selectLiked, selectUser, useStore } from '@/lib/store';
import type { Trip } from '@/lib/types';
import { askToJoin } from '@/lib/join-prompt';
import { usePageMeta } from '@/lib/page-meta';
import { LookGroup } from '@/components/look-group';
import '@/lib/geo-now';

type Sort = 'popular' | 'newest' | 'copied' | 'saved';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'saved', label: 'Most saved' },
  { value: 'copied', label: 'Most copied' },
];

const EMPTY = EMPTY_FILTERS;
const NO_KEYS = new Set<string>();

/**
 * Explore → Trips (other travellers' trips; was Discover → Trips). Two boxes do most of the work: From (a city, country or continent) and To (a place, or
 * anything in a trip). Length, month and style sit behind one Filters link.
 */
export default function TripsExploreScreen() {
  usePageMeta({ title: 'Trip ideas from real travellers', description: 'Browse real trip itineraries by city, length, month and style. Copy any trip and make it your own, free.' });
  const params = useLocalSearchParams<{ view?: string; to?: string; friends?: string }>();
  const user = useStore(selectCurrentUser);
  // Friends: only your travel friends' public trips (?friends=1 starts with it on).
  const friendships = useStore(selectFriendships);
  const friendIds = friendLists(friendships, user?.id ?? null).friends;
  useLoad(() => (user ? loadFriends() : Promise.resolve()), user?.id ?? '');
  // Whose trips: everyone, your travel friends, people you follow, or people who follow you (public trips only, as always).
  const edges = useStore(selectFollowEdges);
  useLoad(() => (user ? loadFollows(user.id) : Promise.resolve()), user?.id ?? '');
  const graph = user ? followGraph(edges, user.id) : null;
  const [whose, setWhose] = useState<'all' | 'friends' | 'following' | 'followers'>(params.friends === '1' ? 'friends' : 'all');
  const friendsOnly = whose !== 'all';
  const whoseIds = whose === 'friends' ? friendIds : whose === 'following' ? graph?.following ?? [] : whose === 'followers' ? graph?.followers ?? [] : [];
  const owners = friendsOnly && user ? (whoseIds.length ? [...whoseIds].sort() : ['00000000-0000-0000-0000-000000000000']) : undefined;
  // ?to=Japan (from a country page) starts with that place in the To box.
  const [filters, setFilters] = useState<Filters>(() => (params.to ? { ...EMPTY, to: params.to } : EMPTY));
  const [sort, setSort] = useState<Sort>('popular');
  const [options, setOptions] = useState<ExploreOptions | null>(null);
  const [cityNames, setCityNames] = useState<string[]>([]);
  useLoad(async () => {
    const [o, c] = await Promise.all([exploreFilterOptions(), findCities({}, 0, 300)]);
    setOptions(o);
    setCityNames(c.cities.map((x) => x.name));
  }, 'options');
  const searched = useDebounced(filters);
  const found = useTripSearch({ filters: searched, sort, owners });
  const { trips: shown, facts, total, widened, loading, error } = found;

  // Places that have trips rank first in suggestions.
  const fromKnown = options?.fromKeys ?? NO_KEYS;
  const toKnown = options?.placeKeys ?? NO_KEYS;
  const toExtra = cityNames;
  const home = user?.homeCity?.trim() || user?.homeAirport?.trim();
  const homeHint = useMemo(() => {
    const p = home ? resolvePlace(home) : undefined;
    return home ? [{ label: p?.label ?? home, detail: 'Home' }] : [];
  }, [home]);

  const more = {
    month: MONTH_ORDER.filter((m) => options?.months.includes(m)),
    style: STYLES.filter((st) => options?.styles.includes(st)),
    length: LENGTHS.filter((l) => options?.lengths.includes(l.value)),
    budget: BUDGETS.filter((b) => options?.budgets.includes(b.value)),
    stops: STOPS.filter((st) => options?.stops.includes(st.value)),
  };
  const query = compile(searched);

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const moreCount = (['length', 'month', 'style', 'budget', 'stops'] as const).filter((k) => filters[k].length).length + (filters.when?.length ? 1 : 0);
  const anyFilter = moreCount > 0 || !!filters.to.trim() || !!filters.from.trim() || !!filters.q?.trim() || friendsOnly;
  const cityKey = cityKeyOf(query.to?.kind === 'city' ? query.to.name : searched.to.trim() || undefined);
  const known = useKnownCities(cityKey ? [cityKey] : []);
  const city = cityKey && known.has(cityKey) ? { key: cityKey, name: query.to?.kind === 'city' ? query.to.name : searched.to.trim().split(',')[0] } : undefined;
  const nothingYet = !loading && !anyFilter && total === 0;

  // ✨ AI search: the question becomes From, To and these same filters and sort.
  const or = <T,>(have: T[], all: readonly T[]) => (have.length ? have : [...all]);
  const aiFields: AiField[] = [
    { key: 'from', label: 'From', kind: 'text', hint: 'Where the trip starts: a city, airport code, state, country or continent', get: () => filters.from, set: (v) => set('from', v) },
    {
      key: 'to',
      label: 'To',
      kind: 'text',
      hint: 'Where the trip goes: a city, country or continent, or one word that is in the trip ("safari", "wine"). One place or word only',
      get: () => filters.to,
      set: (v) => set('to', v),
    },
    {
      key: 'when',
      label: 'When',
      kind: 'multi',
      options: WHENS,
      hint: 'Past trips, trips happening right now, or upcoming ones',
      get: () => filters.when ?? [],
      set: (v) => set('when', v as When[]),
    },
    { key: 'length', label: 'Trip length', kind: 'multi', options: or(more.length, LENGTHS), get: () => filters.length, set: (v) => set('length', v as LengthBucket[]) },
    { key: 'month', label: 'Month', kind: 'multi', options: or(more.month, MONTH_ORDER).map((m) => ({ value: m, label: m })), get: () => filters.month, set: (v) => set('month', v) },
    { key: 'style', label: 'Style', kind: 'multi', options: or(more.style, STYLES).map((st) => ({ value: st, label: st })), get: () => filters.style, set: (v) => set('style', v as Style[]) },
    {
      key: 'budget',
      label: 'Budget',
      kind: 'multi',
      options: or(more.budget, BUDGETS).map((b) => ({ value: String(b.value), label: `${b.label} ${b.hint}` })),
      get: () => filters.budget.map(String),
      set: (v) => set('budget', v.map(Number).filter((n): n is Budget => n >= 1 && n <= 4)),
    },
    { key: 'stops', label: 'Places', kind: 'multi', options: or(more.stops, STOPS), hint: 'How many places the trip visits', get: () => filters.stops, set: (v) => set('stops', v as Stops[]) },
  ];
  const ai = useAiSearch<Sort, { trip: Trip; facts?: TripFacts }>({
    page: 'trips',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'trips',
      load: async (v, s) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const text = (k: string) => (typeof v[k] === 'string' ? (v[k] as string) : '');
        const f: Filters = {
          ...EMPTY,
          from: text('from'),
          to: text('to'),
          length: arr('length') as LengthBucket[],
          month: arr('month'),
          style: arr('style') as Style[],
          budget: arr('budget').map(Number) as Budget[],
          stops: arr('stops') as Stops[],
          when: arr('when') as When[],
        };
        const res = await searchPublicTrips({ filters: f, sort: s as Sort }, 0, AI_JUDGE_MAX);
        return res.trips.map((trip) => ({ trip, facts: res.facts.get(trip.id) }));
      },
      id: (t) => t.trip.id,
      label: ({ trip, facts }) =>
        [
          trip.title,
          facts?.places.length ? `goes to ${facts.places.slice(0, 6).join(', ')}` : '',
          facts?.days ? `${facts.days} days` : '',
          facts?.month ?? '',
          facts?.styles.length ? facts.styles.join(', ') : '',
          facts?.from ? `from ${facts.from}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
    },
  });
  // While the AI's answer is showing, only the trips that really fit, best picks first.
  const fit = ai.matchedItems;

  // Links from before Cities had its own page.
  if (params.view === 'places') return <Redirect href="/world/cities" />;

  return (
    <Screen>
      <LookGroup>
      <WorldTabs active="trips" intro="See where other travellers are going and how they plan it. Copy any trip and make it yours." />

      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: romantic long weekends from San Diego"
            ideas={['Romantic long weekends from San Diego', 'Family trips to Europe in summer', 'Cheap week-long trips in Asia']}
            renderOff={(toggle) => (
              <>
                <SearchDrop label="Search" value={filters.q ?? ''} onClear={() => setFilters((f) => ({ ...f, q: '' }))}>
                  {(close) => (
                    <SearchBox
                      compact
                      autoFocus
                      value={filters.q ?? ''}
                      onChange={(q) => setFilters((f) => ({ ...f, q }))}
                      placeholder="Search trips: title, place or plan"
                      onSubmit={close}
                    />
                  )}
                </SearchDrop>
                <SearchDrop label="From" value={filters.from} onClear={() => setFilters((f) => ({ ...f, from: '' }))}>
                  {(close) => (
                    <PlaceField
                      label="From"
                      value={filters.from}
                      onChange={(from) => setFilters((f) => ({ ...f, from }))}
                      placeholder="Anywhere"
                      known={fromKnown}
                      idle={homeHint}
                      autoFocus
                      inlineHints
                      onPick={close}
                      onSubmit={close}
                    />
                  )}
                </SearchDrop>
                <SearchDrop label="To" value={filters.to} onClear={() => setFilters((f) => ({ ...f, to: '' }))}>
                  {(close) => (
                    <PlaceField
                      label="To"
                      value={filters.to}
                      onChange={(to) => setFilters((f) => ({ ...f, to }))}
                      placeholder="City, country or continent"
                      continents
                      known={toKnown}
                      extra={toExtra}
                      autoFocus
                      inlineHints
                      onPick={close}
                      onSubmit={close}
                    />
                  )}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        count={fit ? fit.length : total}
        noun={['trip', 'trips']}
        onClear={anyFilter ? () => { setFilters(EMPTY); setWhose('all'); } : undefined}
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        {user && (friendIds.length || graph?.following.length || graph?.followers.length) ? (
          <SingleSelect
            label="Whose trips"
            value={whose}
            options={[
              { value: 'all', label: 'Everyone' },
              ...(friendIds.length ? [{ value: 'friends', label: 'Travel friends' }] : []),
              ...(graph?.following.length ? [{ value: 'following', label: 'People I follow' }] : []),
              ...(graph?.followers.length ? [{ value: 'followers', label: 'People who follow me' }] : []),
            ]}
            onChange={(v) => setWhose(v as typeof whose)}
          />
        ) : null}
        <MultiSelect label="When" values={filters.when ?? []} options={WHENS} onChange={(v) => set('when', v)} />
        <MultiSelect label="Trip length" values={filters.length} options={more.length} onChange={(v) => set('length', v)} />
        <MultiSelect label="Month" values={filters.month} options={more.month.map((m) => ({ value: m, label: m }))} onChange={(v) => set('month', v)} />
        <MultiSelect label="Style" values={filters.style} options={more.style.map((st) => ({ value: st, label: `${STYLE_ICONS[st]} ${st}` }))} onChange={(v) => set('style', v)} />
        <MultiSelect label="Budget" values={filters.budget} options={more.budget} onChange={(v) => set('budget', v)} />
        <MultiSelect label="Places" values={filters.stops} options={more.stops} onChange={(v) => set('stops', v)} />
      </FilterBar>

      <AiAnswer ai={ai} />
      <ErrorText message={error} />
      {nothingYet && (
        <ThemedText themeColor="textSecondary">No public trips yet. Make one of yours public to be the first.</ThemedText>
      )}
      {/* Only when there's a line to show: an empty box would add a second gap under the filters. */}
      {!nothingYet && (widened || city) && (
        <View style={{ gap: Spacing.one }}>
          {widened && (
            <ThemedText type="small" themeColor="textSecondary">
              No trips leave from {query.from?.label ?? searched.from.trim()} yet, so these start elsewhere in {widened}.
            </ThemedText>
          )}
          {city && (
            <Link href={cityHref(city)}>
              <ThemedText type="small" style={{ color: Accent }}>
                Things to do in {city.name} →
              </ThemedText>
            </Link>
          )}
        </View>
      )}
      {!fit && !loading && anyFilter && total === 0 && (
        <ThemedText themeColor="textSecondary">
          {whose === 'following' || whose === 'followers' ? (
            `None of ${whose === 'following' ? 'the people you follow' : 'the people who follow you'} have public trips that match.`
          ) : friendsOnly ? (
            <>
              None of your travel friends&apos; public trips match.{' '}
              <Link href="/trips/friends">
                <ThemedText style={{ color: Accent }}>See all your friends&apos; trips →</ThemedText>
              </Link>
            </>
          ) : (
            'No trips match yet. Try a wider place, like a country or continent.'
          )}
        </ThemedText>
      )}
      {fit ? (
        <>
          <AiPicksHead ai={ai} noun="trips" />
          <TripGrid>
            {fit.map(({ trip, facts: f }) => (
              <View key={trip.id} style={{ flex: 1, gap: Spacing.one }}>
                {ai.whyOf(trip.id) ? <PickWhy why={ai.whyOf(trip.id)!} /> : null}
                <PublicTrip trip={trip} facts={f} />
              </View>
            ))}
          </TripGrid>
          {!fit.length ? <ThemedText themeColor="textSecondary">Nothing here fits that question. Try asking it another way.</ThemedText> : null}
        </>
      ) : (
        <>
          <TripGrid>
            {shown.map((trip) => (
              <PublicTrip key={trip.id} trip={trip} facts={facts.get(trip.id)} />
            ))}
          </TripGrid>
          <ShowMore shown={shown.length} total={total} noun="trips" onPress={found.more} />
        </>
      )}
      <FindPlannerLink />
      </LookGroup>
    </Screen>
  );
}

function PublicTrip({ trip, facts }: { trip: Trip; facts?: TripFacts }) {
  const owner = useStore(selectUser(trip.ownerId), trip.ownerId);
  const user = useStore(selectCurrentUser);
  const liked = useStore(selectLiked(trip.id), trip.id);
  const [error, setError] = useState<string | null>(null);

  const requireSignIn = () => askToJoin({ reason: 'save', name: trip.title });

  const onCopy = async () => {
    if (!user) return askToJoin({ reason: 'copy', name: trip.title, persist: { kind: 'copy-trip', tripId: trip.id } });
    await onCopyNow();
  };
  const onCopyNow = async () => {
    try {
      const copyId = await copyTrip(trip.id);
      router.push(`/trips/${copyId}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    }
  };

  return (
    <View style={{ flex: 1, gap: Spacing.one }}>
      <TripCard
        trip={trip}
        facts={facts}
        onCopy={onCopy}
        note={[
          owner ? `by ${owner.name.split(' ')[0]}` : '',
          facts?.from ? `from ${facts.from}` : '',
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <>
            <CardAction
              icon="bookmark"
              label={`${trip.likes}`}
              a11y={liked ? `Saved · tap to remove · ${trip.likes} saved` : `Save this trip to My travel · saved by ${trip.likes} ${trip.likes === 1 ? 'traveller' : 'travellers'}`}
              active={liked}
              onPress={() => (user ? toggleLike(trip.id).catch((e: Error) => setError(e.message)) : requireSignIn())}
            />
          </>
        }
      />
      <ErrorText message={error} />
    </View>
  );
}
