import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AiAnswer, AiPicksHead, AiSearchBar, PickWhy, useAiSearch } from '@/components/ai-search';
import { IdeaTile, RewardsTile, ToolTile } from '@/components/award-ui';
import { CitySection } from '@/components/city-ui';
import { FilterBar, MultiSelect, SearchDrop, SingleSelect } from '@/components/explore-ui';
import { CreateAlertButton } from '@/components/fare-alerts';
import { PlaceField } from '@/components/place-field';
import { FlightTabs } from '@/components/flight-tabs';
import { CardGrid } from '@/components/place-card';
import { PointsDealCard, PointsDealRow } from '@/components/points-deal-card';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { airportInfo } from '@/lib/airport-guide';
import { AWARD_TOOLS, FLIGHT_IDEAS } from '@/lib/award-ideas';
import { useLoad } from '@/hooks/use-load';
import { loadWallet } from '@/lib/api';
import type { AiField } from '@/lib/discover-ai';
import { monthOf, type FlightDeal } from '@/lib/deals';
import { dealGoesTo, flightQuery } from '@/lib/flight-query';
import { MONTH_ORDER } from '@/lib/explore';
import { EMPTY_ALERT, type NewAlert } from '@/lib/fare-alerts';
import { originCode } from '@/lib/fares';
import { useFromField, useHomeCode, useHomeFrom } from '@/lib/flight-home';
import { resolvePlace } from '@/lib/geo';
import { bookableWith, bookPaths, dealValue, programLabel, samplePointsDeals, type PointsDeal } from '@/lib/points-deals';
import { selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import type { Wallet } from '@/lib/wallet';
import { rewardsForAirline, type RewardsProgram } from '@/lib/rewards';
import { RewardsPointer } from '@/components/rewards-hub';
import { PointsUpsell } from '@/components/upgrade-card';
import { usePointsAccess } from '@/lib/plan-gates';
import { usePageMeta } from '@/lib/page-meta';
import '@/lib/geo-now';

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

  type Picks = { q: ReturnType<typeof flightQuery>; month: string[]; cabin: string[]; band: number[]; stops: string[]; programs: string[]; have: string[]; seats: string };
  const keep = (f: Picks) => (d: PointsDeal) =>
    dealGoesTo(d, f.q) &&
    (!f.month.length || f.month.includes(monthOf(d.depart))) &&
    (!f.cabin.length || f.cabin.includes(d.cabin)) &&
    (!f.band.length || f.band.some((i) => d.points >= POINT_BANDS[i].min && d.points < POINT_BANDS[i].max)) &&
    (!f.stops.length || f.stops.includes(d.stops === 0 ? 'nonstop' : 'stops')) &&
    (!f.programs.length || f.programs.some((p) => (p === MINE ? mine.has(d.pointsProgram) : p === d.pointsProgram))) &&
    (!f.have.length || f.have.includes(haveFor(d, wallet) as Have)) &&
    d.seats >= Number(f.seats || '1');
  const results = all.filter(keep({ q: query, month, cabin, band, stops, programs, have, seats })).sort(SORTS.find((s) => s.value === sort)!.compare);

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
  // ✨ AI search: the question becomes From, To and these same filters; then Sonnet keeps the deals that really fit.
  const programOptions = [
    ...(mine.size ? [{ value: MINE, label: 'Ones I can book (with their Wallet)' }] : []),
    ...programIds.map((id) => ({ value: id, label: programLabel(id) })),
  ];
  const aiFields: AiField[] = [
    { key: 'from', label: 'From', kind: 'text', hint: 'The airport code or city they fly from. Leave empty to keep their home airport', get: () => from, set: (v) => setFrom(v || homeFrom) },
    { key: 'to', label: 'To', kind: 'text', hint: 'One destination: an airport code, city, country or continent. Empty for anywhere', get: () => to, set: setTo },
    { key: 'program', label: 'Program', kind: 'multi', options: programOptions, hint: 'The points program the seat is booked with', get: () => programs, set: setPrograms },
    { key: 'cabin', label: 'Cabin', kind: 'multi', options: cabins.map((c) => ({ value: c, label: c })), get: () => cabin, set: (v) => setCabin(v as FlightDeal['cabin'][]) },
    { key: 'points', label: 'Points', kind: 'multi', options: POINT_BANDS.map((b, i) => ({ value: String(i), label: b.label })), hint: 'Points each way', get: () => band.map(String), set: (v) => setBand(v.map(Number)) },
    { key: 'month', label: 'Month', kind: 'multi', options: months.map((m) => ({ value: m, label: m })), get: () => month, set: setMonth },
    { key: 'stops', label: 'Stops', kind: 'multi', options: STOP_OPTIONS, get: () => stops, set: setStops },
    ...(hasBalances
      ? [{ key: 'have', label: 'My points', kind: 'multi' as const, options: HAVE_OPTIONS.map((h) => ({ value: h.value, label: h.label })), hint: 'From their Wallet balances', get: () => have as string[], set: (v: string[]) => setHave(v as Have[]) }]
      : []),
    {
      key: 'seats',
      label: 'Seats',
      kind: 'multi',
      options: SEAT_OPTIONS.filter((o) => o.value !== '1'),
      hint: 'At least this many award seats, for travelling together. Pick one at most',
      get: () => (seats === '1' ? [] : [seats]),
      set: (v) => setSeats(v.length ? String(Math.max(...v.map(Number))) : '1'),
    },
  ];
  const ai = useAiSearch<Sort, PointsDeal>({
    page: 'flightpoints',
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: 'award deals',
      load: async (v) => {
        const arr = (k: string) => (Array.isArray(v[k]) ? (v[k] as string[]) : []);
        const text = (k: string) => (typeof v[k] === 'string' ? (v[k] as string) : '');
        const seatsPick = arr('seats');
        const f = text('from');
        const pool = samplePointsDeals(originCode(f) ?? home);
        return pool.filter(
          keep({
            q: flightQuery(f || homeFrom, text('to')),
            month: arr('month'),
            cabin: arr('cabin'),
            band: arr('points').map(Number),
            stops: arr('stops'),
            programs: arr('program'),
            have: arr('have'),
            seats: seatsPick.length ? String(Math.max(...seatsPick.map(Number))) : '1',
          }),
        );
      },
      id: (d) => d.id,
      label: (d) => {
        const v = dealValue(d);
        return [
          `${d.from} to ${d.toCity}, ${d.country}`,
          `${programLabel(d.pointsProgram)} on ${d.airline}`,
          d.cabin,
          `${d.points.toLocaleString('en-US')} points`,
          d.stops === 0 ? 'nonstop' : `${d.stops} stop${d.stops > 1 ? 's' : ''}`,
          `${d.seats} seat${d.seats > 1 ? 's' : ''} left`,
          monthOf(d.depart),
          v ? `${v.cents.toFixed(1)}¢ a point` : '',
          mine.has(d.pointsProgram) ? 'they can book it' : '',
        ]
          .filter(Boolean)
          .join(' · ');
      },
    },
  });
  // While the AI's answer is showing, only the deals that really fit, best picks first.
  const shown = ai.matchedItems ?? results;
  const alertBits = (
    <View style={styles.alertBits}>
      <Segmented
        accessibilityLabel="View"
        value={view}
        onChange={setView}
        options={[
          { value: 'cards', label: 'Cards', icon: 'grid' },
          { value: 'list', label: 'List', icon: 'list' },
        ]}
      />
      <CreateAlertButton iconOnly start={alertStart} />
    </View>
  );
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

      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: business class to Europe for two"
            ideas={['Business class to Europe for two', 'Cheap points trips to Asia I can book', 'Nonstop to Hawaii in spring']}
            renderOff={(toggle) => (
              <>
                <SearchDrop label="From" value={from} onClear={() => setFrom('')}>
                  {(close) => (
                    <PlaceField label="From" value={from} onChange={setFrom} placeholder="City or airport" idle={home ? [{ label: home, detail: 'Home' }] : []} autoFocus inlineHints onPick={close} onSubmit={close} />
                  )}
                </SearchDrop>
                <SearchDrop label="To" value={to} onClear={() => setTo('')}>
                  {(close) => (
                    <PlaceField label="To" value={to} onChange={setTo} placeholder="City, country or region" continents known={toKnown} autoFocus inlineHints onPick={close} onSubmit={close} />
                  )}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        end={alertBits}
        count={shown.length}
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
      <AiAnswer ai={ai} />
      {shown.length === 0 && !ai.busy ? (
        <ThemedText themeColor="textSecondary">{ai.matchedItems ? 'Nothing here fits that question. Try asking it another way.' : 'No points deals match. Try another place or fewer filters.'}</ThemedText>
      ) : null}
      <AiPicksHead ai={ai} noun="deals" />
      {view === 'cards' ? (
        <CardGrid>
          {shown.map((d) => (
            <View key={d.id} style={{ flex: 1, gap: Spacing.one }}>
              {ai.whyOf(d.id) ? <PickWhy why={ai.whyOf(d.id)!} /> : null}
              <PointsDealCard deal={d} wallet={wallet} sample />
            </View>
          ))}
        </CardGrid>
      ) : (
        <View style={{ gap: Spacing.two }}>
          {shown.map((d) => (
            <View key={d.id} style={{ gap: 2 }}>
              {ai.whyOf(d.id) ? <PickWhy why={ai.whyOf(d.id)!} /> : null}
              <PointsDealRow deal={d} wallet={wallet} sample />
            </View>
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

      <RewardsPointer scope="flights" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  alertBits: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },

});

/** Points tools come with Explorer and Jetsetter (src/lib/plan-gates.ts); everyone else sees what they'd get. */
export default function FlightPointsScreen() {
  usePageMeta({ title: 'Award flights on points', description: 'Award seats you can book with points and miles, with what each point is worth.' });
  const access = usePointsAccess();
  if (access) return <FlightPointsScreenBody />;
  return (
    <Screen>
      <FlightTabs active="points" />
      {access === false ? <PointsUpsell /> : null}
      <RewardsPointer scope="flights" />
    </Screen>
  );
}
