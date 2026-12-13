import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { FilterBar, MultiSelect } from '@/components/explore-ui';
import { FlightTabs } from '@/components/flight-tabs';
import { FlightSearchForm } from '@/components/flight-search-form';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { airlineLogoUrl } from '@/lib/airlines';
import { formatDay } from '@/lib/dates';
import { money } from '@/lib/deals';
import { originCode } from '@/lib/fares';
import { CABIN_LABELS, openAirlineSite, useFlightSearch, type Cabin, type RouteSearch, type SearchFlight, type SearchLeg } from '@/lib/flight-search';
import { useFromField } from '@/lib/flight-home';
import { formatDuration } from '@/lib/flight-times';
import { formatTime, usePrefs } from '@/lib/prefs';

type Sort = 'cheapest' | 'fastest' | 'earliest';
const SORTS: { value: Sort; label: string }[] = [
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

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Explore → Flights → Search: like Google Flights, every flight on a route and date, not
 * just deals. We don't sell tickets: Book opens Aviasales for the same dates (we earn a commission),
 * and Airline site opens the airline's page for that flight. The search lives in the URL, so a search
 * can be shared or reloaded (/flights/search?from=SAN&to=ATL&depart=2027-01-15&return=2027-01-22).
 */
export default function FlightSearchScreen() {
  const params = useLocalSearchParams<{ from?: string; to?: string; depart?: string; return?: string; adults?: string; cabin?: string }>();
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
  const [sort, setSort] = useState<Sort>('cheapest');

  // The search that ran is the one in the URL, so Back and reloads keep it.
  const asked: RouteSearch | null =
    params.from && params.to && params.depart
      ? { from: params.from, to: params.to, depart: params.depart, ret: params.return || undefined, adults: askedAdults, cabin: askedCabin }
      : null;
  const { loading, answer } = useFlightSearch(asked);

  const search = () => {
    const a = originCode(from) ?? (/^[A-Za-z]{3}$/.test(from.trim()) ? from.trim().toUpperCase() : undefined);
    const b = originCode(to) ?? (/^[A-Za-z]{3}$/.test(to.trim()) ? to.trim().toUpperCase() : undefined);
    if (!a) return setProblem('Pick the city or airport you’re flying from.');
    if (!b) return setProblem('Pick the city or airport you’re flying to.');
    if (a === b) return setProblem('From and To are the same airport.');
    if (!depart || depart < today()) return setProblem('Pick a departure date from today on.');
    if (roundTrip && (!ret || ret < depart)) return setProblem('The return date is before the departure date.');
    setProblem(null);
    setStops([]);
    setAirline([]);
    setTimes([]);
    setPrices([]);
    setDuration([]);
    router.setParams({ from: a, to: b, depart, return: roundTrip ? ret : '', adults: adults > 1 ? String(adults) : '', cabin: cabin === 'economy' ? '' : cabin });
  };

  const all = answer?.flights ?? [];
  const airlines = [...new Set(all.map((f) => f.airline).filter(Boolean))].sort();
  const results = all
    .filter(
      (f) =>
        (!stops.length || stops.includes(stopsOf(f))) &&
        (!airline.length || airline.includes(f.airline)) &&
        (!times.length || TIMES.some((t) => times.includes(t.value) && t.test(hourOf(f.out)))) &&
        (!prices.length || PRICES.some((p) => prices.includes(p.value) && f.price >= p.min && f.price < p.max)) &&
        (!duration.length || DURATIONS.some((d) => duration.includes(d.value) && (f.out.minutes ?? Infinity) <= d.max)),
    )
    .sort((a, b) =>
      sort === 'fastest'
        ? totalMinutes(a) - totalMinutes(b) || a.price - b.price
        : sort === 'earliest'
          ? a.out.depart.localeCompare(b.out.depart) || a.price - b.price
          : a.price - b.price || totalMinutes(a) - totalMinutes(b),
    );
  const cheapest = all.length ? Math.min(...all.map((f) => f.price)) : 0;
  const fastest = all.length ? Math.min(...all.map(totalMinutes)) : 0;
  const filtered = !!(stops.length || airline.length || times.length || prices.length || duration.length);
  const priceOptions = PRICES.filter((p) => all.some((f) => f.price >= p.min && f.price < p.max));
  // Durations only once flights have them (recent fares sometimes don't), and only bands that change something.
  const longest = Math.max(0, ...all.map((f) => f.out.minutes ?? 0));
  const shortest = Math.min(...all.map((f) => f.out.minutes ?? Infinity));
  const durationOptions = DURATIONS.filter((d) => d.max >= shortest && d.max < longest);
  const party = answer?.adults ?? 1;
  const pricedCabin = answer?.cabin ?? 'economy';

  return (
    <Screen>
      <FlightTabs active="search" intro="Every flight on a route and date, not just deals. Pick one and book it with the airline or Aviasales." />

      <FlightSearchForm
        value={{ from, to, roundTrip, depart, ret, adults, cabin }}
        onChange={(p) => {
          if (p.from !== undefined) setFrom(p.from);
          if (p.to !== undefined) setTo(p.to);
          if (p.roundTrip !== undefined) setRoundTrip(p.roundTrip);
          if (p.depart !== undefined) setDepart(p.depart);
          if (p.ret !== undefined) setRet(p.ret);
          if (p.adults !== undefined) setAdults(p.adults);
          if (p.cabin !== undefined) setCabin(p.cabin);
        }}
        onSearch={search}
        problem={problem}
      />

      {asked ? (
        <>
          <FilterBar
            count={results.length}
            noun={['flight', 'flights']}
            onClear={filtered ? () => (setStops([]), setAirline([]), setTimes([]), setPrices([]), setDuration([])) : undefined}
            sorts={SORTS}
            sort={sort}
            onSort={setSort}>
            <MultiSelect label="Stops" values={stops} options={STOP_OPTIONS} onChange={setStops} />
            <MultiSelect label="Airline" values={airline} options={airlines.map((a) => ({ value: a, label: a }))} onChange={setAirline} />
            <MultiSelect label="Times" values={times} options={TIMES.map((t) => ({ value: t.value, label: t.label }))} onChange={setTimes} />
            <MultiSelect label="Price" values={prices} options={priceOptions.map((p) => ({ value: p.value, label: p.label }))} onChange={setPrices} />
            {durationOptions.length ? (
              <MultiSelect label="Duration" values={duration} options={durationOptions.map((d) => ({ value: d.value, label: d.label }))} onChange={setDuration} />
            ) : null}
          </FilterBar>
          <ThemedText type="small" themeColor="textSecondary">
            {loading
              ? `Searching ${asked.from} → ${asked.to}…`
              : `${asked.from} → ${asked.to}, ${asked.ret ? `${formatDay(asked.depart)} to ${formatDay(asked.ret)}, round trip` : `${formatDay(asked.depart)}, one way`}, ${CABIN_LABELS[pricedCabin].toLowerCase()}, ${party === 1 ? 'one adult' : `${party} adults, total price`}. ${
                  answer?.source === 'live'
                    ? 'Live prices, which can still change when you book.'
                    : `Fares travellers found in the last few days, so some flights may be missing. Book shows every flight${
                        asked.cabin !== pricedCabin || (asked.adults ?? 1) !== party ? `, in ${CABIN_LABELS[asked.cabin ?? 'economy'].toLowerCase()} for ${asked.adults ?? 1}` : ''
                      }.`
                }`}
          </ThemedText>
          {!loading && !results.length ? (
            <View style={{ gap: Spacing.two, alignItems: 'flex-start' }}>
              <ThemedText themeColor="textSecondary">
                {all.length ? 'No flights match these filters.' : answer?.error && answer.error.startsWith('bad') ? 'Check the airports and dates.' : 'We couldn’t find fares for these dates yet.'}
              </ThemedText>
              {!all.length && answer && !answer.error?.startsWith('bad') ? (
                <Button
                  label="See every flight on Aviasales"
                  variant="secondary"
                  onPress={() => openPartner(aviasalesLink(asked), 'flights')}
                />
              ) : null}
            </View>
          ) : null}
          <View style={{ gap: Spacing.two }}>
            {results.map((f) => (
              <FlightRow key={f.id} flight={f} cheapest={f.price === cheapest} fastest={totalMinutes(f) === fastest && fastest < 9999} />
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

/** Aviasales search for the asked dates. The server adds our marker; /api/go adds it here. */
function aviasalesLink(s: RouteSearch) {
  const ddmm = (iso: string) => `${iso.slice(8, 10)}${iso.slice(5, 7)}`;
  const cls = { economy: '', premium_economy: 'w', business: 'c', first: 'f' }[s.cabin ?? 'economy'];
  return `https://www.aviasales.com/search/${s.from}${ddmm(s.depart)}${s.to}${s.ret ? ddmm(s.ret) : ''}${cls}${s.adults ?? 1}`;
}

/** One flight (or a round trip, both ways): times, duration, stops, airline, price, Book. */
function FlightRow({ flight: f, cheapest, fastest }: { flight: SearchFlight; cheapest: boolean; fastest: boolean }) {
  const { width } = useWindowDimensions();
  const narrow = width < 640;
  const theme = useTheme();
  usePrefs();
  const tags = [cheapest && 'Cheapest', fastest && 'Fastest'].filter(Boolean) as string[];
  return (
    <Card style={[styles.card, narrow && styles.cardNarrow]}>
      <View style={{ flex: 1, gap: Spacing.two }}>
        <LegLine leg={f.out} airline={f.airline} code={f.airlineCode} label={f.back ? 'Out' : undefined} />
        {f.back ? <LegLine leg={f.back} airline={f.airline} code={f.airlineCode} label="Back" /> : null}
      </View>
      <View style={[styles.priceCol, narrow && styles.priceColNarrow]}>
        <View style={{ alignItems: narrow ? 'flex-start' : 'flex-end' }}>
          {tags.length ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {tags.join(' · ')}
            </ThemedText>
          ) : null}
          <ThemedText type="subtitle" style={styles.price}>
            {f.currency === 'USD' ? money(f.price) : `${f.price.toLocaleString('en-US')} ${f.currency}`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {f.back ? 'round trip' : 'one way'}
          </ThemedText>
        </View>
        <View style={[styles.buttons, narrow ? { flexDirection: 'row' } : undefined]}>
          <Button label="Book" onPress={() => openPartner(f.link, 'flights')} />
          {f.bookId ? (
            <Pressable onPress={() => openAirlineSite(f.bookId!, f.link)} hitSlop={6} style={styles.airlineLink}>
              <ThemedText type="small" style={{ color: theme.textSecondary, textDecorationLine: 'underline' }}>
                Airline site
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

function LegLine({ leg, airline, code, label }: { leg: SearchLeg; airline: string; code: string; label?: string }) {
  const days = leg.arrive ? Math.round((Date.parse(`${leg.arrive.slice(0, 10)}T00:00:00Z`) - Date.parse(`${leg.depart.slice(0, 10)}T00:00:00Z`)) / 864e5) : 0;
  const stops = leg.stops === 0 ? 'Nonstop' : `${leg.stops} ${leg.stops === 1 ? 'stop' : 'stops'}${leg.via.length ? ` · ${leg.via.join(', ')}` : ''}`;
  return (
    <View style={styles.leg}>
      <View style={styles.logoBox}>{code ? <Image source={{ uri: airlineLogoUrl(code) }} style={styles.logo} contentFit="contain" /> : null}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText style={{ fontWeight: "600" }}>
          {label ? <ThemedText type="small" themeColor="textSecondary">{`${label} · ${formatDay(leg.depart.slice(0, 10))}   `}</ThemedText> : null}
          {formatTime(leg.depart.slice(11, 16))}
          {leg.arrive ? ` – ${formatTime(leg.arrive.slice(11, 16))}` : ''}
          {days > 0 ? <ThemedText type="small" themeColor="textSecondary">{` +${days}`}</ThemedText> : null}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {[`${leg.from} → ${leg.to}`, leg.minutes ? formatDuration(leg.minutes) : '', stops].filter(Boolean).join(' · ')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[airline, leg.flights.join(', ')].filter(Boolean).join(' · ')}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  go: { minWidth: 160, flexGrow: 1, flexBasis: 0 },
  card: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  cardNarrow: { flexDirection: 'column', alignItems: 'stretch' },
  priceCol: { alignItems: 'flex-end', gap: Spacing.two, minWidth: 130 },
  priceColNarrow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 22, lineHeight: 28 },
  buttons: { alignItems: 'center', gap: Spacing.two },
  airlineLink: { paddingVertical: 4 },
  leg: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  logoBox: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  logo: { width: 24, height: 24, borderRadius: 4 },
});
