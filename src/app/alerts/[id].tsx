import { Link, Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FilterBar, MultiSelect, usePhone } from '@/components/explore-ui';
import { AlertSheet } from '@/components/fare-alerts';
import { FlightDealRow, tripNights } from '@/components/flight-deal-card';
import { flightSearchUrl, openPartner } from '@/lib/affiliate';
import { BackLink } from '@/components/hero-top';
import { LineIcon } from '@/components/line-icon';
import { ThemedText } from '@/components/themed-text';
import { Button, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fareKey, placeCase } from '@/lib/alert-match';
import { monthOf, money, percentOff, SAMPLE_FLIGHT_DEALS, type FlightDeal } from '@/lib/deals';
import { MONTH_ORDER } from '@/lib/explore';
import { alertDetails, alertRoute, EMPTY_ALERT, listAlertFares, useAlerts, type AlertFare, type FareAlert } from '@/lib/fare-alerts';
import { resolvePlace } from '@/lib/geo';
import { ago, useNotifications } from '@/lib/notifications';
import { usePageMeta } from '@/lib/page-meta';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import '@/lib/geo-now';

type Sort = 'cheapest' | 'soonest' | 'drop';
type StopsPick = 'nonstop' | 'one' | 'more';
const stopsOf = (d: { stops: number }): StopsPick => (d.stops === 0 ? 'nonstop' : d.stops === 1 ? 'one' : 'more');
const STOP_OPTIONS: { value: StopsPick; label: string }[] = [
  { value: 'nonstop', label: 'Nonstop' },
  { value: 'one', label: '1 stop' },
  { value: 'more', label: '2+ stops' },
];

/** Demo mode (no Supabase): one made-up alert, SAN → Europe, over the sample fares. */
const DEMO_ALERT: FareAlert = {
  ...EMPTY_ALERT('cash'),
  id: 'demo-europe',
  from: 'SAN',
  to: 'Europe',
  email: true,
  paused: false,
  createdAt: new Date().toISOString(),
  lastSentAt: null,
  lastCheckedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
  checkNote: null,
  lastMatchCount: null,
};
function demoFares(): AlertFare[] {
  const europe = resolvePlace('Europe');
  return SAMPLE_FLIGHT_DEALS.filter((d) => !d.points && d.cabin === 'Economy' && europe && (resolvePlace(d.to)?.keys ?? []).includes(europe.key))
    .map((d) => ({ ...d, key: fareKey(d), dates: '', link: d.link ?? '' }))
    .sort((a, b) => a.price - b.price);
}

const toDeal = (f: AlertFare): FlightDeal => ({
  id: f.key,
  from: f.from,
  fromCity: f.from,
  to: f.to,
  toCity: f.toCity,
  country: f.country,
  airline: f.airline,
  airlineCode: f.airlineCode,
  stops: f.stops,
  cabin: 'Economy',
  price: f.price,
  usual: f.usual,
  depart: f.depart,
  return: f.return,
  live: !!f.link,
  link: f.link || undefined,
});

/** "3h ago", "just now", "yesterday", "Mar 4". */
function checkedWhen(iso: string) {
  const t = ago(iso);
  return /^\d/.test(t) ? `${t} ago` : t === 'Just now' || t === 'Yesterday' ? t.toLowerCase() : `on ${t}`;
}

/** The Deals tab with this alert's filters already set, for browsing past what the alert matches. */
function dealsHref(a: FareAlert, origin: string) {
  const params: Record<string, string> = {};
  if (origin) params.from = origin;
  if (a.to.trim()) params.to = a.to.trim();
  if (a.months.length) params.month = a.months.join(',');
  if (a.nonstop) params.stops = 'nonstop';
  if (a.maxPrice) params.max = String(a.maxPrice);
  return { pathname: '/flights/deals' as const, params };
}

/**
 * One fare alert's results (/alerts/<id>): every fare that fits it right now, not just the cheapest three the
 * 🔔 shows. Fares the latest alert told you about are marked New. Filter by destination, stops and month, sort,
 * book any one, change the alert in place, or open the Deals tab with the same filters.
 */
export default function AlertResultsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const { id } = useLocalSearchParams<{ id: string }>();
  usePageMeta({ title: 'Alert results' });
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <Results id={String(id ?? '')} userId={user.id} />;
}

function Results({ id, userId }: { id: string; userId: string }) {
  const theme = useTheme();
  const phone = usePhone();
  const { alerts } = useAlerts(true);
  const { list: notes } = useNotifications(userId);
  const alert = supabase ? alerts?.find((a) => a.id === id) : DEMO_ALERT;
  const [fares, setFares] = useState<AlertFare[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [where, setWhere] = useState<string[]>([]);
  const [stops, setStops] = useState<StopsPick[]>([]);
  const [month, setMonth] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('cheapest');

  // Fetch again when the alert itself changes (after Edit alert).
  const sig = alert ? JSON.stringify([alert.from, alert.to, alert.maxPrice, alert.nonstop, alert.months, alert.cabins]) : '';
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!sig) return;
    let live = true;
    void (async () => {
      let got: { fares: AlertFare[]; note: string | null; error: string | null };
      if (!supabase) got = { fares: demoFares(), note: null, error: null };
      else
        try {
          got = { ...(await listAlertFares(id)), error: null };
        } catch (e) {
          got = { fares: [], note: null, error: e instanceof Error ? e.message : 'Couldn’t load this alert’s fares.' };
        }
      if (!live) return;
      setFares(got.fares);
      setNote(got.note);
      setError(got.error);
    })();
    return () => {
      live = false;
    };
  }, [id, sig, tries]);

  // What the latest 🔔 for this alert told them about, so those fares read "New".
  const latest = (notes ?? []).find((n) => n.data.alertId === id && !n.data.test);
  const fresh = new Set(latest ? (latest.data.newKeys ?? (latest.data.fares ?? []).map(fareKey)) : []);

  if (alerts === null && supabase) return <Screen>{null}</Screen>;
  if (!alert)
    return (
      <Screen>
        <BackLink parent={{ label: 'Alerts', href: '/notifications' }} />
        <ThemedText type="subtitle">Alert not found</ThemedText>
        <ThemedText themeColor="textSecondary">It may have been deleted. Your alerts are all on Manage alerts.</ThemedText>
        <Link href="/alerts">
          <ThemedText style={{ color: Accent }}>Manage alerts →</ThemedText>
        </Link>
      </Screen>
    );

  const all = fares ?? [];
  const hasUsual = all.some((f) => f.usual);
  const sorts: { value: Sort; label: string }[] = [
    { value: 'cheapest', label: 'Cheapest' },
    { value: 'soonest', label: 'Soonest' },
    ...(hasUsual ? [{ value: 'drop' as const, label: 'Biggest drop' }] : []),
  ];
  const by = sorts.some((s) => s.value === sort) ? sort : 'cheapest';
  const cities = [...new Set(all.map((f) => f.toCity))].sort();
  const months = MONTH_ORDER.filter((m) => all.some((f) => monthOf(f.depart) === m));
  const stopOptions = STOP_OPTIONS.filter((o) => all.some((f) => stopsOf(f) === o.value));
  const shown = all
    .filter((f) => (!where.length || where.includes(f.toCity)) && (!stops.length || stops.includes(stopsOf(f))) && (!month.length || month.includes(monthOf(f.depart))))
    .sort((a, b) =>
      by === 'soonest' ? a.depart.localeCompare(b.depart) || a.price - b.price : by === 'drop' ? percentOff(b.price, b.usual) - percentOff(a.price, a.usual) || a.price - b.price : a.price - b.price,
    );
  const filtered = !!(where.length || stops.length || month.length);
  const newCount = all.filter((f) => fresh.has(f.key)).length;
  const origin = all[0]?.from ?? alert.from.trim();
  const points = alert.kind === 'points';
  const route = alertRoute({ from: placeCase(alert.from), to: placeCase(alert.to) });
  const summary =
    fares === null
      ? 'Looking for fares…'
      : all.length
        ? `${all.length} fare${all.length === 1 ? '' : 's'} ${phone ? '' : 'match right now, '}from ${money(all[0].price)}${newCount ? ` · ${newCount} new` : ''}`
        : (note ?? 'Nothing matches right now.');

  return (
    <Screen>
      {/* Phones: the Alerts sub-tab is the way back, and the summary folds into the line under the title, so the fares start near the top. */}
      {phone ? null : <BackLink parent={{ label: 'Alerts', href: '/notifications' }} title={route} />}
      <View style={[styles.head, phone && styles.headPhone]}>
        <View style={{ flexShrink: 1, flex: phone ? 1 : undefined, gap: 2 }}>
          <ThemedText type="subtitle" numberOfLines={phone ? 1 : undefined} style={phone ? { fontSize: 22, lineHeight: 28 } : { fontSize: 28, lineHeight: 34 }}>
            {route}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={phone ? 2 : undefined}>
            {(phone ? [summary] : [alertDetails(alert)])
              .concat(alert.paused ? ['Paused'] : alert.lastCheckedAt ? [`checked ${checkedWhen(alert.lastCheckedAt)}`] : [])
              .join(' · ')
              .replace(/^./, (c) => c.toUpperCase())}
          </ThemedText>
        </View>
        <View style={styles.actions}>
          {points ? null : (
            <Link href={dealsHref(alert, origin)} asChild>
              <Pressable accessibilityRole="link" accessibilityLabel="Open in Deals" hitSlop={6} style={StyleSheet.flatten([styles.pill, phone && styles.round, { borderColor: theme.backgroundSelected }])}>
                <LineIcon name="search" color={theme.text} size={15} />
                {phone ? null : <ThemedText type="small">Open in Deals</ThemedText>}
              </Pressable>
            </Link>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit alert"
            hitSlop={6}
            onPress={() => setEditing(true)}
            style={[styles.pill, phone && styles.round, { borderColor: theme.backgroundSelected }]}>
            <LineIcon name="settings" color={theme.text} size={15} />
            {phone ? null : <ThemedText type="small">Edit alert</ThemedText>}
          </Pressable>
        </View>
      </View>

      {phone ? null : <ThemedText type="smallBold">{summary}</ThemedText>}
      {error ? (
        <View style={{ gap: Spacing.two, alignItems: 'flex-start' }}>
          <ThemedText type="small" style={{ color: '#c0392b' }}>
            {error}
          </ThemedText>
          <Button label="Try again" variant="secondary" size="sm" onPress={() => setTries((t) => t + 1)} />
        </View>
      ) : null}

      {all.length > 1 ? (
        <FilterBar
          count={shown.length}
          noun={['fare', 'fares']}
          hideCount
          onClear={
            filtered
              ? () => {
                  setWhere([]);
                  setStops([]);
                  setMonth([]);
                }
              : undefined
          }
          sorts={sorts}
          sort={by}
          onSort={setSort}>
          {cities.length > 1 ? <MultiSelect label="Destination" values={where} options={cities.map((c) => ({ value: c, label: c }))} onChange={setWhere} /> : null}
          {stopOptions.length > 1 ? <MultiSelect label="Stops" values={stops} options={stopOptions} onChange={setStops} /> : null}
          {months.length > 1 ? <MultiSelect label="Month" values={month} options={months.map((m) => ({ value: m, label: m }))} onChange={setMonth} /> : null}
        </FilterBar>
      ) : null}

      {phone ? (
        <View style={styles.phoneList}>
          {shown.map((f, i) => (
            <PhoneFare key={f.key} fare={f} fresh={fresh.has(f.key)} first={i === 0} />
          ))}
        </View>
      ) : (
        <View>
          {shown.map((f) => (
            <FlightDealRow key={f.key} deal={toDeal(f)} dream={false} tag={fresh.has(f.key) ? 'New' : undefined} />
          ))}
        </View>
      )}
      {editing ? <AlertSheet start={alert} editing={alert} onClose={() => setEditing(false)} /> : null}
    </Screen>
  );
}

const stopsWord = (n: number) => (n === 0 ? 'Nonstop' : n === 1 ? '1 stop' : `${n} stops`);
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const fareDates = (f: AlertFare) =>
  f.dates || (f.return ? (f.depart.slice(5, 7) === f.return.slice(5, 7) ? `${shortDate(f.depart)}–${Number(f.return.slice(8, 10))}` : `${shortDate(f.depart)}–${shortDate(f.return)}`) : shortDate(f.depart));

/** Phones: a fare on two lines (city, dates and price; airline, stops, nights), the whole row opens it. */
function PhoneFare({ fare: f, fresh, first }: { fare: AlertFare; fresh: boolean; first: boolean }) {
  const theme = useTheme();
  const nights = tripNights(toDeal(f));
  const open = () => openPartner(f.link || flightSearchUrl(f.from, f.to, f.depart, f.return || undefined), 'flights');
  return (
    <Pressable
      onPress={open}
      accessibilityRole="link"
      accessibilityLabel={`${f.toCity}, ${money(f.price)}, ${fareDates(f)}. See this fare`}
      style={({ pressed }) => [styles.fare, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }, pressed && { opacity: 0.7 }]}>
      <View style={styles.fareLine}>
        <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16, flexShrink: 1 }}>
          {f.toCity}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
          {fareDates(f)}
        </ThemedText>
        {f.usual && f.usual > f.price ? (
          <ThemedText type="small" themeColor="textSecondary" style={styles.was}>
            {money(f.usual)}
          </ThemedText>
        ) : null}
        <ThemedText type="smallBold" style={{ color: Accent, fontSize: 16 }}>
          {money(f.price)}
        </ThemedText>
      </View>
      <View style={styles.fareLine}>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1, fontSize: 13 }}>
          {[f.airline, stopsWord(f.stops), nights === null ? 'One way' : `${nights} night${nights === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
        </ThemedText>
        {fresh ? (
          <ThemedText type="smallBold" style={{ color: Accent, fontSize: 12 }}>
            New
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  phoneList: { marginTop: -Spacing.one },
  fare: { paddingVertical: 10, gap: 2 },
  fareLine: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  was: { fontSize: 12, textDecorationLine: 'line-through' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  headPhone: { flexWrap: 'nowrap', alignItems: 'center' },
  round: { width: 36, height: 36, paddingHorizontal: 0, justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
});
