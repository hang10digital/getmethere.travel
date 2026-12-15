import { Link, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { IdeaTile, RewardsTile, ToolTile } from '@/components/award-ui';
import { CardGuideTiles } from '@/components/card-guide-tiles';
import { CitySection } from '@/components/city-ui';
import { LearnTiles } from '@/components/learn-tiles';
import { FilterBar, MultiSelect, SingleSelect } from '@/components/explore-ui';
import { CreateAlertButton } from '@/components/fare-alerts';
import { PlaceField } from '@/components/place-field';
import { FlightTabs } from '@/components/flight-tabs';
import { CardGrid } from '@/components/place-card';
import { PointsDealCard, PointsDealRow } from '@/components/points-deal-card';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { airportInfo } from '@/lib/airport-guide';
import { AWARD_TOOLS, FLIGHT_IDEAS } from '@/lib/award-ideas';
import { useLoad } from '@/hooks/use-load';
import { loadWallet } from '@/lib/api';
import { dealGoesTo, flightQuery, monthOf, type FlightDeal } from '@/lib/deals';
import { MONTH_ORDER } from '@/lib/explore';
import { EMPTY_ALERT, type NewAlert } from '@/lib/fare-alerts';
import { originCode } from '@/lib/fares';
import { useFromField, useHomeCode, useHomeFrom } from '@/lib/flight-home';
import { resolvePlace } from '@/lib/geo';
import { bookableWith, bookPaths, dealValue, programLabel, samplePointsDeals, type PointsDeal } from '@/lib/points-deals';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import type { Wallet } from '@/lib/wallet';
import { POINTS_TOOLS, pointsToolHref } from '@/lib/points-tools';
import { CARD_GUIDES } from '@/lib/card-guides';
import { LEARN } from '@/lib/rewards-learn';
import { rewardsForAirline, rewardsPrograms, type RewardsProgram } from '@/lib/rewards';
import { PointsUpsell } from '@/components/upgrade-card';
import { usePointsAccess } from '@/lib/plan-gates';
import { usePageMeta } from '@/lib/page-meta';

const MINE = '_mine';
const CABINS: FlightDeal['cabin'][] = ['Economy', 'Premium economy', 'Business', 'First'];
const POINT_BANDS = [
  { min: 0, max: 30000, label: 'Under 30k' },
  { min: 30000, max: 60000, label: '30k to 60k' },
  { min: 60000, max: 90000, label: '60k to 90k' },
  { min: 90000, max: Infinity, label: '90k+' },
];
const STOP_OPTIONS = [
  { value: 'nonstop', label: 'Nonstop' },
  { value: 'stops', label: 'With stops' },
];
const SEAT_OPTIONS = ['1', '2', '3', '4'].map((n) => ({ value: n, label: n === '1' ? 'Any' : `${n}+` }));
/** "My points": from the balances typed into the Wallet. Nearly = within 20%. */
type Have = 'have' | 'transfer' | 'nearly';
const HAVE_OPTIONS: { value: Have; label: string; hint?: string }[] = [
  { value: 'have', label: 'I have enough', hint: 'In the program' },
  { value: 'transfer', label: 'Enough with transfers', hint: 'From card points' },
  { value: 'nearly', label: 'Nearly enough', hint: 'Within 20%' },
];
function haveFor(d: PointsDeal, wallet: Wallet | null | undefined): Have | null {
  const paths = bookPaths(d.pointsProgram, wallet);
  if (paths.some((p) => p.kind === 'held' && (p.have ?? 0) >= d.points)) return 'have';
  if (paths.some((p) => p.kind === 'transfer' && (p.have ?? 0) >= d.points)) return 'transfer';
  if (paths.some((p) => (p.have ?? 0) >= d.points * 0.8)) return 'nearly';
  return null;
}

const cents = (d: PointsDeal) => dealValue(d)?.cents ?? 0;
type Sort = 'value' | 'points' | 'newest' | 'soonest' | 'seats';
const SORTS: { value: Sort; label: string; compare: (a: PointsDeal, b: PointsDeal) => number }[] = [
  { value: 'value', label: 'Best value', compare: (a, b) => cents(b) - cents(a) },
  { value: 'points', label: 'Fewest points', compare: (a, b) => a.points - b.points },
  { value: 'newest', label: 'Newest found', compare: (a, b) => b.foundAt.localeCompare(a.foundAt) },
  { value: 'soonest', label: 'Soonest', compare: (a, b) => a.depart.localeCompare(b.depart) },
  { value: 'seats', label: 'Most seats', compare: (a, b) => b.seats - a.seats || a.points - b.points },
];

/**
 * Explore → Flights → Points: flying on points rather than cash. Points deals lead, as cards like the
 * cash deals (samples until we have an award feed), from the traveller's home airport, with From/To,
 * filters (program incl. "Ones I can book" from the Wallet, cabin, points, month, stops, seats), sorts,
 * and Create alert for the search on screen (Jetsetter). Then the tools
 * that find real seats, the trips where points go furthest (compact, each opening its program's guide),
 * the programs at the home airport, how-tos, and every airline and card program. Hotel points stay on /rewards.
 */
function FlightPointsScreenBody() {
  const user = useStore(selectCurrentUser);
  const wallet = useStore(selectMyWallet);
  useLoad(() => loadWallet(), user?.id ?? '');
  const params = useLocalSearchParams<{ from?: string; to?: string }>();
  const [from, setFrom] = useFromField(params.from);
  const homeFrom = useHomeFrom();
  const [to, setTo] = useState(params.to ?? '');
  const [month, setMonth] = useState<string[]>([]);
  const [cabin, setCabin] = useState<FlightDeal['cabin'][]>([]);
  const [band, setBand] = useState<number[]>([]);
  const [stops, setStops] = useState<string[]>([]);
  const [programs, setPrograms] = useState<string[]>([]);
  const [seats, setSeats] = useState('1');
  const [have, setHave] = useState<Have[]>([]);
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const [sort, setSort] = useState<Sort>('value');

  const home = useHomeCode();
  const airport = home ? airportInfo(home) : undefined;
  const all = useMemo(() => samplePointsDeals(originCode(from) ?? home), [from, home]);
  const query = useMemo(() => flightQuery(from, to), [from, to]);
  const toKnown = useMemo(() => new Set(all.flatMap((d) => resolvePlace(d.to)?.keys ?? [])), [all]);
  const mine = useMemo(() => new Set(bookableWith([...new Set(all.map((d) => d.pointsProgram))], wallet)), [all, wallet]);
  const hasBalances = !!wallet?.points.length;
  const programIds = [...new Set(all.map((d) => d.pointsProgram))].sort((a, b) => Number(mine.has(b)) - Number(mine.has(a)) || programLabel(a).localeCompare(programLabel(b)));
  const months = MONTH_ORDER.filter((m) => all.some((d) => monthOf(d.depart) === m));
  const cabins = CABINS.filter((c) => all.some((d) => d.cabin === c));

  const results = all
    .filter(
      (d) =>
        dealGoesTo(d, query) &&
        (!month.length || month.includes(monthOf(d.depart))) &&
        (!cabin.length || cabin.includes(d.cabin)) &&
        (!band.length || band.some((i) => d.points >= POINT_BANDS[i].min && d.points < POINT_BANDS[i].max)) &&
        (!stops.length || stops.includes(d.stops === 0 ? 'nonstop' : 'stops')) &&
        (!programs.length || programs.some((p) => (p === MINE ? mine.has(d.pointsProgram) : p === d.pointsProgram))) &&
        (!have.length || have.includes(haveFor(d, wallet) as Have)) &&
        d.seats >= Number(seats),
    )
    .sort(SORTS.find((s) => s.value === sort)!.compare);

  const filtered = !!((from.trim() && from !== homeFrom) || to.trim() || month.length || cabin.length || band.length || stops.length || programs.length || have.length || seats !== '1');
  const clear = () => {
    setFrom(homeFrom);
    setTo('');
    setMonth([]);
    setCabin([]);
    setBand([]);
    setStops([]);
    setPrograms([]);
    setSeats('1');
    setHave([]);
  };
  // "Create alert" starts from the search on screen.
  const alertStart: NewAlert = {
    ...EMPTY_ALERT('points'),
    from: from.trim(),
    to: to.trim(),
    cabins: cabin,
    programs: programs.filter((p) => p !== MINE),
    mine: programs.includes(MINE),
    maxPoints: band.length ? Math.max(...band.map((i) => (Number.isFinite(POINT_BANDS[i].max) ? POINT_BANDS[i].max : 0))) || null : null,
    nonstop: stops.length === 1 && stops[0] === 'nonstop',
    months: month,
    seats: Number(seats),
  };
  const homePrograms = [
    ...new Map(
      (airport?.airlines ?? [])
        .map((c) => rewardsForAirline(c))
        .filter((r): r is RewardsProgram => !!r)
        .map((r) => [r.id, r]),
    ).values(),
  ].slice(0, 6);

  return (
    <Screen>
      <FlightTabs active="points" />

      {/* Above the filter bar, so the From and To suggestions open over it. */}
      <View style={styles.fields}>
        <PlaceField label="From" value={from} onChange={setFrom} placeholder="City or airport" idle={home ? [{ label: home, detail: 'Home' }] : []} />
        <PlaceField label="To" value={to} onChange={setTo} placeholder="City, country or region" continents known={toKnown} />
        {/* View switch and alerts share the search row, so search + filters fit in two rows like Deals. */}
        <View style={styles.alertBits}>
          <Segmented
            accessibilityLabel="View"
            value={view}
            onChange={setView}
            options={[
              { value: 'cards', label: 'Cards' },
              { value: 'list', label: 'List' },
            ]}
          />
          <CreateAlertButton start={alertStart} />
        </View>
      </View>
      <FilterBar
        count={results.length}
        noun={['deal', 'deals']}
        onClear={filtered ? clear : undefined}
        sorts={SORTS}
        sort={sort}
        onSort={setSort}>
        <MultiSelect
          label="Program"
          values={programs}
          options={[
            ...(mine.size ? [{ value: MINE, label: 'Ones I can book', hint: `${mine.size}` }] : []),
            ...programIds.map((id) => ({ value: id, label: programLabel(id), hint: mine.has(id) ? 'Yours' : undefined })),
          ]}
          onChange={setPrograms}
        />
        <MultiSelect label="Cabin" values={cabin} options={cabins.map((c) => ({ value: c, label: c }))} onChange={setCabin} />
        <MultiSelect label="Points" values={band} options={POINT_BANDS.map((b, i) => ({ value: i, label: b.label }))} onChange={setBand} />
        <MultiSelect label="Month" values={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} />
        <MultiSelect label="Stops" values={stops} options={STOP_OPTIONS} onChange={setStops} />
        {hasBalances ? <MultiSelect label="My points" values={have} options={HAVE_OPTIONS} onChange={setHave} /> : null}
        <SingleSelect label="Seats" value={seats} options={SEAT_OPTIONS} onChange={setSeats} />
      </FilterBar>
      {results.length === 0 ? <ThemedText themeColor="textSecondary">No points deals match. Try another place or fewer filters.</ThemedText> : null}
      {view === 'cards' ? (
        <CardGrid>
          {results.map((d) => (
            <PointsDealCard key={d.id} deal={d} wallet={wallet} sample />
          ))}
        </CardGrid>
      ) : (
        <View style={{ gap: Spacing.two }}>
          {results.map((d) => (
            <PointsDealRow key={d.id} deal={d} wallet={wallet} sample />
          ))}
        </View>
      )}

      <CitySection title="Find award seats" note="These search many programs at once for real seats on your dates.">
        <Grid minWidth={240} max={3} rowGap={Spacing.three}>
          {AWARD_TOOLS.map((t) => (
            <ToolTile key={t.id} name={t.name} note={t.note} url={t.url} />
          ))}
        </Grid>
      </CitySection>

      <CitySection title="Where points go furthest">
        <Grid minWidth={300} max={3} rowGap={Spacing.three}>
          {FLIGHT_IDEAS.map((i) => (
            <IdeaTile key={i.id} idea={i} />
          ))}
        </Grid>
      </CitySection>

      {homePrograms.length ? (
        <CitySection title={`Programs at ${airport!.code}`}>
          <Grid minWidth={240} max={3}>
            {homePrograms.map((r) => (
              <RewardsTile key={r.id} r={r} />
            ))}
          </Grid>
        </CitySection>
      ) : null}

      <PointsGuidesSection />
      <View />
    </Screen>
  );
}

const styles = StyleSheet.create({
  alertBits: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, zIndex: 20 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.two },
});

/** Points & miles guides, under the award deals and free for everyone: how-tos, tools, card guides and every rewards program. */
function PointsGuidesSection() {
  return (
    <>
      <CitySection title="Points and miles guides" note="Short, visual guides to getting more from your points." more={{ href: '/rewards', label: 'All rewards guides' }}>
        <LearnTiles guides={LEARN} />
      </CitySection>
      <CitySection title="Points tools" note="Is this award worth it, transfers, status, and what your points are worth." more={{ href: '/rewards/tools', label: 'All points tools' }}>
        <View style={styles.links}>
          {POINTS_TOOLS.map((t) => (
            <Link key={t.slug} href={pointsToolHref(t.slug) as Href}>
              <ThemedText type="small" style={{ color: Accent }}>
                {t.title} →
              </ThemedText>
            </Link>
          ))}
        </View>
      </CitySection>
      <CitySection title="Card guides" note="The big travel cards: what they earn, the fee against the credits, and who they suit.">
        <CardGuideTiles guides={CARD_GUIDES} />
      </CitySection>
      <CitySection title="Airline programs" more={{ href: '/rewards', label: 'Hotel and card programs' }}>
        <Grid minWidth={240} max={3}>
          {rewardsPrograms('airline').map((r) => (
            <RewardsTile key={r.id} r={r} />
          ))}
        </Grid>
      </CitySection>
    </>
  );
}

/** Points tools come with Explorer and Jetsetter (src/lib/plan-gates.ts); everyone else sees what they'd get. */
export default function FlightPointsScreen() {
  usePageMeta({ title: 'Award flights on points', description: 'Award seats you can book with points and miles, with what each point is worth.' });
  const access = usePointsAccess();
  if (access) return <FlightPointsScreenBody />;
  return (
    <Screen>
      <FlightTabs active="points" />
      {access === false ? <PointsUpsell /> : null}
      <PointsGuidesSection />
    </Screen>
  );
}
