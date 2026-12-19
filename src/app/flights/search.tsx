import { Image } from '@/components/image';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { CompareFlights } from '@/components/book-links-row';
import { FilterBar, MultiSelect, ShowMore, usePaging, usePhone } from '@/components/explore-ui';
import { FlightSearchEmpty, rememberSearch } from '@/components/flight-search-empty';
import { FlightTabs } from '@/components/flight-tabs';
import { openTripPicker } from '@/components/trip-pick-state';
import { FlightSearchForm, TripOptions, type SearchFormValue } from '@/components/flight-search-form';
import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Accent, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { airlineLogoFallbackUrl, airlineLogoUrl } from '@/lib/airlines';
import { formatDay } from '@/lib/dates';
import { money } from '@/lib/deals';
import { originCode } from '@/lib/fares';
import { CABIN_LABELS, cityOf, legItem, tripDates, tripTitle, openAirlineSite, adjustedNote, checkedLabel, searchUseNote, useFlightSearch, type Cabin, type RouteSearch, type SearchFlight, type SearchLeg } from '@/lib/flight-search';
import { useFromField } from '@/lib/flight-home';
import { formatDuration } from '@/lib/duration';
import { formatTime, usePrefs } from '@/lib/prefs';
import { getState, selectCurrentUser, useStore } from '@/lib/store';
import { LIVE_FLIGHT_PLANS } from '@/lib/plans';
import { addItem, createTrip, PlanLimitError } from '@/lib/api';
import { setItemCost } from '@/lib/budget';
import { askToJoin } from '@/lib/join-prompt';
import { SIGN_IN_TROUBLE } from '@/lib/supabase';
import { usePageMeta } from '@/lib/page-meta';

type Sort = 'best' | 'cheapest' | 'fastest' | 'earliest';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'best', label: 'Best' },
  { value: 'cheapest', label: 'Cheapest' },
  { value: 'fastest', label: 'Fastest' },
  { value: 'earliest', label: 'Leaves earliest' },
];
type StopsPick = 'nonstop' | 'one' | 'more';
const STOP_OPTIONS: { value: StopsPick; label: string }[] = [
  { value: 'nonstop', label: 'Nonstop' },
  { value: 'one', label: '1 stop' },
  { value: 'more', label: '2+ stops' },
];
const stopsOf = (f: SearchFlight): StopsPick => {
  const n = Math.max(f.out.stops, f.back?.stops ?? 0);
  return n === 0 ? 'nonstop' : n === 1 ? 'one' : 'more';
};
const TIMES = [
  { value: 'morning', label: 'Morning (before noon)', test: (h: number) => h < 12 },
  { value: 'afternoon', label: 'Afternoon (noon to 6 PM)', test: (h: number) => h >= 12 && h < 18 },
  { value: 'evening', label: 'Evening (after 6 PM)', test: (h: number) => h >= 18 },
];
const hourOf = (leg: SearchLeg) => Number(leg.depart.slice(11, 13));
/** Price bands (whole party), shown only when some flight falls in them. */
const PRICES = [
  { value: 'p1', label: 'Under $200', min: 0, max: 200 },
  { value: 'p2', label: '$200 to $400', min: 200, max: 400 },
  { value: 'p3', label: '$400 to $700', min: 400, max: 700 },
  { value: 'p4', label: '$700 to $1,000', min: 700, max: 1000 },
  { value: 'p5', label: '$1,000 to $2,000', min: 1000, max: 2000 },
  { value: 'p6', label: '$2,000+', min: 2000, max: Infinity },
];
/** How long the way out takes, layovers included. */
const DURATIONS = [
  { value: 'd1', label: 'Under 3 hours', max: 180 },
  { value: 'd2', label: 'Under 6 hours', max: 360 },
  { value: 'd3', label: 'Under 10 hours', max: 600 },
  { value: 'd4', label: 'Under 15 hours', max: 900 },
  { value: 'd5', label: 'Under 24 hours', max: 1440 },
];
const CABINS = Object.keys(CABIN_LABELS) as Cabin[];
const totalMinutes = (f: SearchFlight) => (f.out.minutes ?? 9999) + (f.back?.minutes ?? 0);
const totalStops = (f: SearchFlight) => f.out.stops + (f.back?.stops ?? 0);

/** Tags a flight can carry. Each goes on one flight only, so "Cheapest" never repeats down the list. */
type Tag = 'best' | 'cheapest' | 'fastest';
const TAG_LABELS: Record<Tag, string> = { best: 'Best', cheapest: 'Cheapest', fastest: 'Fastest' };
const TAG_COLORS: Record<Tag, { bg: string; fg: string }> = {
  best: { bg: 'rgba(14,159,139,0.14)', fg: '#0B7F6F' },
  cheapest: { bg: 'rgba(34,139,58,0.14)', fg: '#1E7B34' },
  fastest: { bg: 'rgba(40,98,200,0.14)', fg: '#2459B8' },
};

/**
 * Best balances price and time, like Google Flights: each counts as how far it is from the cheapest and
 * the quickest flight, and each stop adds a little. A $187 trip that takes 25 hours loses to a $230 nonstop.
 */
function scorer(list: SearchFlight[]) {
  const low = Math.max(1, Math.min(...list.map((f) => f.price)));
  const quick = Math.max(1, Math.min(...list.map(totalMinutes)));
  return (f: SearchFlight) => f.price / low + (totalMinutes(f) >= 9999 ? 1 : totalMinutes(f) / quick) * 0.8 + totalStops(f) * 0.1;
}

/** The one flight that earns each tag, by id. */
function tagsFor(list: SearchFlight[]): Map<string, Tag[]> {
  const tags = new Map<string, Tag[]>();
  if (!list.length) return tags;
  const add = (f: SearchFlight | undefined, t: Tag) => f && tags.set(f.id, [...(tags.get(f.id) ?? []), t]);
  const score = scorer(list);
  const by = (cmp: (a: SearchFlight, b: SearchFlight) => number) => [...list].sort(cmp)[0];
  add(by((a, b) => score(a) - score(b)), 'best');
  add(by((a, b) => a.price - b.price || totalMinutes(a) - totalMinutes(b)), 'cheapest');
  if (list.some((f) => f.out.minutes)) add(by((a, b) => totalMinutes(a) - totalMinutes(b) || a.price - b.price), 'fastest');
  return tags;
}

/** Same flights out on the same day: one outbound, many ways back. */
const outKey = (f: SearchFlight) => `${f.out.flights.join('+')}|${f.out.depart}`;
/** The flight back of a round trip, the same way (stable across reloads, unlike fare ids). */
const backKey = (f: SearchFlight) => (f.back ? `${f.back.flights.join('+')}|${f.back.depart}` : '');
type Group = { key: string; flights: SearchFlight[] };

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Explore → Flights → Search: like Google Flights, every flight on a route and date, not
 * just deals. We don't sell tickets: Book opens Aviasales for the same dates (we earn a commission),
 * and Airline site opens the airline's page for that flight. The search lives in the URL, so a search
 * can be shared or reloaded (/flights/search?from=SAN&to=ATL&depart=2027-01-15&return=2027-01-22).
 *
 * Results read like a timetable: one compact row per flight (logo, times with a line between them that
 * shows the stops, airline, price, Book). Round trips go in three steps, like Google Flights: every
 * flight out, each "from" its cheapest round trip; then, with the chosen flight out pinned on top, every
 * flight back that pairs with it, priced as the whole round trip; then both flights together with Book and
 * "+ Add both to trip". Any single flight can also be added to a trip on its own (with no price).
 */
export default function FlightSearchScreen() {
  usePageMeta({ title: 'Search flights', description: 'Search every flight on a route, compare times and prices, and start a trip with the flights you pick.' });
  const params = useLocalSearchParams<{ from?: string; to?: string; depart?: string; return?: string; adults?: string; cabin?: string; out?: string; back?: string }>();
  const [from, setFrom] = useFromField(params.from);
  const [to, setTo] = useState(params.to ?? '');
  const [roundTrip, setRoundTrip] = useState(params.depart ? !!params.return : true);
  const [depart, setDepart] = useState(params.depart ?? addDays(today(), 21));
  const [ret, setRet] = useState(params.return ?? addDays(today(), 28));
  const askedAdults = Math.min(9, Math.max(1, Number(params.adults) || 1));
  const askedCabin: Cabin = CABINS.includes(params.cabin as Cabin) ? (params.cabin as Cabin) : 'economy';
  const [adults, setAdults] = useState(askedAdults);
  const [cabin, setCabin] = useState<Cabin>(askedCabin);
  const [prices, setPrices] = useState<string[]>([]);
  const [duration, setDuration] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [stops, setStops] = useState<StopsPick[]>([]);
  const [airline, setAirline] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('best');
  const { width } = useWindowDimensions();
  const narrow = width < 700;
  const phone = usePhone();

  // The search that ran is the one in the URL, so Back and reloads keep it.
  const requested: RouteSearch | null =
    params.from && params.to && params.depart
      ? { from: params.from, to: params.to, depart: params.depart, ret: params.return || undefined, adults: askedAdults, cabin: askedCabin }
      : null;
  const me = useStore(selectCurrentUser);
  // Bumped by "Try again" when the server couldn't confirm a signed-in traveller, so the same search runs again.
  const [tries, setTries] = useState(0);
  const { loading, answer } = useFlightSearch(requested, `${me?.id ?? ''}-${tries}`);
  /** Signed in here, but the server couldn't check the sign-in (not a signed-out visitor). */
  const signInTrouble = answer?.error === 'sign-in' && !!me;
  // When nothing was found the server shows the nearest date or airport with flights; `asked` is what is on screen.
  const adjusted = requested ? adjustedNote(requested, answer) : null;
  const asked: RouteSearch | null = requested && answer?.flights?.length ? { ...requested, from: answer.from, to: answer.to, depart: answer.depart, ret: answer.return } : requested;

  /** Runs the search in the form, with any just-changed trip options (which can't wait for state). */
  const search = (over: Partial<SearchFormValue> = {}) => {
    const v = { from, to, roundTrip, depart, ret, adults, cabin, ...over };
    if (!me) return askToJoin({ reason: 'search', resume: () => search(over) });
    const a = originCode(v.from) ?? (/^[A-Za-z]{3}$/.test(v.from.trim()) ? v.from.trim().toUpperCase() : undefined);
    const b = originCode(v.to) ?? (/^[A-Za-z]{3}$/.test(v.to.trim()) ? v.to.trim().toUpperCase() : undefined);
    if (!a) return setProblem('Pick the city or airport you’re flying from.');
    if (!b) return setProblem('Pick the city or airport you’re flying to.');
    if (a === b) return setProblem('From and To are the same airport.');
    if (!v.depart || v.depart < today()) return setProblem('Pick a departure date from today on.');
    if (v.roundTrip && (!v.ret || v.ret < v.depart)) return setProblem('The return date is before the departure date.');
    setProblem(null);
    // Searching the same thing again re-asks if the last answer was an error (answers with flights are kept).
    setTries((n) => n + 1);
    rememberSearch(a, b);
    setStops([]);
    setAirline([]);
    setTimes([]);
    setPrices([]);
    setDuration([]);
    router.setParams({
      from: a,
      to: b,
      depart: v.depart,
      return: v.roundTrip ? v.ret : '',
      adults: v.adults > 1 ? String(v.adults) : '',
      cabin: v.cabin === 'economy' ? '' : v.cabin,
      out: '',
      back: '',
    });
  };

  // Round trips are picked in two steps, like Google Flights: the flight out, then the flight back.
  // The picked flight out lives in the URL too, so Back and reloads keep it. Times, durations and prices
  // mean a different flight in each step, so those filters start over; stops and airline carry on.
  const pickOut = (key: string) => {
    setTimes([]);
    setDuration([]);
    setPrices([]);
    router.setParams({ out: key, back: '' });
    if (Platform.OS === 'web') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  // Step 3: both flights side by side with the round-trip price, one Book and Add to trip.
  const pickBack = (key: string) => {
    router.setParams({ back: key });
    if (Platform.OS === 'web') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const change = (p: Partial<SearchFormValue>) => {
    if (p.from !== undefined) setFrom(p.from);
    if (p.to !== undefined) setTo(p.to);
    if (p.roundTrip !== undefined) setRoundTrip(p.roundTrip);
    if (p.depart !== undefined) setDepart(p.depart);
    if (p.ret !== undefined) setRet(p.ret);
    if (p.adults !== undefined) setAdults(p.adults);
    if (p.cabin !== undefined) setCabin(p.cabin);
  };
  // Trip type, travellers and cabin sit on the results row, so changing one searches again straight
  // away (like Google Flights). Before any search they just set up the form.
  const changeOption = (p: Partial<SearchFormValue>) => {
    change(p);
    if (asked) search(p);
  };

  const all = answer?.flights ?? [];
  const airlines = [...new Set(all.map((f) => f.airline).filter(Boolean))].sort();

  // Round trips share a flight out: group them so each flight out is listed once.
  const groups: Group[] = [];
  const at = new Map<string, Group>();
  for (const f of all) {
    const key = f.back ? outKey(f) : f.id;
    const g = at.get(key);
    if (g) g.flights.push(f);
    else {
      const ng = { key, flights: [f] };
      at.set(key, ng);
      groups.push(ng);
    }
  }
  const isRound = all.some((f) => f.back);
  const chosen = isRound && params.out ? at.get(params.out) : undefined;
  const trip = chosen && params.back ? chosen.flights.find((f) => backKey(f) === params.back) : undefined;
  const step: 'oneway' | 'out' | 'back' | 'review' = !isRound ? 'oneway' : trip ? 'review' : chosen ? 'back' : 'out';

  // Each step lists one flight per row. The rows are SearchFlights whose `out` is the flight shown, so
  // the filters, sorts and tags work the same in every step; `keyOf` maps a row to what picking it sets.
  //  - Flight out: one row per flight out, priced at its cheapest round trip ("from").
  //  - Flight back: the ways back that pair with the chosen flight out, each priced as the round trip.
  const keyOf = new Map<string, string>();
  const pool: SearchFlight[] =
    step === 'oneway'
      ? all
      : step === 'out'
        ? groups.map((g) => {
            const cheapest = g.flights.reduce((a, b) => (b.price < a.price ? b : a));
            const row = { ...cheapest, id: `out:${g.key}`, back: undefined };
            keyOf.set(row.id, g.key);
            return row;
          })
        : chosen!.flights.map((f) => {
            const row = { ...f, id: `back:${f.id}`, out: f.back!, back: undefined };
            keyOf.set(row.id, backKey(f));
            return row;
          });
  const score = scorer(pool);
  const results = pool
    .filter(
      (f) =>
        (!stops.length || stops.includes(stopsOf(f))) &&
        (!airline.length || airline.includes(f.airline)) &&
        (!times.length || TIMES.some((t) => times.includes(t.value) && t.test(hourOf(f.out)))) &&
        (!prices.length || PRICES.some((p) => prices.includes(p.value) && f.price >= p.min && f.price < p.max)) &&
        (!duration.length || DURATIONS.some((d) => duration.includes(d.value) && (f.out.minutes ?? Infinity) <= d.max)),
    )
    .sort((a, b) =>
      sort === 'best'
        ? score(a) - score(b) || a.price - b.price
        : sort === 'fastest'
          ? totalMinutes(a) - totalMinutes(b) || a.price - b.price
          : sort === 'earliest'
            ? a.out.depart.localeCompare(b.out.depart) || a.price - b.price
            : a.price - b.price || totalMinutes(a) - totalMinutes(b),
    );
  const tags = tagsFor(results);
  // The pinned flight out keeps the card (price, Best/Cheapest tags) it had when it was picked.
  const outRows = step === 'back' ? groups.map((g) => ({ ...g.flights.reduce((a, b) => (b.price < a.price ? b : a)), id: `out:${g.key}`, back: undefined })) : [];
  const pinnedRow = step === 'back' ? outRows.find((r) => r.id === `out:${params.out}`) : undefined;
  const outTags = tagsFor(outRows);
  const filtered = !!(stops.length || airline.length || times.length || prices.length || duration.length);
  const paging = usePaging(results, `${asked?.from}-${asked?.to}-${asked?.depart}-${asked?.ret}-${step}-${params.out}-${sort}-${stops}-${airline}-${times}-${prices}-${duration}`, 15);
  const priceOptions = PRICES.filter((p) => pool.some((f) => f.price >= p.min && f.price < p.max));
  // Durations only once flights have them (recent fares sometimes don't), and only bands that change something.
  const longest = Math.max(0, ...pool.map((f) => f.out.minutes ?? 0));
  const shortest = Math.min(...pool.map((f) => f.out.minutes ?? Infinity));
  const durationOptions = DURATIONS.filter((d) => d.max >= shortest && d.max < longest);
  const party = answer?.adults ?? 1;
  const pricedCabin = answer?.cabin ?? 'economy';
  const options = <TripOptions value={{ roundTrip, adults, cabin }} onChange={changeOption} />;

  return (
    <Screen>
      <FlightTabs active="search" intro="Every flight on a route and date, not just deals. Pick one and book it with the airline or Aviasales." />

      <FlightSearchForm value={{ from, to, roundTrip, depart, ret, adults, cabin }} onChange={change} onSearch={() => search()} problem={problem} />

      {asked ? (
        <>
          <FilterBar
            count={results.length}
            noun={step === 'out' ? ['flight out', 'flights out'] : step === 'back' || step === 'review' ? ['flight back', 'flights back'] : ['flight', 'flights']}
            onClear={filtered ? () => (setStops([]), setAirline([]), setTimes([]), setPrices([]), setDuration([])) : undefined}
            sorts={SORTS}
            sort={sort}
            onSort={setSort}>
            {/* Phone Filters sheet: trip type, travellers and cabin are sections of chips, one under another. */}
            <View style={phone ? styles.optionsSheet : styles.optionsRow}>
              {options}
              {narrow ? null : <Divider />}
            </View>
            <MultiSelect label="Stops" values={stops} options={STOP_OPTIONS} onChange={setStops} />
            <MultiSelect label="Airline" values={airline} options={airlines.map((a) => ({ value: a, label: a }))} onChange={setAirline} />
            <MultiSelect label="Times" values={times} options={TIMES.map((t) => ({ value: t.value, label: t.label }))} onChange={setTimes} />
            <MultiSelect label="Price" values={prices} options={priceOptions.map((p) => ({ value: p.value, label: p.label }))} onChange={setPrices} />
            {durationOptions.length ? (
              <MultiSelect label="Duration" values={duration} options={durationOptions.map((d) => ({ value: d.value, label: d.label }))} onChange={setDuration} />
            ) : null}
          </FilterBar>
          {/* Phones: no search summary (the form above says it all); only a note when fares aren't live. */}
          {(narrow && !loading && answer?.source === 'live') || (!loading && answer?.error && !answer.flights?.length) ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            {narrow && !loading
              ? 'Recent fares, so some flights may be missing.'
              : loading
              ? `Searching ${asked.from} → ${asked.to}…`
              : `${asked.from} → ${asked.to}, ${asked.ret ? `${formatDay(asked.depart)} to ${formatDay(asked.ret)}, round trip` : `${formatDay(asked.depart)}, one way`}, ${CABIN_LABELS[pricedCabin].toLowerCase()}, ${party === 1 ? 'one adult' : `${party} adults, total price`}. ${
                  answer?.source === 'live'
                    ? `${checkedLabel(answer) ?? 'Live prices'}. Prices change often; we recheck every few hours.`
                    : `Fares travellers found in the last few days, so some flights may be missing. Book shows every flight${
                        asked.cabin !== pricedCabin || (asked.adults ?? 1) !== party ? `, in ${CABIN_LABELS[asked.cabin ?? 'economy'].toLowerCase()} for ${asked.adults ?? 1}` : ''
                      }.`
                }`}
          </ThemedText>
          )}
          {/* The same route and dates on our other flight partners, for travellers who like to compare. */}
          {loading ? null : <CompareFlights from={asked.from} to={asked.to} depart={asked.depart} ret={asked.ret} adults={asked.adults} cabin={asked.cabin} />}
          {!loading && answer?.source === 'live' && me && !LIVE_FLIGHT_PLANS.includes(me.plan) ? (
            <Pressable onPress={() => router.push('/pricing')} accessibilityRole="link">
              <ThemedText type="small" themeColor="textSecondary">
                Free searches can show prices up to a day old. <ThemedText type="small" style={{ color: Accent }}>Live prices on paid plans →</ThemedText>
              </ThemedText>
            </Pressable>
          ) : null}
          {adjusted ? (
            <ThemedText type="small" style={{ color: Accent }}>
              {adjusted}
            </ThemedText>
          ) : null}
          {!loading && searchUseNote(answer) ? (
            <ThemedText type="small" themeColor="textSecondary">
              {searchUseNote(answer)}
              {answer?.error === 'allowance-used' || answer?.use?.freeLeft === 0 ? (
                <>
                  {' '}
                  <ThemedText type="small" style={{ color: Accent }} onPress={() => router.push('/credits' as Href)}>
                    Get Travel credits
                  </ThemedText>
                  {' · '}
                  <ThemedText type="small" style={{ color: Accent }} onPress={() => router.push('/pricing')}>
                    See plans
                  </ThemedText>
                </>
              ) : null}
            </ThemedText>
          ) : null}
          {loading ? <Skeleton /> : null}
          {!loading && !results.length ? (
            <View style={{ gap: Spacing.two, alignItems: 'flex-start' }}>
              <ThemedText themeColor="textSecondary">
                {all.length
                  ? 'No flights match these filters.'
                  : signInTrouble
                    ? SIGN_IN_TROUBLE
                  : answer?.error === 'sign-in'
                    ? 'Create a free account to search flights.'
                    : answer?.error === 'slow-down'
                      ? `You’ve searched a lot just now. Live searches are limited to ${answer.limit?.perHour ?? 20} an hour and ${answer.limit?.perDay ?? 60} a day on your plan, so please try again a little later. Searches you’ve already made still open instantly.`
                      : answer?.error && answer.error.startsWith('bad')
                        ? 'Check the airports and dates.'
                        : 'We couldn’t find fares for these dates yet.'}
              </ThemedText>
              {signInTrouble ? (
                <Button label="Try again" onPress={() => setTries((n) => n + 1)} />
              ) : answer?.error === 'sign-in' ? (
                <Button label="Create a free account" onPress={() => askToJoin({ reason: 'search', resume: () => search() })} />
              ) : null}
              {!all.length && answer && !answer.error?.startsWith('bad') && answer.error !== 'sign-in' && answer.error !== 'slow-down' ? (
                <Button label="See every flight on Aviasales" variant="secondary" onPress={() => openPartner(aviasalesLink(asked), 'flights')} />
              ) : null}
            </View>
          ) : null}
          {step === 'review' ? (
            <TripReview
              trip={trip!}
              narrow={narrow}
              party={party}
              onChangeOut={() => router.setParams({ out: '', back: '' })}
              onChangeBack={() => router.setParams({ back: '' })}
            />
          ) : null}
          {step === 'back' && pinnedRow ? (
            <ResultCard
              row={pinnedRow}
              flight={pinnedRow}
              tags={outTags.get(pinnedRow.id)}
              narrow={narrow}
              shaded={false}
              party={party}
              picked
              onPick={() => router.setParams({ out: '', back: '' })}
              priceNote="round trip"
              fromPrice={chosen!.flights.length > 1}
            />
          ) : null}
          {(step === 'out' || step === 'back') && !loading && results.length ? (
            <StepHeading
              step={step === 'out' ? 1 : 2}
              narrow={narrow}
              title={`${narrow ? 'Flight' : 'Choose your flight'} ${step === 'out' ? 'out' : 'back'} · ${formatDay(step === 'out' ? asked.depart : (asked.ret ?? asked.depart))}`}
              note={
                step === 'out'
                  ? 'Round-trip fares are priced as a pair, so each price is the cheapest round trip with that flight out. Choose one to see the flights back, or tap + to add just this flight to a trip.'
                  : `Each price is the whole round trip${party > 1 ? ` for ${party}` : ''}. Choose one to see both flights together, then book or add them to a trip. The + here adds just this flight back to a trip.`
              }
            />
          ) : null}
          {step === 'review' ? null : (
            <View style={{ gap: Spacing.two }}>
              {paging.page.map((f, i) => (
                <ResultCard
                  key={f.id}
                  row={f}
                  flight={f}
                  tags={tags.get(f.id)}
                  narrow={narrow}
                  shaded={i % 2 === 1}
                  party={party}
                  onPick={step === 'out' ? () => pickOut(keyOf.get(f.id)!) : step === 'back' ? () => pickBack(keyOf.get(f.id)!) : undefined}
                  priceNote={step === 'oneway' ? undefined : 'round trip'}
                  fromPrice={step === 'out' && (at.get(keyOf.get(f.id)!)?.flights.length ?? 0) > 1}
                />
              ))}
            </View>
          )}
          {step === 'review' ? null : (
            <ShowMore
              shown={paging.shown}
              total={paging.total}
              noun={step === 'out' ? 'flights out' : step === 'back' ? 'flights back' : 'flights'}
              onPress={paging.more}
            />
          )}
        </>
      ) : (
        // Before a search, the trip options sit where the filters will be.
        <>
          <View style={styles.optionsRow}>{options}</View>
          <FlightSearchEmpty
            from={from}
            onPick={(code) => {
              change({ to: code });
              search({ to: code });
            }}
            onRoute={(a, b) => {
              change({ from: a, to: b });
              search({ from: a, to: b });
            }}
          />
        </>
      )}
    </Screen>
  );
}

/** Aviasales search for the asked dates. The server adds our marker; /api/go adds it here. */
function aviasalesLink(s: RouteSearch) {
  const ddmm = (iso: string) => `${iso.slice(8, 10)}${iso.slice(5, 7)}`;
  const cls = { economy: '', premium_economy: 'w', business: 'c', first: 'f' }[s.cabin ?? 'economy'];
  return `https://www.aviasales.com/search/${s.from}${ddmm(s.depart)}${s.to}${s.ret ? ddmm(s.ret) : ''}${cls}${s.adults ?? 1}`;
}

function Divider() {
  const theme = useTheme();
  return <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />;
}

/**
 * One result. `row.out` is the flight shown; `flight` is the fare Book and Add to trip use (for a
 * flight back, the whole round trip). With `onPick` (round trip, step 1) the row is a choice, not a booking.
 */
function ResultCard({
  row,
  flight,
  tags,
  narrow,
  shaded,
  party,
  onPick,
  priceNote,
  fromPrice,
  picked,
}: {
  row: SearchFlight;
  flight: SearchFlight;
  tags?: Tag[];
  narrow: boolean;
  shaded: boolean;
  party: number;
  onPick?: () => void;
  priceNote?: string;
  fromPrice?: boolean;
  /** The chosen flight: same card, just outlined in green (same border width, so nothing resizes). */
  picked?: boolean;
}) {
  const theme = useTheme();
  // Every other card gets a faint tint, so neighbouring rows are easy to tell apart.
  const dark = theme.background === '#000000';
  const tint = dark ? '#141518' : '#F4F5F7';
  const box = [
    styles.card,
    { backgroundColor: shaded ? tint : theme.background, borderColor: picked ? Accent : theme.backgroundSelected },
    picked && ({ boxShadow: `0 0 0 1px ${Accent}` } as object),
  ];
  const inner = (
    <LegRow
      leg={row.out}
      airline={row.airline}
      code={row.airlineCode}
      flight={flight}
      shownPrice={row.price}
      tags={tags}
      narrow={narrow}
      party={party}
      onPick={onPick}
      priceNote={priceNote}
      fromPrice={fromPrice}
    />
  );
  if (!onPick) return <View style={box}>{inner}</View>;
  return (
    <Pressable
      onPress={onPick}
      accessibilityRole="button"
      accessibilityLabel={`Choose the ${formatTime(row.out.depart.slice(11, 16))} ${row.airline} flight out, round trip ${fromPrice ? 'from ' : ''}${priceText(row)}`}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [box, hovered && { borderColor: theme.textSecondary }]}>
      {inner}
    </Pressable>
  );
}

/**
 * One picked flight: its label and day, Change, the timetable row, and "+ Add to trip" for just this
 * flight (no price: fares are for the round trip). `flight.out` is the flight shown.
 */
function PickedLeg({ label, flight, narrow, party, onChange }: { label: string; flight: SearchFlight; narrow: boolean; party: number; onChange: () => void }) {
  return (
    <View>
      <View style={styles.sectionLabel}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.labelText} numberOfLines={1}>
          {`${label} · ${formatDay(flight.out.depart.slice(0, 10))}`.toUpperCase()}
        </ThemedText>
        <Pressable onPress={onChange} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Change ${label.replace('✓ ', '').toLowerCase()}`}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            Change
          </ThemedText>
        </Pressable>
      </View>
      <View style={narrow ? undefined : styles.pickedRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <LegRow leg={flight.out} airline={flight.airline} code={flight.airlineCode} narrow={narrow} />
        </View>
        <View style={narrow ? styles.pickRowNarrow : undefined}>
          <AddToTripButton flight={flight} party={party} short={false} oneLeg />
        </View>
      </View>
    </View>
  );
}

/**
 * Step 3, like Google Flights' review: both flights together, each with Change and its own + Add to trip,
 * then the round-trip price with Book (the one primary action) and + Add both to trip.
 */
function TripReview({
  trip,
  narrow,
  party,
  onChangeOut,
  onChangeBack,
}: {
  trip: SearchFlight;
  narrow: boolean;
  party: number;
  onChangeOut: () => void;
  onChangeBack: () => void;
}) {
  const theme = useTheme();
  const asBack = { ...trip, out: trip.back!, back: undefined };
  return (
    <View style={{ gap: Spacing.two }}>
      <StepHeading step={3} narrow={narrow} title="Your round trip" note="Book both flights together, start a new trip with them, or add them to a trip you have. Each flight also has its own + button." />
      <View style={[styles.card, { borderColor: Accent, borderWidth: 1.5, backgroundColor: theme.background, gap: Spacing.one }]}>
        <PickedLeg label="Flight out" flight={{ ...trip, back: undefined }} narrow={narrow} party={party} onChange={onChangeOut} />
        <View style={[styles.reviewRule, { backgroundColor: theme.backgroundSelected }]} />
        <PickedLeg label="Flight back" flight={asBack} narrow={narrow} party={party} onChange={onChangeBack} />
        <View style={[styles.reviewRule, { backgroundColor: theme.backgroundSelected }]} />
        <View style={[styles.reviewTotal, narrow && styles.reviewTotalNarrow]}>
          <View style={{ gap: 2 }}>
            <ThemedText style={styles.reviewPrice}>{priceText(trip)}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {`Round trip, both flights${party > 1 ? `, total for ${party} adults` : ''}`}
            </ThemedText>
            {trip.bookId ? (
              <Pressable onPress={() => openAirlineSite(trip.bookId!, trip.link)} hitSlop={6}>
                <ThemedText type="small" style={{ color: theme.textSecondary, textDecorationLine: 'underline' }}>
                  Book on the airline site
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
          <View style={[styles.reviewActions, narrow && styles.reviewActionsNarrow]}>
            <StartTripButton flight={trip} />
            <AddToTripButton flight={trip} party={party} short={false} label="+ Add both to a trip" />
            <Button label="Book round trip ↗" onPress={() => openPartner(trip.link, 'flights')} style={narrow ? { alignSelf: 'stretch' } : undefined} />
          </View>
        </View>
      </View>
    </View>
  );
}

/** "1 · Choose your flight out" with a line on how the prices work. */
function StepHeading({ step, title, note, narrow }: { step: 1 | 2 | 3; title: string; note: string; narrow?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.stepHeading}>
      <View style={styles.stepTitleRow}>
        <View style={[styles.stepNum, { backgroundColor: theme.text }]}>
          <ThemedText style={[styles.stepNumText, { color: theme.background }]}>{step}</ThemedText>
        </View>
        <ThemedText type="smallBold" style={{ fontSize: 16, lineHeight: 22 }}>
          {title}
        </ThemedText>
        {/* Phones: just the title; the cards say the rest. */}
        {narrow ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            {`Step ${step} of 3`}
          </ThemedText>
        )}
      </View>
      {narrow ? null : (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      )}
    </View>
  );
}

const priceText = (f: SearchFlight, n = f.price) => (f.currency === 'USD' ? money(n) : `${n.toLocaleString('en-US')} ${f.currency}`);

/**
 * One flight as a row: logo · 7:25 AM ——●—— 11:15 AM · airline and flight numbers · price and Book.
 * The line between the times shows the duration above it and the stops below; each stop is a dot.
 * With `flight`, the row carries its price, tags and Book (one-way flights and the ways back).
 */
function LegRow({
  leg,
  airline,
  code,
  flight,
  shownPrice,
  tags,
  narrow,
  party = 1,
  onPick,
  priceNote,
  fromPrice,
}: {
  leg: SearchLeg;
  airline: string;
  code: string;
  flight?: SearchFlight;
  /** The price on the row, when it isn't the fare's own (never, today: kept for clarity). */
  shownPrice?: number;
  tags?: Tag[];
  narrow: boolean;
  party?: number;
  /** Round trip, step 1: the row picks this flight out instead of booking. */
  onPick?: () => void;
  /** Small line under the price, e.g. "round trip". */
  priceNote?: string;
  /** Prefix the price with "from" (other ways back cost more). */
  fromPrice?: boolean;
}) {
  const theme = useTheme();
  usePrefs();
  const days = leg.arrive ? Math.round((Date.parse(`${leg.arrive.slice(0, 10)}T00:00:00Z`) - Date.parse(`${leg.depart.slice(0, 10)}T00:00:00Z`)) / 864e5) : 0;
  const carrier = (
    <View style={[styles.carrier, narrow && styles.carrierNarrow]}>
      <ThemedText type="small" numberOfLines={1} style={{ fontSize: 13, lineHeight: 18 }}>
        {airline || 'Several airlines'}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>
        {leg.flights.join(' · ')}
      </ThemedText>
    </View>
  );
  const tagRow = tags?.length ? (
    <View style={styles.tags}>
      {tags.map((t) => (
        <View key={t} style={[styles.tag, { backgroundColor: TAG_COLORS[t].bg }]}>
          <ThemedText style={[styles.tagText, { color: TAG_COLORS[t].fg }]}>{TAG_LABELS[t]}</ThemedText>
        </View>
      ))}
    </View>
  ) : null;
  const price = flight ? (
    <View style={[styles.priceCol, narrow && styles.priceColNarrow]}>
      {narrow ? null : tagRow}
      <ThemedText style={styles.price}>
        {fromPrice ? <ThemedText style={styles.fromText}>from </ThemedText> : null}
        {priceText(flight, shownPrice ?? flight.price)}
      </ThemedText>
      {/* Phones: the step heading already says the prices are for the round trip. */}
      {priceNote && !narrow ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
          {priceNote}
        </ThemedText>
      ) : null}
      {flight.bookId && !narrow && !onPick ? (
        <Pressable onPress={() => openAirlineSite(flight.bookId!, flight.link)} hitSlop={6}>
          <ThemedText type="small" style={{ color: theme.textSecondary, fontSize: 12, lineHeight: 16, textDecorationLine: 'underline' }}>
            Airline site
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  ) : null;
  const book = onPick ? (
    <View style={styles.actions}>
      {/* Just this flight out, with no price: the fare shown is for the round trip. */}
      {flight ? <AddToTripButton flight={flight} party={party} short={narrow} oneLeg /> : null}
      <View style={styles.pick}>
        <ThemedText style={styles.pickText}>{narrow ? 'Choose ›' : 'Choose flight ›'}</ThemedText>
      </View>
    </View>
  ) : flight ? (
    <View style={styles.actions}>
      <AddToTripButton flight={flight} party={party} short={narrow} />
      <BookButton onPress={() => openPartner(flight.link, 'flights')} />
    </View>
  ) : null;

  const timeline = (
    <View style={[styles.timeline, narrow && styles.timelineNarrow]}>
      <View style={[styles.end, narrow && styles.endNarrow]}>
        <ThemedText style={[styles.time, narrow && styles.timeNarrow]} numberOfLines={1}>
          {formatTime(leg.depart.slice(11, 16))}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.code}>
          {leg.from}
        </ThemedText>
      </View>
      <Track leg={leg} narrow={narrow} />
      <View style={[styles.end, narrow && styles.endNarrow, { alignItems: 'flex-end' }]}>
        <ThemedText style={[styles.time, narrow && styles.timeNarrow]} numberOfLines={1}>
          {leg.arrive ? formatTime(leg.arrive.slice(11, 16)) : '—'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.code}>
          {days > 0 ? <ThemedText style={styles.plus}>{`+${days} ${days === 1 ? 'day' : 'days'}  `}</ThemedText> : null}
          {leg.to}
        </ThemedText>
      </View>
    </View>
  );

  if (narrow) {
    // Phones: two lines. Logo and times; then airline · flight number (and tags), with the price and
    // its buttons on the right. Choosing a flight out is a tap on the whole card (the › after the price).
    return (
      <View style={styles.rowNarrow}>
        <View style={styles.topNarrow}>
          <Logo code={code} />
          {timeline}
        </View>
        <View style={styles.bottomNarrow}>
          <View style={styles.carrierLine}>
            <ThemedText type="small" numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, flexShrink: 1 }}>
              {airline || 'Several airlines'}
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                {leg.flights.length ? `  ${leg.flights.join(' · ')}` : ''}
              </ThemedText>
            </ThemedText>
            {tagRow}
          </View>
          {flight ? (
            <View style={styles.buyNarrow}>
              {onPick ? <AddToTripButton flight={flight} party={party} short oneLeg /> : null}
              {price}
              {onPick ? <ThemedText style={styles.chevron}>›</ThemedText> : book}
            </View>
          ) : null}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.row}>
      <Logo code={code} />
      {timeline}
      {carrier}
      {flight ? (
        <View style={styles.buy}>
          {price}
          {book}
        </View>
      ) : (
        <View style={styles.buy} />
      )}
    </View>
  );
}

/** The line between the times: duration above, a dot per stop on it, the stops below. */
function Track({ leg, narrow }: { leg: SearchLeg; narrow: boolean }) {
  const theme = useTheme();
  const stopText = leg.stops === 0 ? 'Nonstop' : `${leg.stops} ${leg.stops === 1 ? 'stop' : 'stops'}${leg.via.length ? ` · ${leg.via.join(', ')}` : ''}`;
  return (
    <View style={[styles.track, narrow && { minWidth: 48 }]}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.trackText} numberOfLines={1}>
        {leg.minutes ? formatDuration(leg.minutes) : ' '}
      </ThemedText>
      <View style={styles.lineBox}>
        <View style={[styles.line, { backgroundColor: theme.textSecondary }]} />
        <View style={styles.dots}>
          {Array.from({ length: leg.stops }, (_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: theme.background, borderColor: '#C2410C' }]} />
          ))}
        </View>
      </View>
      <ThemedText type="small" style={[styles.trackText, { color: leg.stops === 0 ? Accent : '#C2410C', fontWeight: '600' }]} numberOfLines={1}>
        {stopText}
      </ThemedText>
    </View>
  );
}

/** The airline's logo; if the first source has none, the second; if neither, its two-letter code. */
function Logo({ code }: { code: string }) {
  const theme = useTheme();
  const [failed, setFailed] = useState(0);
  const uri = failed === 0 ? airlineLogoUrl(code) : failed === 1 ? airlineLogoFallbackUrl(code) : null;
  return (
    <View style={[styles.logoBox, { backgroundColor: theme.backgroundElement }]}>
      {code && uri ? (
        <Image key={uri} source={{ uri }} style={styles.logo} contentFit="contain" onError={() => setFailed((n) => n + 1)} accessibilityIgnoresInvertColors />
      ) : code ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.logoCode}>
          {code}
        </ThemedText>
      ) : null}
    </View>
  );
}

function BookButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [styles.book, (pressed || hovered) && { opacity: 0.85 }]}>
      <ThemedText style={styles.bookText}>Book ↗</ThemedText>
    </Pressable>
  );
}

/** An airport's city for item titles ("Salt Lake City"), or its code when we don't know it. */

/**
 * "+ Add to trip": both flights go onto the trip's days with times, airports and flight numbers, and the
 * fare goes on the flight out in the trip's budget. The picker also offers a new trip to the destination.
 */
function AddToTripButton({ flight: f, party, oneLeg, label }: { flight: SearchFlight; party: number; short?: boolean; oneLeg?: boolean; label?: string }) {
  const theme = useTheme();
  const [inTrip, setInTrip] = useState<string | null>(null);
  const open = () =>
    openTripPicker({
      name: f.back ? `Flights to ${cityOf(f.out.to)} and back` : `Flight to ${cityOf(f.out.to)}`,
      where: cityOf(f.out.to),
      items: [legItem(f.out, f.airline), ...(f.back ? [legItem(f.back, f.airline)] : [])],
      cost: oneLeg ? undefined : { amount: f.price, currency: f.currency, perPerson: false },
      newTripTitle: tripTitle(f, oneLeg),
      newTripDates: tripDates(f, oneLeg),
      onAdded: (t) => setInTrip(t.title),
      onUndone: () => setInTrip(null),
    });
  const tip = oneLeg ? `Add this ${f.out.from} to ${f.out.to} flight to a trip` : 'Add to trip';
  const asked = inTrip ? `Added to ${inTrip}` : oneLeg ? `Add the ${f.out.from} to ${f.out.to} flight to a trip` : `Add to a trip${party > 1 ? ` (price for ${party})` : ''}`;
  // On result rows it is the small + used elsewhere (the name shows on hover), which leaves room for the price.
  if (!label) {
    return (
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={asked}
        // The browser's own hover tooltip (react-native-web doesn't pass `title` on, so set it on the element).
        ref={(el) => (el as unknown as HTMLElement | null)?.setAttribute?.('title', inTrip ? `Added to ${inTrip}` : tip)}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.addIcon,
          { borderColor: inTrip ? Accent : hovered ? theme.textSecondary : theme.backgroundSelected, backgroundColor: theme.background },
        ]}>
        <LineIcon name={inTrip ? 'check' : 'plus'} color={inTrip ? Accent : theme.text} size={16} />
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={asked}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.addTrip,
        { borderColor: inTrip ? Accent : hovered ? theme.textSecondary : theme.backgroundSelected, backgroundColor: theme.background },
      ]}>
      <ThemedText style={[styles.addTripText, { color: inTrip ? Accent : theme.text }]} numberOfLines={1}>
        {inTrip ? '✓ Added' : label}
      </ThemedText>
    </Pressable>
  );
}

/** The days a trip with these flights covers: first take-off to last landing. */

/**
 * "Start a trip with these flights": one tap makes a new trip named for the city and dates, puts both
 * flights on its days with the fare in the budget, and opens it. (The trip picker's New trip does the
 * same from + Add to trip, without opening it.)
 */
function StartTripButton({ flight: f }: { flight: SearchFlight }) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const start = async () => {
    if (!selectCurrentUser(getState())) return askToJoin({ reason: 'plan', resume: () => void startNow() });
    await startNow();
  };
  const startNow = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const { start: plannedStart, end: plannedEnd } = tripDates(f);
      const trip = await createTrip({ title: tripTitle(f), visibility: 'private', coverEmoji: '✈️', destination: cityOf(f.out.to), plannedStart, plannedEnd });
      const legs = [f.out, ...(f.back ? [f.back] : [])];
      for (const [n, leg] of legs.entries()) {
        const id = await addItem(trip.id, legItem(leg, f.airline));
        if (n === 0) await setItemCost(trip.id, id, { amount: f.price, currency: f.currency, perPerson: false }).catch(() => undefined);
      }
      router.push({ pathname: '/trips/[id]', params: { id: trip.id } });
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setProblem((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View>
      <Pressable
        onPress={start}
        disabled={busy}
        accessibilityRole="button"
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.addTrip,
          { borderColor: hovered ? theme.textSecondary : theme.backgroundSelected, backgroundColor: theme.background, opacity: busy ? 0.6 : 1 },
        ]}>
        <ThemedText style={[styles.addTripText, { color: theme.text }]} numberOfLines={1}>
          {busy ? 'Starting your trip…' : '✈︎ Start a new trip with these'}
        </ThemedText>
      </Pressable>
      {problem ? (
        <ThemedText type="small" style={{ color: '#C2410C' }}>
          {problem}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Three quiet rows while the search runs. */
function Skeleton() {
  const theme = useTheme();
  return (
    <View style={{ gap: Spacing.two }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={[styles.card, styles.skeleton, { borderColor: theme.backgroundSelected }]}>
          <View style={[styles.logoBox, { backgroundColor: theme.backgroundElement }]} />
          <View style={{ flex: 1, gap: 8 }}>
            <View style={[styles.bone, { width: '55%', backgroundColor: theme.backgroundElement }]} />
            <View style={[styles.bone, { width: '30%', backgroundColor: theme.backgroundElement }]} />
          </View>
          <View style={[styles.bone, { width: 64, height: 28, backgroundColor: theme.backgroundElement }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  optionsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two, zIndex: 5 },
  optionsSheet: { gap: Spacing.four },
  divider: { width: 1, height: 22, marginHorizontal: 2 },
  card: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  sectionLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, paddingTop: 4 },
  labelText: { fontSize: 11, lineHeight: 14, letterSpacing: 0.6, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: 8 },
  rowNarrow: { gap: 6, paddingVertical: 2 },
  topNarrow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2 },
  bottomNarrow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingLeft: 42 },
  buyNarrow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  carrierLine: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 6, rowGap: 2 },
  chevron: { color: Accent, fontSize: 24, lineHeight: 24, fontWeight: '600', marginLeft: -2 },
  logoBox: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  logo: { width: 26, height: 26 },
  logoCode: { fontSize: 11, fontWeight: '700' },
  timeline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexGrow: 1, flexShrink: 1, flexBasis: 380, maxWidth: 480, minWidth: 0 },
  timelineNarrow: { flex: 1, flexBasis: 'auto', maxWidth: undefined },
  // Fixed widths so every row's line starts and ends in the same place.
  end: { width: 82 },
  endNarrow: { width: 78 },
  time: { fontSize: 16, lineHeight: 20, fontWeight: '600', fontVariant: ['tabular-nums'] },
  timeNarrow: { fontSize: 15, letterSpacing: -0.2 },
  plus: { fontSize: 11, lineHeight: 16, fontWeight: '600', color: '#C2410C' },
  code: { fontSize: 12, lineHeight: 16 },
  track: { flex: 1, alignItems: 'stretch', minWidth: 90 },
  trackText: { fontSize: 11, lineHeight: 14, textAlign: 'center' },
  lineBox: { height: 10, justifyContent: 'center', marginVertical: 1 },
  line: { height: 1.5, opacity: 0.45, borderRadius: 1 },
  dots: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 2 },
  carrier: { flex: 1, minWidth: 0, flexBasis: 160 },
  carrierNarrow: { flex: 0, flexBasis: 'auto' },
  buy: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minWidth: 300, justifyContent: 'flex-end' },
  priceCol: { alignItems: 'flex-end', gap: 2 },
  priceColNarrow: { gap: 0 },
  price: { fontSize: 18, lineHeight: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  tag: { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1 },
  tagText: { fontSize: 11, lineHeight: 16, fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  addIcon: { alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderWidth: 1, borderRadius: Radius.button },
  addTrip: { alignItems: 'center', borderWidth: 1, borderRadius: Radius.button, paddingHorizontal: 12, paddingVertical: 5 },
  addTripText: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  book: { backgroundColor: Accent, borderRadius: Radius.button, paddingHorizontal: 14, paddingVertical: 6 },
  bookText: { color: '#ffffff', fontSize: 13, lineHeight: 18, fontWeight: '700' },
  skeleton: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three },
  bone: { height: 12, borderRadius: 6 },
  fromText: { fontSize: 12, lineHeight: 22, fontWeight: '500' },
  pickRowNarrow: { flexDirection: 'row', justifyContent: 'flex-end', paddingLeft: 42 },
  pickedRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  reviewRule: { height: 1, marginVertical: 4 },
  reviewTotal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three, paddingVertical: 6 },
  reviewTotalNarrow: { flexDirection: 'column', alignItems: 'stretch' },
  reviewPrice: { fontSize: 24, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  // Phones: full-width buttons, Book on top.
  reviewActionsNarrow: { flexDirection: 'column-reverse', alignItems: 'stretch', flexWrap: 'nowrap', width: '100%' },
  reviewActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap', justifyContent: 'flex-end' },
  pick: { borderWidth: 1, borderColor: Accent, borderRadius: Radius.button, paddingHorizontal: 12, paddingVertical: 5 },
  pickText: { color: Accent, fontSize: 13, lineHeight: 18, fontWeight: '700' },
  stepHeading: { gap: 2, paddingTop: Spacing.one },
  stepTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  stepNum: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
});
