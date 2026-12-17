import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CompareShelf } from '@/components/compare-shelf';
import { FilterBar, MultiSelect, SearchBox, SearchDrop, ShowMore, usePaging } from '@/components/explore-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { WalletNudge } from '@/components/lounge-explore';
import { CardGrid } from '@/components/place-card';
import { LoungeCard, LoungeRow } from '@/components/lounge-card';
import { ThemedText } from '@/components/themed-text';
import { Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { requestThingStats } from '@/lib/api';
import { airportHref } from '@/lib/airport-guide';
import { byVotes, type ThingStats } from '@/lib/hearts';
import { upcomingTrips } from '@/lib/home';
import { accessTo, AIRPORTS, airportByCode, airportsFor, flightLounges, LOUNGES, type Lounge } from '@/lib/lounges';
import { accessOptions, loungeType, matchesAccess, matchesLoungeSearch, typeOptions, type LoungeAccessFilter } from '@/lib/lounge-search';
import { selectCurrentUser, selectMyTrips, selectMyWallet, selectThingStats, useStore, type State } from '@/lib/store';
import { todayIso } from '@/lib/city-events';
import { walletSize } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';
import { LookGroup } from '@/components/look-group';

type LoungeSort = 'foryou' | 'rated' | 'saved' | 'standout' | 'airport' | 'az' | 'terminal';
const SORTS: { value: LoungeSort; label: string }[] = [
  { value: 'foryou', label: 'For you' },
  { value: 'rated', label: 'Top rated' },
  { value: 'saved', label: 'Most saved' },
  { value: 'standout', label: 'Worth arriving early' },
  { value: 'airport', label: 'Airport A to Z' },
  { value: 'az', label: 'Lounge A to Z' },
];
const BY_TERMINAL = { value: 'terminal' as const, label: 'By terminal' };

type Pick = 'standout' | 'rated' | 'saved';
const PICKS: { value: Pick; label: string; hint: string }[] = [
  { value: 'standout', label: 'Worth arriving early for', hint: 'Editors’ picks' },
  { value: 'rated', label: 'Upvoted by travellers', hint: 'More 👍 than 👎' },
  { value: 'saved', label: 'Saved by travellers', hint: 'On someone’s list' },
];

/** Every lounge's saves and votes, for the Top rated and Most saved sorts (one batched thing_stats call). */
const selectAllLoungeStats = (s: State) => {
  const out: Record<string, ThingStats | undefined> = {};
  for (const l of LOUNGES) out[l.id] = selectThingStats('lounge', l.id)(s);
  return out;
};

/** Airports your upcoming trips fly from or to, or go to, soonest trip first. */
const selectTripAirports = (s: State): string[] => {
  const trips = upcomingTrips(selectMyTrips(s), todayIso());
  const codes: string[] = [];
  for (const t of trips) {
    for (const item of s.items.filter((i) => i.tripId === t.id)) {
      const f = flightLounges(item);
      for (const a of [f?.from, f?.to]) if (a && !codes.includes(a.code)) codes.push(a.code);
    }
    for (const a of airportsFor(t.destination)) if (!codes.includes(a.code)) codes.push(a.code);
  }
  return codes;
};

/**
 * Explore → Flights → Lounges: every lounge in one list, with a search, filters (airport, terminal, type,
 * how you get in, editors' and travellers' picks) and sorts. "For you" puts the lounges your wallet gets
 * you into first, home airport and upcoming-trip airports before the rest. Cards or a compact list.
 */
export default function LoungesScreen() {
  usePageMeta({ title: 'Airport lounges', description: 'Airport lounges around the world: the standouts, what travellers rate, and who gets in with which card, status or ticket.' });
  const params = useLocalSearchParams<{ airport?: string }>();
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const home = user?.homeAirport && airportByCode(user.homeAirport) ? user.homeAirport.toUpperCase() : undefined;
  const linked = params.airport && airportByCode(params.airport) ? params.airport.toUpperCase() : undefined;

  const [query, setQuery] = useState('');
  const [airports, setAirports] = useState<string[]>(linked ? [linked] : []);
  const [terminals, setTerminals] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [ways, setWays] = useState<LoungeAccessFilter[]>([]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [sort, setSort] = useState<LoungeSort>('foryou');
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const tripAirports = useStore(selectTripAirports);
  const stats = useStore(selectAllLoungeStats);

  useEffect(() => LOUNGES.forEach((l) => requestThingStats('lounge', l.id)), []);
  // A link from an airport or lounge page (?airport=JFK) picks that airport, also when the page is already open.
  const [seenLink, setSeenLink] = useState(linked);
  if (linked !== seenLink) {
    setSeenLink(linked);
    if (linked) {
      setAirports([linked]);
      setTerminals([]);
    }
  }

  const access = useMemo(() => new Map(LOUNGES.map((l) => [l.id, accessTo(l, wallet)])), [wallet]);
  const yours = (l: Lounge) => !!access.get(l.id)?.yours;
  const one = airports.length === 1 ? airports[0] : undefined;

  // Filter options.
  const airportOptions = [...AIRPORTS]
    .sort(
      (a, b) =>
        Number(b.code === home) - Number(a.code === home) ||
        Number(tripAirports.includes(b.code)) - Number(tripAirports.includes(a.code)) ||
        a.code.localeCompare(b.code),
    )
    .map((a) => {
      const n = LOUNGES.filter((l) => l.airport === a.code).length;
      const tag = a.code === home ? 'Home · ' : tripAirports.includes(a.code) ? 'Your trip · ' : '';
      return { value: a.code, label: `${a.code} · ${a.city}`, hint: `${tag}${n}` };
    })
    .filter((o) => o.hint !== '0');
  const terminalOptions = one
    ? [...new Set(LOUNGES.filter((l) => l.airport === one).map((l) => l.terminal))].sort().map((t) => ({ value: t, label: t }))
    : [];

  // The list.
  const votes = (l: Lounge) => stats[l.id];
  const upvoted = (l: Lounge) => !!votes(l) && votes(l)!.ups > votes(l)!.downs;
  const saves = (l: Lounge) => votes(l)?.hearts ?? 0;
  const place = (l: Lounge) => (l.airport === home ? 0 : tripAirports.includes(l.airport) ? 1 + tripAirports.indexOf(l.airport) / 100 : 2);
  const forYou = (a: Lounge, b: Lounge) =>
    Number(yours(b)) - Number(yours(a)) ||
    place(a) - place(b) ||
    Number(!!b.standout) - Number(!!a.standout) ||
    byVotes(votes(a), votes(b)) ||
    a.airport.localeCompare(b.airport) ||
    a.name.localeCompare(b.name);
  const sorter: Record<LoungeSort, (a: Lounge, b: Lounge) => number> = {
    foryou: forYou,
    rated: (a, b) => byVotes(votes(a), votes(b)) || forYou(a, b),
    saved: (a, b) => saves(b) - saves(a) || forYou(a, b),
    standout: (a, b) => Number(!!b.standout) - Number(!!a.standout) || forYou(a, b),
    airport: (a, b) => a.airport.localeCompare(b.airport) || Number(yours(b)) - Number(yours(a)) || a.name.localeCompare(b.name),
    az: (a, b) => a.name.localeCompare(b.name) || a.airport.localeCompare(b.airport),
    terminal: (a, b) => a.airport.localeCompare(b.airport) || a.terminal.localeCompare(b.terminal, undefined, { numeric: true }) || a.name.localeCompare(b.name),
  };
  const sortNow = sort === 'terminal' && !one ? 'foryou' : sort;
  const shown = LOUNGES.filter(
    (l) =>
      matchesLoungeSearch(l, query) &&
      (!airports.length || airports.includes(l.airport)) &&
      (!one || !terminals.length || terminals.includes(l.terminal)) &&
      (!types.length || types.includes(loungeType(l))) &&
      (!ways.length || ways.some((w) => matchesAccess(l, w, yours(l)))) &&
      (!picks.length || picks.some((p) => (p === 'standout' ? !!l.standout : p === 'rated' ? upvoted(l) : saves(l) > 0))),
  ).sort(sorter[sortNow]);

  const filtered = !!(query.trim() || airports.length || terminals.length || types.length || ways.length || picks.length);
  const clear = () => {
    setQuery('');
    setAirports([]);
    setTerminals([]);
    setTypes([]);
    setWays([]);
    setPicks([]);
  };
  const key = JSON.stringify([query, airports, terminals, types, ways, picks, sortNow, view]);
  const { page, more, shown: count, total } = usePaging(shown, key, view === 'list' ? 60 : 24);
  const note = (l: Lounge) => (l.airport === home ? 'Home' : l.standout ? '★ Standout' : undefined);
  const mineHere = one ? shown.filter(yours).length : 0;

  return (
    <Screen>
      <LookGroup>
      <FlightTabs
        active="lounges"
        intro={`${LOUNGES.length} lounges at ${AIRPORTS.length} airports, from Priority Pass stops to first class terminals, and which ones your cards, memberships and status get you into.`}
      />

      {wallet ? null : <WalletNudge signedIn={!!user} />}

      <View style={{ gap: Spacing.three, zIndex: 6 }}>
        <FilterBar
          search={
            <SearchDrop label="Search" value={query} onClear={() => setQuery('')}>
              {(close) => <SearchBox compact autoFocus value={query} onChange={setQuery} placeholder="Lounges, airports, airlines or cards" onSubmit={close} />}
            </SearchDrop>
          }
          count={shown.length}
          noun={['lounge', 'lounges']}
          onClear={filtered ? clear : undefined}
          sorts={one ? [...SORTS, BY_TERMINAL] : SORTS}
          sort={sortNow}
          onSort={setSort}
          action={
            <Segmented
              options={[
                { value: 'cards', label: 'Cards', icon: 'grid' },
                { value: 'list', label: 'List', icon: 'list' },
              ]}
              value={view}
              onChange={setView}
              accessibilityLabel="Show lounges as"
              small
            />
          }>
          <MultiSelect
            label="Airport"
            values={airports}
            options={airportOptions}
            onChange={(v) => {
              setAirports(v);
              setTerminals([]);
            }}
          />
          {one ? <MultiSelect label="Terminal" values={terminals} options={terminalOptions} onChange={setTerminals} /> : null}
          <MultiSelect label="Access" values={ways} options={accessOptions(LOUNGES, !!wallet)} onChange={setWays} />
          <MultiSelect label="Type" values={types} options={typeOptions(LOUNGES)} onChange={setTypes} />
          <MultiSelect label="Picks" values={picks} options={PICKS} onChange={setPicks} />
        </FilterBar>
      </View>

      {one ? (
        <View style={styles.airportLine}>
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
            {wallet
              ? mineHere
                ? `You can use ${mineHere} of ${shown.length} ${shown.length === 1 ? 'lounge' : 'lounges'} here at ${airportByCode(one)?.city} ${one}`
                : `None of these lounges at ${one} match your wallet`
              : `Lounges at ${airportByCode(one)?.name ?? one}`}
          </ThemedText>
          <Link href={airportHref(one)}>
            <ThemedText type="small" style={{ color: Accent }}>
              About {one} airport →
            </ThemedText>
          </Link>
        </View>
      ) : null}

      {total ? (
        <View style={{ gap: Spacing.three }}>
          {view === 'list' ? (
            <View>
              {page.map((l) => (
                <LoungeRow key={l.id} lounge={l} note={note(l)} access={access.get(l.id)} />
              ))}
            </View>
          ) : (
            <CardGrid wide={3}>
              {page.map((l) => (
                <LoungeCard key={l.id} lounge={l} note={note(l)} access={access.get(l.id)} />
              ))}
            </CardGrid>
          )}
          <ShowMore shown={count} total={total} noun="lounges" onPress={more} />
        </View>
      ) : (
        <ThemedText themeColor="textSecondary">
          No lounges match. Try an airport code (JFK), a city (Tokyo), a card (Sapphire Reserve) or a kind of lounge (first class).{' '}
          <ThemedText style={{ color: Accent }} onPress={clear}>
            Clear filters
          </ThemedText>
        </ThemedText>
      )}

      <CompareShelf topic="airports" title="Lounge access compared" hint="Lounge networks, day passes and faster security, side by side" />

      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        A starter guide to major airports. Guest rules, visit limits and hours change often, so check with the lounge before you go.
      </ThemedText>
      </LookGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  airportLine: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
});
