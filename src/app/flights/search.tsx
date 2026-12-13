import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ExploreTabs, FilterBar, MultiSelect } from '@/components/explore-ui';
import { PlaceField } from '@/components/place-field';
import { DateField } from '@/components/date-field';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { airlineLogoUrl } from '@/lib/airlines';
import { formatDay } from '@/lib/dates';
import { money } from '@/lib/deals';
import { originCode } from '@/lib/fares';
import { openAirlineSite, useFlightSearch, type RouteSearch, type SearchFlight, type SearchLeg } from '@/lib/flight-search';
import { formatDuration } from '@/lib/flight-times';
import { formatTime, usePrefs } from '@/lib/prefs';
import { selectCurrentUser, useStore } from '@/lib/store';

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
const totalMinutes = (f: SearchFlight) => (f.out.minutes ?? 9999) + (f.back?.minutes ?? 0);

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Explore → Flights → Search every flight: like Google Flights, every flight on a route and date, not
 * just deals. We don't sell tickets: Book opens Aviasales for the same dates (we earn a commission),
 * and Airline site opens the airline's page for that flight. The search lives in the URL, so a search
 * can be shared or reloaded (/flights/search?from=SAN&to=ATL&depart=2027-01-15&return=2027-01-22).
 */
export default function FlightSearchScreen() {
  const user = useStore(selectCurrentUser);
  const params = useLocalSearchParams<{ from?: string; to?: string; depart?: string; return?: string }>();
  const [from, setFrom] = useState(params.from ?? user?.homeAirport ?? user?.homeCity ?? '');
  const [to, setTo] = useState(params.to ?? '');
  const [roundTrip, setRoundTrip] = useState(params.depart ? !!params.return : true);
  const [depart, setDepart] = useState(params.depart ?? addDays(today(), 21));
  const [ret, setRet] = useState(params.return ?? addDays(today(), 28));
  const [problem, setProblem] = useState<string | null>(null);
  const [stops, setStops] = useState<StopsPick[]>([]);
  const [airline, setAirline] = useState<string[]>([]);
  const [times, setTimes] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('cheapest');

  // The search that ran is the one in the URL, so Back and reloads keep it.
  const asked: RouteSearch | null =
    params.from && params.to && params.depart ? { from: params.from, to: params.to, depart: params.depart, ret: params.return || undefined } : null;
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
    router.setParams({ from: a, to: b, depart, return: roundTrip ? ret : '' });
  };

  const all = answer?.flights ?? [];
  const airlines = [...new Set(all.map((f) => f.airline).filter(Boolean))].sort();
  const results = all
    .filter(
      (f) =>
        (!stops.length || stops.includes(stopsOf(f))) &&
        (!airline.length || airline.includes(f.airline)) &&
        (!times.length || TIMES.some((t) => times.includes(t.value) && t.test(hourOf(f.out)))),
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
  const filtered = !!(stops.length || airline.length || times.length);

  return (
    <Screen>
      <ExploreTabs active="flights" intro="Every flight on a route and date, not just deals. Pick one and book it with the airline or Aviasales." />

      <View style={{ gap: Spacing.three, zIndex: 20 }}>
        <View style={styles.row}>
          <Chip label="Round trip" selected={roundTrip} onPress={() => setRoundTrip(true)} />
          <Chip label="One way" selected={!roundTrip} onPress={() => setRoundTrip(false)} />
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.push('/flights')} hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Cheap fares from anywhere →
            </ThemedText>
          </Pressable>
        </View>
        <View style={[styles.fields, { zIndex: 10 }]}>
          <PlaceField label="From" value={from} onChange={setFrom} placeholder="City or airport" />
          <PlaceField label="To" value={to} onChange={setTo} placeholder="City or airport" />
        </View>
        <View style={styles.fields}>
          <DateField label="Leave" value={depart} onChange={setDepart} />
          {roundTrip ? <DateField label="Return" value={ret} onChange={setRet} /> : null}
          <View style={styles.go}>
            <Button label="Search flights" onPress={search} />
          </View>
        </View>
        {problem ? <ThemedText style={{ color: '#D93F3F' }}>{problem}</ThemedText> : null}
      </View>

      {asked ? (
        <>
          <FilterBar
            count={results.length}
            noun={['flight', 'flights']}
            onClear={filtered ? () => (setStops([]), setAirline([]), setTimes([])) : undefined}
            sorts={SORTS}
            sort={sort}
            onSort={setSort}>
            <MultiSelect label="Stops" values={stops} options={STOP_OPTIONS} onChange={setStops} />
            <MultiSelect label="Airline" values={airline} options={airlines.map((a) => ({ value: a, label: a }))} onChange={setAirline} />
            <MultiSelect label="Leaves" values={times} options={TIMES.map((t) => ({ value: t.value, label: t.label }))} onChange={setTimes} />
          </FilterBar>
          <ThemedText type="small" themeColor="textSecondary">
            {loading
              ? `Searching ${asked.from} → ${asked.to}…`
              : `${asked.from} → ${asked.to}, ${asked.ret ? `${formatDay(asked.depart)} to ${formatDay(asked.ret)}, round trip` : `${formatDay(asked.depart)}, one way`}, economy, one adult. ${
                  answer?.source === 'live'
                    ? 'Live prices, which can still change when you book.'
                    : 'Fares travellers found in the last few days, so some flights may be missing. Book shows every flight.'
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
      ) : (
        <ThemedText themeColor="textSecondary">Pick where and when, then search. You’ll see every airline’s flights for that day, with times, stops and prices.</ThemedText>
      )}
    </Screen>
  );
}

/** Aviasales search for the asked dates. The server adds our marker; /api/go adds it here. */
function aviasalesLink(s: RouteSearch) {
  const ddmm = (iso: string) => `${iso.slice(8, 10)}${iso.slice(5, 7)}`;
  return `https://www.aviasales.com/search/${s.from}${ddmm(s.depart)}${s.to}${s.ret ? ddmm(s.ret) : ''}1`;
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
