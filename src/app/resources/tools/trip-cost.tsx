import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Callout, InfoTable, PointList } from '@/components/article-ui';
import { SearchBox } from '@/components/explore-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Field, Row, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { findCities } from '@/lib/api';
import { countryByCode, countryByName, flag, searchCountries } from '@/lib/countries';
import type { CitySummary } from '@/lib/explore-index';
import { useStayPrices } from '@/lib/live-tools';
import { usePageMeta } from '@/lib/page-meta';
import { COST_STYLES, estimateTrip, tierFor, type CostStyle } from '@/lib/trip-cost';

type Place = { kind: 'city'; key: string; name: string; country?: string; code?: string } | { kind: 'country'; name: string; code: string };
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/**
 * Resources → Tools → Trip cost estimator: a rough budget for a city or country (stay, food, getting around,
 * things to do) from our price tiers, labelled as an estimate. Hotels switch to the median of real bookings in
 * that city once 10 or more exist (src/lib/trip-cost.ts), so it gets better on its own as people use the app.
 */
export default function TripCostTool() {
  usePageMeta({ title: 'Trip cost estimator: how much will my trip cost?', description: 'A rough budget for your trip: hotels, food, getting around and things to do, by city or country, for budget, mid-range or comfort travel.' });
  const [place, setPlace] = useState<Place>({ kind: 'city', key: 'lisbon', name: 'Lisbon', country: 'Portugal', code: 'PT' });
  const [query, setQuery] = useState('');
  const [cityHits, setCityHits] = useState<CitySummary[]>([]);
  const [nights, setNights] = useState('5');
  const [people, setPeople] = useState('2');
  const [style, setStyle] = useState<CostStyle>('mid');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    let alive = true;
    const t = setTimeout(() => {
      findCities({ query: q }, 0, 5)
        .then((r) => alive && setCityHits(r.cities))
        .catch(() => alive && setCityHits([]));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query]);

  const typing = query.trim().length >= 2;
  const countryHits = typing ? searchCountries(query, 4) : [];
  const stay = useStayPrices(place.kind === 'city' ? { name: place.name, key: place.key, cc: place.code } : null);
  const real = place.kind === 'city' && stay.status === 'ok' ? stay.data?.median ?? null : null;
  const count = place.kind === 'city' && stay.status === 'ok' ? stay.data?.count ?? 0 : 0;
  const est = estimateTrip({
    tier: tierFor(place.kind === 'city' ? place.key : '', place.code),
    nights: Number(nights) || 1,
    people: Number(people) || 1,
    style,
    realNightly: real,
  });
  const pick = (p: Place) => {
    setPlace(p);
    setQuery('');
    setCityHits([]);
  };
  const label = place.kind === 'city' ? `${place.name}${place.country ? `, ${place.country}` : ''}` : place.name;

  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Trip cost estimator"
        intro="A rough budget for where you’re going, before you book anything."
        notes={
          <>
            <Callout
              kind="note"
              title="How we work this out"
              text="Every country sits in one of five price levels, with a few expensive cities a level up, from our own research in December 2026. Once a city has 10 or more real bookings from at least 3 hotels, hotel prices lean on them, more as bookings grow, so the estimate gets better as more trips are booked. Prices far from the norm are left out, and we only ever use the totals, never anyone’s booking."
            />
            <PointList
              icon="link"
              items={['[Money abroad: cards, cash and fees](/how-to/money-abroad)', '[Tipping by country](/resources/tools/tipping)', '[Checked bag fees by airline](/how-to/checked-bag-fees)', '[Cards with no foreign transaction fees](/how-to/no-foreign-fee-cards)', '[Where to go on a budget](/resources/where-to-go/budget)']}
            />
          </>
        }>
        <SearchBox value={query} onChange={setQuery} placeholder="Search a city or country" compact />
        {typing ? (
          <View style={{ gap: Spacing.one }}>
            {cityHits.map((c) => (
              <Pressable key={c.key} onPress={() => pick({ kind: 'city', key: c.key, name: c.name, country: c.country, code: c.country ? countryByName(c.country)?.code : undefined })} accessibilityRole="button">
                <ThemedText style={{ color: Accent }}>
                  {c.name}
                  {c.country ? `, ${c.country}` : ''}
                </ThemedText>
              </Pressable>
            ))}
            {countryHits.map((c) => (
              <Pressable key={c.code} onPress={() => pick({ kind: 'country', name: c.name, code: c.code })} accessibilityRole="button">
                <ThemedText style={{ color: Accent }}>
                  {flag(c.code)} {c.name} (whole country)
                </ThemedText>
              </Pressable>
            ))}
          </View>
        ) : null}
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {place.code ? `${flag(place.code)} ` : ''}
          {label}
        </ThemedText>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <View style={{ width: 160 }}>
            <Field label="Nights" value={nights} onChangeText={(t) => setNights(t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />
          </View>
          <View style={{ width: 160 }}>
            <Field label="People" value={people} onChangeText={(t) => setPeople(t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />
          </View>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Style</ThemedText>
            <Segmented options={COST_STYLES.map(({ value, label: l }) => ({ value, label: l }))} value={style} onChange={setStyle} small />
          </View>
        </Row>
        <ThemedText type="small" themeColor="textSecondary">
          {COST_STYLES.find((s) => s.value === style)?.note}
        </ThemedText>
        <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
          <Stat big={`~${money(est.total)}`} label="Whole trip" />
          <Stat big={`~${money(est.perPerson)}`} label="Per person" />
          <Stat big={`~${money(est.perDay)}`} label="Per day, everyone" />
        </Row>
        <InfoTable head={['', 'Estimate', 'How']} rows={est.lines.map((l) => [l.label, money(l.total), l.note])} note="US dollars. Flights not included." />
        <ThemedText type="small" themeColor="textSecondary">
          {est.stayFromBookings
            ? `Hotels: based on ${count} real bookings in ${place.name}. The rest is our estimate.`
            : place.kind === 'city'
              ? `Our estimate${count ? ` (we have ${count} real booking${count > 1 ? 's' : ''} in ${place.name} so far; hotels switch to real prices at 10)` : ''}.`
              : `Our estimate for ${countryByCode(place.code)?.name ?? place.name} as a whole. Pick a city for a closer number.`}
        </ThemedText>
      </ToolPage>
    </Screen>
  );
}
