import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FilterBar, MultiSelect, SearchBox } from '@/components/explore-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { AirportTile, LoungeBrowse, LoungeChips, WalletNudge, type LoungeChip } from '@/components/lounge-explore';
import { CardGrid } from '@/components/place-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { requestThingStats } from '@/lib/api';
import { airportHref } from '@/lib/airport-guide';
import { byVotes } from '@/lib/hearts';
import { upcomingTrips } from '@/lib/home';
import { accessTo, AIRPORTS, airportByCode, airportsFor, flightLounges, LOUNGES, loungeDetails, loungeKind, loungesFor, type Lounge } from '@/lib/lounges';
import { matchesLoungeChip, matchesLoungeSearch } from '@/lib/lounge-search';
import { selectCurrentUser, selectMyTrips, selectMyWallet, selectThingStats, useStore, type State } from '@/lib/store';
import { todayIso } from '@/lib/city-events';
import { walletSize } from '@/lib/wallet';
import { usePageMeta } from '@/lib/page-meta';

type LoungeSort = 'yours' | 'az' | 'terminal';
const LOUNGE_SORTS: { value: LoungeSort; label: string }[] = [
  { value: 'yours', label: 'Yours first' },
  { value: 'terminal', label: 'By terminal' },
  { value: 'az', label: 'A to Z' },
];

/** Every lounge's saves and votes, for the Top rated and Most saved shelves (one batched thing_stats call). */
const selectAllLoungeStats = (s: State) => LOUNGES.map((l) => ({ lounge: l, stats: selectThingStats('lounge', l.id)(s) }));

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
 * One lounge from each group in turn (each airport, or each card brand), so a row reads as a tour rather than
 * four cards from one terminal or three Capital One Lounges in a row.
 */
function spreadBy(list: Lounge[], key: (l: Lounge) => string): Lounge[] {
  const by = new Map<string, Lounge[]>();
  for (const l of list) by.set(key(l), [...(by.get(key(l)) ?? []), l]);
  const queues = [...by.values()];
  const out: Lounge[] = [];
  for (let i = 0; out.length < list.length; i++) for (const q of queues) if (q[i]) out.push(q[i]);
  return out;
}

/**
 * Explore → Flights → Lounges: a search across every lounge, the standouts worth getting to the airport early
 * for, what travellers rate and save, lounges at your trips' airports, and an airport-by-airport browse that
 * says which ones your cards and status get you into.
 */
export default function LoungesScreen() {
  usePageMeta({ title: 'Airport lounges', description: 'Airport lounges around the world: the standouts, what travellers rate, and who gets in with which card, status or ticket.' });
  const params = useLocalSearchParams<{ airport?: string }>();
  const user = useStore(selectCurrentUser);
  const stored = useStore(selectMyWallet);
  const wallet = stored && walletSize(stored) > 0 ? stored : null;
  const home = user?.homeAirport && airportByCode(user.homeAirport) ? user.homeAirport : undefined;
  const code = (params.airport && airportByCode(params.airport) ? params.airport : (home ?? 'LAX')).toUpperCase();
  const [query, setQuery] = useState('');
  const [chip, setChip] = useState<LoungeChip>('all');
  const [onlyMine, setOnlyMine] = useState(false);
  const [kind, setKind] = useState<string[]>([]);
  const [sort, setSort] = useState<LoungeSort>('yours');
  const tripAirports = useStore(selectTripAirports);
  const allStats = useStore(selectAllLoungeStats);

  useEffect(() => LOUNGES.forEach((l) => requestThingStats('lounge', l.id)), []);

  const access = useMemo(() => new Map(LOUNGES.map((l) => [l.id, accessTo(l, wallet)])), [wallet]);
  const yoursFirst = (a: Lounge, b: Lounge) => Number(!!access.get(b.id)?.yours) - Number(!!access.get(a.id)?.yours);
  const card = (l: Lounge, note?: string) => <LoungeCard key={l.id} lounge={l} note={note} access={access.get(l.id)} />;

  // Search or a chip: every matching lounge, worldwide.
  const searching = query.trim().length > 0 || chip !== 'all';
  const results = searching
    ? LOUNGES.filter((l) => matchesLoungeSearch(l, query) && matchesLoungeChip(l, chip, !!access.get(l.id)?.yours)).sort(
        (a, b) => yoursFirst(a, b) || Number(!!b.standout) - Number(!!a.standout) || a.airport.localeCompare(b.airport) || a.name.localeCompare(b.name),
      )
    : [];

  // Shelves.
  const yours = wallet ? LOUNGES.filter((l) => access.get(l.id)?.yours).sort((a, b) => Number(b.airport === home) - Number(a.airport === home)) : [];
  const atTrips = tripAirports.filter((c) => c !== home).flatMap((c) => LOUNGES.filter((l) => l.airport === c).sort(yoursFirst));
  const standouts = LOUNGES.filter((l) => l.standout).sort(yoursFirst);
  const rated = allStats.filter((x) => x.stats && x.stats.ups > x.stats.downs).sort((a, b) => byVotes(a.stats, b.stats)).map((x) => x.lounge);
  const saved = allStats.filter((x) => (x.stats?.hearts ?? 0) > 0).sort((a, b) => (b.stats?.hearts ?? 0) - (a.stats?.hearts ?? 0)).map((x) => x.lounge);
  // The kind shelves tour the world (one lounge per airport in turn) and skip what "Lounges you can use" already shows.
  const shownAbove = new Set(yours.map((l) => l.id));
  const cardLounges = spreadBy(
    spreadBy(LOUNGES.filter((l) => matchesLoungeChip(l, 'card', false) && !shownAbove.has(l.id)), (l) => l.airport),
    loungeKind,
  );
  const ppLounges = spreadBy(LOUNGES.filter((l) => matchesLoungeChip(l, 'pp', false) && !shownAbove.has(l.id)), (l) => l.airport);

  // The airport browse.
  const airportOrder = [...AIRPORTS].sort(
    (a, b) =>
      Number(b.code === home) - Number(a.code === home) ||
      Number(tripAirports.includes(b.code)) - Number(tripAirports.includes(a.code)) ||
      Number(b.country === 'United States') - Number(a.country === 'United States') ||
      a.city.localeCompare(b.city),
  );
  const found = loungesFor(code, wallet)!;
  const kinds = [...new Set(found.lounges.map((l) => loungeDetails(l.lounge).kindLabel))].sort();
  const shown = found.lounges
    .filter((l) => (!onlyMine || l.access.yours) && (!kind.length || kind.includes(loungeDetails(l.lounge).kindLabel)))
    .sort((a, b) =>
      sort === 'az'
        ? a.lounge.name.localeCompare(b.lounge.name)
        : sort === 'terminal'
          ? a.lounge.terminal.localeCompare(b.lounge.terminal)
          : Number(!!b.access.yours) - Number(!!a.access.yours) || a.lounge.name.localeCompare(b.lounge.name),
    );
  const activeCount = [onlyMine, kind.length].filter(Boolean).length;
  const mine = found.lounges.filter((l) => l.access.yours).length;

  return (
    <Screen>
      <FlightTabs
        active="lounges"
        intro={`${LOUNGES.length} lounges at ${AIRPORTS.length} airports, from Priority Pass stops to first class terminals, and which ones your cards, memberships and status get you into.`}
      />

      <View style={{ gap: Spacing.two + 4 }}>
        <SearchBox value={query} onChange={setQuery} placeholder="Search lounges, airports, cities or cards" />
        <LoungeChips value={chip} onChange={setChip} withWallet={!!wallet} />
      </View>

      {searching ? (
        <LoungeBrowse
          count={results.length}
          onClear={() => {
            setQuery('');
            setChip('all');
          }}>
          {results.map((l) => card(l, l.airport === home ? 'Home' : undefined))}
        </LoungeBrowse>
      ) : (
        <>
          {wallet ? null : <WalletNudge signedIn={!!user} />}

          <LoungeShelf title="Lounges you can use" hint={home ? 'From your wallet, home airport first' : 'From your wallet'}>
            {yours.map((l) => card(l, l.airport === home ? 'Home' : undefined))}
          </LoungeShelf>

          <LoungeShelf title="At your upcoming trips" hint={`Lounges at ${tripAirports.filter((c) => c !== home).slice(0, 4).join(', ')}`}>
            {atTrips.map((l) => card(l))}
          </LoungeShelf>

          <LoungeShelf title="Worth getting there early for" hint="The standout lounges around the world">
            {standouts.map((l) => card(l))}
          </LoungeShelf>

          <LoungeShelf title="Top rated by travellers" hint="Most upvoted by people who've been">
            {rated.map((l) => card(l))}
          </LoungeShelf>

          <LoungeShelf title="Most saved" hint="The lounges travellers keep for their trips">
            {saved.map((l) => card(l))}
          </LoungeShelf>

          <LoungeShelf title="Card lounges" hint="Amex Centurion, Chase Sapphire and Capital One: food and cocktails included">
            {cardLounges.map((l) => card(l))}
          </LoungeShelf>

          <LoungeShelf title="Priority Pass picks" hint="Open to Priority Pass members, whichever airline you fly">
            {ppLounges.map((l) => card(l))}
          </LoungeShelf>
        </>
      )}

      <View style={styles.bar}>
        <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
          Browse by airport
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.three }}>
          <Link href={airportHref(code)}>
            <ThemedText type="small" style={{ color: Accent }}>
              About {code} →
            </ThemedText>
          </Link>
          <Link href="/flights/airports">
            <ThemedText type="small" style={{ color: Accent }}>
              All airports →
            </ThemedText>
          </Link>
        </View>
      </View>
      <LoungeShelf title="" hint={`${AIRPORTS.length} airports. Tap one to see its lounges.`}>
        {airportOrder.map((a) => (
          <AirportTile
            key={a.code}
            airport={a}
            selected={a.code === code}
            lounges={LOUNGES.filter((l) => l.airport === a.code).length}
            yours={LOUNGES.filter((l) => l.airport === a.code && access.get(l.id)?.yours).length}
            note={a.code === home ? 'Home' : tripAirports.includes(a.code) ? 'Your trip' : undefined}
            onPress={() => router.setParams({ airport: a.code })}
          />
        ))}
      </LoungeShelf>
      <FilterBar
        count={shown.length}
        noun={['lounge', 'lounges']}
        onClear={
          activeCount
            ? () => {
                setOnlyMine(false);
                setKind([]);
              }
            : undefined
        }
        sorts={LOUNGE_SORTS}
        sort={sort}
        onSort={setSort}>
        <MultiSelect label="Type" values={kind} options={kinds.map((k) => ({ value: k, label: k }))} onChange={setKind} />
        {wallet ? (
          <MultiSelect label="Access" values={onlyMine ? ['mine'] : []} options={[{ value: 'mine', label: 'Ones I can use' }]} onChange={(v) => setOnlyMine(v.length > 0)} />
        ) : null}
      </FilterBar>

      {wallet ? (
        <ThemedText type="small" themeColor="textSecondary">
          {mine
            ? `You can use ${mine} of ${found.lounges.length} lounges at ${found.airport.city} ${code}`
            : `None of the ${found.lounges.length} lounges at ${code} match your wallet`}
        </ThemedText>
      ) : null}

      <CardGrid wide={3}>{shown.map(({ lounge, access: a }) => <LoungeCard key={lounge.id} lounge={lounge} access={a} />)}</CardGrid>

      <ThemedText type="small" themeColor="textSecondary">
        A starter guide to major airports. Guest rules, visit limits and hours change often, so check with the lounge before you go.
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
});
