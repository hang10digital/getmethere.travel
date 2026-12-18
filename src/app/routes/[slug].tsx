import { Link, router, useLocalSearchParams, type Href } from 'expo-router';
import { lazy, Suspense, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CitySection, HowPeoplePlan, MONTH_LETTERS, type PlanStat } from '@/components/city-ui';
import { BackLink } from '@/components/hero-top';
import { cityHref, Photo } from '@/components/place-card';
import { HeartButton } from '@/components/heart-button';
import { RouteGrid, routeThing } from '@/components/route-ui';
import { pickTripFor } from '@/components/trip-save';
import { heading, ThemedText } from '@/components/themed-text';
import { TripCard, TripGrid } from '@/components/trip-card';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { useCityCover } from '@/lib/city-photos';
import type { City } from '@/lib/discover';
import { usePageTitle } from '@/lib/nav-trail';
import { usePageMeta } from '@/lib/page-meta';
import { MODE_ICON, MODE_LABEL, type RouteMode } from '@/lib/route-facts';
import { buildHref, type PlanStop } from '@/lib/route-plan';
import { legTimeLine, legTimes, routePoints, type LegTimes } from '@/lib/route-points';
import { loadRoute, routeBestMonths, routeIdeas, routeModesLine, routeStopsLine, routeTitle, routeTrips, searchRoutes, type Route, type RouteIdea } from '@/lib/routes';
import type { Trip } from '@/lib/types';

// Leaflet only loads on pages with a map.
const RouteMap = lazy(() => import('@/components/route-map').then((m) => ({ default: m.RouteMap })));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * A route (/routes/rome--florence--venice): the cities on a map, how long travellers stay in each, how they
 * got between them, when they go, and the trips that took it, with Plan this route (route builder) and
 * ✨ Plan with AI. Either direction of the link opens the route; it shows the way most travellers went.
 */
export default function RouteScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [got, setGot] = useState<{ route: Route; reversed: boolean } | null>(null);
  const { loading, error } = useLoad(async () => setGot(await loadRoute(String(slug ?? ''))), `route:${slug}`);
  if (!got) {
    return (
      <Screen>
        <BackLink parent={{ label: 'Routes', href: '/world/routes' }} />
        <ErrorText message={error} />
        {!loading && !error ? <ThemedText themeColor="textSecondary">We don&apos;t know that route yet. Routes come from travellers&apos; trips.</ThemedText> : null}
      </Screen>
    );
  }
  // A single A to B leg isn't in Explore → Routes (3+ stops only, Mark 2026-12-18): it's reached from the city
  // page's "How people get to X", which links it arriving there, so that city is the parent.
  const r = got.route;
  const end = r.slugs.indexOf(String(slug ?? '').toLowerCase().split('--').pop() ?? '');
  const parent =
    r.stops.length === 2 && end >= 0
      ? { label: r.names[end], href: cityHref({ key: r.stops[end] }) as Href }
      : { label: 'Routes', href: '/world/routes' as Href };
  return <RoutePage route={r} parent={parent} />;
}

function RoutePage({ route, parent }: { route: Route; parent: { label: string; href: Href } }) {
  const theme = useTheme();
  const title = routeTitle(route);
  const countries = [...new Set(route.countries.filter(Boolean))];
  usePageTitle(title);
  usePageMeta({
    title: `${title}: route guide`,
    description: `${route.travellers} travellers took ${routeStopsLine(route)}${countries.length ? ` (${countries.join(', ')})` : ''}. Nights in each city, how they got between them, the best months and their trips.`,
  });
  const [trips, setTrips] = useState<{ trip: Trip; whole: boolean }[]>([]);
  const [ideas, setIdeas] = useState<RouteIdea[]>([]);
  const [longer, setLonger] = useState<Route[]>([]);
  // Rough time for each hop (roads where we can, else a guess), as in the route builder.
  const [legs, setLegs] = useState<(LegTimes | null)[]>([]);
  useLoad(async () => {
    const points = await routePoints(route.names.map((name, i) => ({ name, country: route.countries[i] || undefined })), route.key, route.modes).catch(() => route.stops.map(() => null));
    setLegs(await legTimes(points).catch(() => []));
  }, `route-legs:${route.key}`);
  useLoad(async () => {
    const [t, i, l] = await Promise.all([
      routeTrips(route.key, 12).catch(() => []),
      routeIdeas(route.stops, 4).catch(() => []),
      // Longer routes through the same first city, that include every stop of this one.
      searchRoutes({ city: route.stops[0] }, 0, 40).catch(() => ({ routes: [] as Route[] })),
    ]);
    setTrips(t);
    setIdeas(i);
    setLonger(l.routes.filter((r) => r.key !== route.key && r.stops.length > route.stops.length && route.stops.every((k) => r.stops.includes(k))).slice(0, 3));
  }, `route-extra:${route.key}`);

  const plan: PlanStop[] = route.stops.map((k, i) => ({ key: k, name: route.names[i], country: route.countries[i] || undefined, nights: route.nights[i] || 2 }));
  const best = routeBestMonths(route);
  const modesLine = routeModesLine(route);
  const stats = (
    [
      { value: String(route.travellers), label: route.travellers === 1 ? 'Traveller took it' : 'Travellers took it', note: route.wholeTrips && route.wholeTrips < route.trips ? `${route.wholeTrips} as a whole trip, the rest as part of a longer one` : undefined },
      route.days ? { value: `${route.days} nights`, label: 'Typical length', note: route.names.map((n, i) => (route.nights[i] ? `${n} ${route.nights[i]}` : n)).join(' · ') } : null,
      best
        ? { value: best, label: 'When travellers go', bars: { counts: route.monthCounts, labels: MONTH_LETTERS, on: (i: number) => best.includes(MONTHS[i].slice(0, 3)), name: 'Trips by month' } }
        : null,
      modesLine ? { value: modesLine, label: 'Getting between stops' } : null,
    ] as (PlanStat | null)[]
  ).filter((s): s is PlanStat => !!s);
  const nextIdeas = ideas.filter((i) => i.kind === 'next');
  const viaIdeas = ideas.filter((i) => i.kind === 'via');

  return (
    <Screen>
      <BackLink parent={parent} title={title} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary">
          {[countries.join(' · '), `${route.stops.length} stops`].filter(Boolean).join(' · ')}
        </ThemedText>
        <ThemedText {...heading(1)} type="title" style={styles.title}>
          {title}
        </ThemedText>
      </View>
      <Suspense fallback={<View style={[styles.mapStandIn, { backgroundColor: theme.backgroundElement }]} />}>
        <RouteMap stops={route.stops.map((k, i) => ({ key: k, name: route.names[i], country: route.countries[i] || undefined }))} modes={route.modes} height={260} routeKey={route.key} />
      </Suspense>
      <View style={styles.actions}>
        <Button label="Plan this route" icon="🧭" onPress={() => router.push(buildHref(plan) as Href)} style={styles.actionBtn} />
        <Button label="✨ Plan it with AI" variant="secondary" onPress={() => router.push(`/trips/ai?route=${encodeURIComponent(plan.map((s) => `${s.name}${s.nights ? ` (${s.nights} nights)` : ''}`).join(' → '))}` as Href)} style={styles.actionBtn} />
      </View>

      {/* Save the route, or keep it with a trip as a Route card on its Resources tab (Mark, 2026-12-17). */}
      <View style={styles.saveRow}>
        <HeartButton thing={routeThing(route)} look="text" withLabel />
        <Pressable
          onPress={() => pickTripFor(routeThing(route))}
          accessibilityRole="button"
          hitSlop={6}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            + Add to a trip
          </ThemedText>
        </Pressable>
      </View>

      <HowPeoplePlan stats={stats} />

      <CitySection title="Stop by stop">
        <View style={{ gap: Spacing.two }}>
          {route.stops.map((k, i) => (
            <View key={k} style={{ gap: Spacing.two }}>
              {i > 0 ? <Leg mode={route.modes[i - 1]} counts={route.modeCounts[i - 1] ?? {}} times={legs[i - 1] ?? null} /> : null}
              <StopRow cityKey={k} name={route.names[i]} country={route.countries[i]} nights={route.nights[i]} n={i + 1} />
            </View>
          ))}
        </View>
        {viaIdeas.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            Some travellers also stop in {viaIdeas.slice(0, 3).map((v) => v.name).join(', ')} on the way.
          </ThemedText>
        ) : null}
      </CitySection>

      {nextIdeas.length ? (
        <CitySection title="Where people go next" note={`From ${route.names[route.names.length - 1]}, travellers carry on to:`}>
          <View style={styles.chips}>
            {nextIdeas.map((n) => (
              <Link key={n.key} href={buildHref([...plan, { key: n.key, name: n.name, country: n.country, nights: 2 }]) as Href} asChild>
                <Pressable style={StyleSheet.flatten([styles.chip, { borderColor: theme.backgroundSelected }])} accessibilityLabel={`Plan this route with ${n.name} added`}>
                  <ThemedText type="smallBold">+ {n.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {n.trips} {n.trips === 1 ? 'trip' : 'trips'}
                  </ThemedText>
                </Pressable>
              </Link>
            ))}
          </View>
        </CitySection>
      ) : null}

      {trips.length ? (
        <CitySection title="Trips that took this route" note="Open one to see it day by day, or copy it and make it yours.">
          <TripGrid>
            {trips.map(({ trip, whole }) => (
              <TripCard key={trip.id} trip={trip} note={whole ? undefined : 'Part of a longer trip'} />
            ))}
          </TripGrid>
        </CitySection>
      ) : null}

      {longer.length ? (
        <CitySection title="Longer routes with these stops">
          <RouteGrid routes={longer} skip={route.stops} />
        </CitySection>
      ) : null}
    </Screen>
  );
}

function Leg({ mode, counts, times }: { mode: RouteMode; counts: Record<string, number>; times: LegTimes | null }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const others = Object.entries(counts)
    .filter(([m]) => m !== mode)
    .sort((a, b) => b[1] - a[1])
    .map(([m]) => MODE_LABEL[m as keyof typeof MODE_LABEL]?.toLowerCase())
    .filter(Boolean);
  const theme = useTheme();
  return (
    <View style={styles.leg}>
      <View style={[styles.legBar, { backgroundColor: theme.backgroundSelected }]} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <ThemedText type="small" themeColor="textSecondary">
          {mode
            ? `${MODE_ICON[mode]} ${MODE_LABEL[mode]}${total > 1 ? ` · ${counts[mode]} of ${total} travellers` : ''}${others.length ? ` · some ${others.join(' or ')}` : ''}`
            : '↓ No one said how they got there'}
        </ThemedText>
        {times ? (
          <ThemedText type="small" style={{ fontWeight: '700' }}>
            ⏱ {legTimeLine(times, mode)}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

function StopRow({ cityKey, name, country, nights, n }: { cityKey: string; name: string; country?: string; nights: number; n: number }) {
  const cover = useCityCover({ key: cityKey, name, country: country || undefined, trips: [], places: [] } as unknown as City);
  const theme = useTheme();
  return (
    <Link href={cityHref({ key: cityKey }) as Href} asChild>
      <Pressable style={StyleSheet.flatten([styles.stop, { backgroundColor: theme.backgroundElement }])} accessibilityLabel={`${name}: open the city guide`}>
        <View style={styles.stopPhoto}>
          <Photo id={`city:${cityKey}`} url={cover?.url} icon="📍" height={76} tag={false} />
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <ThemedText type="small" themeColor="textSecondary">
            Stop {n}
            {country ? ` · ${country}` : ''}
          </ThemedText>
          <ThemedText type="subtitle" style={{ fontSize: 20, lineHeight: 26 }} numberOfLines={1}>
            {name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {nights ? `Usually ${nights} ${nights === 1 ? 'night' : 'nights'}` : 'A short stop'} · <ThemedText type="small" style={{ color: Accent }}>City guide →</ThemedText>
          </ThemedText>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, lineHeight: 36 },
  mapStandIn: { height: 260, borderRadius: 18 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  saveRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  actionBtn: { flexGrow: 1, flexBasis: 200 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6, flexDirection: 'row', gap: 6, alignItems: 'center' },
  leg: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingLeft: 36 },
  legBar: { width: 2, height: 22, borderRadius: 1 },
  stop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 16, padding: Spacing.two },
  stopPhoto: { width: 96 },
});
