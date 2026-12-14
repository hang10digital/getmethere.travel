import { Image } from 'expo-image';
import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection } from '@/components/city-ui';
import { FlightDealCard } from '@/components/flight-deal-card';
import { LoungeCard, LoungeShelf } from '@/components/lounge-card';
import { CardGrid } from '@/components/place-card';
import { AirportRentalCars } from '@/components/rental-car-ui';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { airlineLabel, airportHref, airportInfo, airportPlace, localTime, otherAirports, type AirportInfo } from '@/lib/airport-guide';
import { airlineLogoUrl } from '@/lib/airlines';
import { airlineHref, hasAirlinePage } from '@/lib/airline-guide';
import { citiesWithPages, searchPublicTrips } from '@/lib/api';
import { citySlug } from '@/lib/discover';
import { EMPTY_FILTERS } from '@/lib/explore';
import { useLiveFares } from '@/lib/fares';
import { placeOf } from '@/lib/geo';
import { loungesAt } from '@/lib/lounges';
import { formatTime, usePrefs } from '@/lib/prefs';

/**
 * An airport's own page, kept light: what it is and how to get into town, the airlines based there,
 * its lounges, cheap fares from it and where our travellers fly to from it. Everything comes from
 * bundled data, our own trips and the cached fares feed, so a visit costs nothing.
 */
export default function AirportScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const a = airportInfo(code);
  usePrefs();

  if (!a) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">We don&apos;t know an airport with the code {String(code ?? '').toUpperCase()}.</ThemedText>
        <Link href="/airports">
          <ThemedText style={{ color: Accent }}>See all airports →</ThemedText>
        </Link>
      </Screen>
    );
  }
  return <AirportPage key={a.code} a={a} />;
}

function AirportPage({ a }: { a: AirportInfo }) {
  const theme = useTheme();
  const lounges = loungesAt(a.code);
  const others = otherAirports(a.code);
  const time = localTime(a.tz);
  const cityKey = a.city.toLowerCase();
  const [cityPage, setCityPage] = useState(false);
  useEffect(() => {
    let live = true;
    citiesWithPages([cityKey]).then((s) => live && setCityPage(s.has(cityKey)), () => {});
    return () => {
      live = false;
    };
  }, [cityKey]);

  return (
    <Screen>
      <Link href="/airports">
        <ThemedText type="small" themeColor="textSecondary">
          ← All airports
        </ThemedText>
      </Link>

      <View style={[styles.hero, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText style={[styles.code, { color: Accent }]}>{a.code}</ThemedText>
        <View style={{ gap: 4, flexShrink: 1 }}>
          <ThemedText type="title" style={styles.name}>
            {a.name}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{airportPlace(a)}</ThemedText>
          {time ? (
            <ThemedText type="small" themeColor="textSecondary">
              🕒 {formatTime(time)} local time
            </ThemedText>
          ) : null}
        </View>
      </View>

      {a.summary || a.toTown ? (
        <View style={{ gap: Spacing.two }}>
          {a.summary ? <ThemedText style={styles.summary}>{a.summary}</ThemedText> : null}
          {a.toTown ? (
            <View style={[styles.town, { backgroundColor: AccentTint }]}>
              <ThemedText type="smallBold" style={{ color: '#0B3B35' }}>
                Getting into {a.city}
              </ThemedText>
              <ThemedText type="small" style={{ color: '#0B3B35' }}>
                {a.toTown}
              </ThemedText>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.links}>
        {cityPage ? <Pill href={`/places/${citySlug(cityKey)}`} label={`Explore ${a.city} →`} accent /> : null}
        {others.map((o) => (
          <Pill key={o.code} href={airportHref(o.code)} label={`${o.code} · ${o.name}`} />
        ))}
      </View>

      <AirportRentalCars code={a.code} city={a.city} />

      {a.airlines.length ? (
        <CitySection title="Airlines based here">
          <View style={styles.airlines}>
            {a.airlines.map((c) =>
              hasAirlinePage(c) ? (
                <Link key={c} href={airlineHref(c)} asChild>
                  <Pressable style={StyleSheet.flatten([styles.airline, { borderColor: theme.backgroundSelected }])}>
                    <Image source={{ uri: airlineLogoUrl(c) }} style={styles.logo} contentFit="contain" />
                    <ThemedText type="small">{airlineLabel(c)}</ThemedText>
                  </Pressable>
                </Link>
              ) : (
                <View key={c} style={[styles.airline, { borderColor: theme.backgroundSelected }]}>
                  <Image source={{ uri: airlineLogoUrl(c) }} style={styles.logo} contentFit="contain" />
                  <ThemedText type="small">{airlineLabel(c)}</ThemedText>
                </View>
              ),
            )}
          </View>
        </CitySection>
      ) : null}

      <CitySection
        title={`Lounges at ${a.code}`}
        more={lounges.length ? { href: { pathname: '/lounges', params: { airport: a.code } }, label: 'Who gets in' } : undefined}>
        {lounges.length ? (
          <LoungeShelf title="">
            {lounges.map((l) => (
              <LoungeCard key={l.id} lounge={l} />
            ))}
          </LoungeShelf>
        ) : (
          <ThemedText themeColor="textSecondary">No lounges in our guide here yet.</ThemedText>
        )}
      </CitySection>

      <Fares a={a} />
      <WhereTravellersGo a={a} />

      <ThemedText type="small" themeColor="textSecondary">
        A light guide to the airport, last reviewed December 2026. Terminals, transport and airlines change, so check with your airline before you fly.
      </ThemedText>
    </Screen>
  );
}

function Pill({ href, label, accent }: { href: string; label: string; accent?: boolean }) {
  const theme = useTheme();
  return (
    <Link href={href as never} asChild>
      <Pressable style={StyleSheet.flatten([styles.pill, { borderColor: accent ? Accent : theme.backgroundSelected }])}>
        <ThemedText type="small" style={accent ? { color: Accent, fontWeight: '700' } : undefined} numberOfLines={1}>
          {label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** The cheapest fare to each place from here, from the cached fares feed: six cards and a link to the rest. */
function Fares({ a }: { a: AirportInfo }) {
  const fares = useLiveFares(a.code);
  const best = useMemo(() => {
    const seen = new Set<string>();
    return [...fares.deals]
      .sort((x, y) => x.price - y.price)
      .filter((d) => !seen.has(d.to) && seen.add(d.to))
      .slice(0, 6);
  }, [fares.deals]);
  if (!fares.available || (!fares.loading && !best.length)) return null;
  return (
    <CitySection
      title={`Cheap flights from ${a.code}`}
      note="Round trips travellers found in the last few days. Prices change, so check them when you book."
      more={{ href: { pathname: '/flights', params: { from: a.code } }, label: 'All fares' }}>
      {fares.loading ? (
        <ThemedText themeColor="textSecondary">Finding fares…</ThemedText>
      ) : (
        <CardGrid>
          {best.map((d) => (
            <FlightDealCard key={d.id} deal={d} dream={false} />
          ))}
        </CardGrid>
      )}
    </CitySection>
  );
}

type Destination = { key: string; name: string; trips: number; page: boolean };

/** Where trips that start here go, by city, most trips first. Hidden until a public trip leaves from here. */
function WhereTravellersGo({ a }: { a: AirportInfo }) {
  const [list, setList] = useState<{ total: number; places: Destination[] } | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      const { trips, facts, total } = await searchPublicTrips({ filters: { ...EMPTY_FILTERS, from: a.code } }, 0, 200);
      const counts = new Map<string, Destination>();
      for (const t of trips) {
        const f = facts.get(t.id);
        const seen = new Set<string>();
        for (const raw of f?.places ?? []) {
          const p = placeOf(raw);
          if (!p || (p.kind !== 'city' && p.kind !== 'airport')) continue;
          const name = p.kind === 'airport' ? (airportInfo(p.key.slice(2))?.city ?? p.name) : p.name;
          const key = name.toLowerCase();
          if (key === a.city.toLowerCase() || seen.has(key)) continue;
          seen.add(key);
          const d = counts.get(key) ?? { key, name, trips: 0, page: false };
          d.trips += 1;
          counts.set(key, d);
        }
      }
      const places = [...counts.values()].sort((x, y) => y.trips - x.trips || x.name.localeCompare(y.name)).slice(0, 12);
      const pages = await citiesWithPages(places.map((p) => p.key)).catch(() => new Set<string>());
      for (const p of places) p.page = pages.has(p.key);
      if (live) setList({ total, places });
    })().catch(() => live && setList({ total: 0, places: [] }));
    return () => {
      live = false;
    };
  }, [a.code, a.city]);

  if (!list?.places.length) return null;
  return (
    <CitySection
      title={`Where travellers go from ${a.code}`}
      note={`From ${list.total} ${list.total === 1 ? 'trip' : 'trips'} that start here.`}>
      <View style={styles.links}>
        {list.places.map((p) =>
          p.page ? (
            <Pill key={p.key} href={`/places/${citySlug(p.key)}`} label={`${p.name} · ${p.trips}`} />
          ) : (
            <View key={p.key} style={[styles.pill, { borderColor: 'transparent' }]}>
              <ThemedText type="small" themeColor="textSecondary">
                {p.name} · {p.trips}
              </ThemedText>
            </View>
          ),
        )}
      </View>
    </CitySection>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.four, borderRadius: 20, padding: Spacing.four },
  code: { fontSize: 64, lineHeight: 70, fontWeight: '800', letterSpacing: 2 },
  name: { fontSize: 30, lineHeight: 36 },
  summary: { fontSize: 17, lineHeight: 26 },
  town: { borderRadius: 14, padding: Spacing.three, gap: 2 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, maxWidth: '100%' },
  airlines: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  airline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  logo: { width: 22, height: 22 },
});
