import { Link, router, type Href } from 'expo-router';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { useCityCover } from '@/lib/city-photos';
import type { City } from '@/lib/discover';
import { routeBestMonths, routeStopsLine, routeTitle, searchRoutes, type Route } from '@/lib/routes';
import { MODE_ICON, MODE_LABEL, routeHref, type RouteMode } from '@/lib/route-facts';
import { cityPoint, legTimeLine, legTimes, type LegTimes } from '@/lib/route-points';
import { buildHref, type PlanStop } from '@/lib/route-plan';

import type { Heartable } from '@/lib/hearts';

import { CardStats } from './card-stats';
import { CitySection } from './city-ui';
import { AddToTripButton } from './save-to-trip';
import { CardGrid, Photo } from './place-card';
import { onPhotoText } from './photo-scrim';
import { Grid } from './ui';
import { Shelf } from './shelf';
import { ThemedText } from './themed-text';

/** A route's cities and typical nights, the way the route builder and Add to trip take them. */
export const routePlanStops = (r: Route): PlanStop[] => r.stops.map((k, i) => ({ key: k, name: r.names[i], country: r.countries[i] || undefined, nights: r.nights[i] ?? 0 }));

/** A route as a save (its key is the route's link slug, so a saved route opens its page). */
export const routeThing = (r: Route, photoUrl?: string): Heartable => ({ kind: 'route', key: r.slug, name: routeTitle(r), location: [...new Set(r.countries.filter(Boolean))].join(', '), photoUrl });

/** A city as the cover lookup wants it: only its key, name and country matter there. */
const coverCity = (key: string, name: string, country?: string) => ({ key, name, country, trips: [], places: [] }) as unknown as City;

/**
 * Which stop's photo each card shows, so no two cards in a row or grid show the same city: the first stop not
 * already used by an earlier card, else no photo (the card's colour background and route line still say it all).
 */
export function routeCovers(routes: Route[], skip: string[] = []): Map<string, number | null> {
  const used = new Set(skip);
  const out = new Map<string, number | null>();
  for (const r of routes) {
    const i = r.stops.findIndex((k) => !used.has(k));
    out.set(r.key, i >= 0 ? i : null);
    if (i >= 0) used.add(r.stops[i]);
  }
  return out;
}

/** "Rome 3 🚆 Florence 2 🚆 Venice 2": each stop with its typical nights, and how people went between them. */
export function RouteLine({ route, size = 'small', max }: { route: Pick<Route, 'names' | 'nights' | 'modes'>; size?: 'small' | 'default'; /** Cards: show this many stops, then "+N more". */ max?: number }) {
  const theme = useTheme();
  const cut = max && route.names.length > max ? max - 1 : route.names.length;
  return (
    <View style={styles.line}>
      {route.names.slice(0, cut).map((n, i) => (
        <View key={`${n}-${i}`} style={styles.lineStop}>
          {i > 0 ? (
            <ThemedText type={size} themeColor="textSecondary" accessibilityLabel={route.modes[i - 1] ? MODE_LABEL[route.modes[i - 1] as keyof typeof MODE_LABEL] : 'then'}>
              {route.modes[i - 1] ? MODE_ICON[route.modes[i - 1] as keyof typeof MODE_ICON] : '→'}
            </ThemedText>
          ) : null}
          {/* Plain weight: a long list of bold names reads heavy (Mark, 2026-12-17). */}
          <ThemedText type={size} numberOfLines={1}>
            {n}
          </ThemedText>
          {route.nights[i] > 0 ? (
            <View style={[styles.nightPill, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={styles.nightText} themeColor="textSecondary">
                {route.nights[i]}n
              </ThemedText>
            </View>
          ) : null}
        </View>
      ))}
      {cut < route.names.length ? (
        <ThemedText type={size} themeColor="textSecondary">
          +{route.names.length - cut} more
        </ThemedText>
      ) : null}
    </View>
  );
}

/** "Rome → Florence → Venice"; longer routes "Kathmandu to Jhinu Danda" so the photo title stays short. */

// The quick look (Ask AI's fly-out) loads only when a route card is first tapped.
const QuickLook = lazy(() => import('./ask-quick-look').then((m) => ({ default: m.AskQuickLook })));

/** A route as a quick-look card: map, stops with nights, hop times, Save, + and Plan this route. */
export const routeLookCard = (r: Route) => ({
  kind: 'route' as const,
  slug: r.slug,
  names: r.names,
  nights: r.nights,
  modes: r.modes,
  travellers: r.travellers,
  days: r.days,
  months: routeBestMonths(r, 3) ?? undefined,
  countries: r.countries,
  stops: r.stops,
  trips: r.trips,
});

/**
 * Tapping a route card opens its quick look as a fly-out (side panel, bottom sheet on phones) instead of the
 * page, with ← → through the other routes shown (Mark, 2026-12-17). View details opens the full page.
 */
export function useRouteLook(routes: Route[]): { open: (i: number) => void; look: ReactNode } {
  const [at, setAt] = useState<number | null>(null);
  const look =
    at !== null && routes[at] ? (
      <Suspense fallback={null}>
        <QuickLook cards={routes.map(routeLookCard)} index={at} onIndex={setAt} onClose={() => setAt(null)} />
      </Suspense>
    ) : null;
  return { open: setAt, look };
}

/** A route: one stop's photo with the route over it, the stops with nights, and who did it. */
export function RouteCard({
  route,
  cover,
  note,
  onOpen,
}: {
  route: Route;
  /** Which stop's photo (routeCovers), null for none. */
  cover: number | null | undefined;
  note?: string;
  /** Open the quick look instead of the page (useRouteLook). Cmd/Ctrl-click still opens the page. */
  onOpen?: () => void;
}) {
  const i = cover ?? -1;
  const photo = useCityCover(i >= 0 ? coverCity(route.stops[i], route.names[i], route.countries[i] || undefined) : null);
  const countries = [...new Set(route.countries.filter(Boolean))];
  const best = routeBestMonths(route);
  const facts = [
    `${route.travellers} ${route.travellers === 1 ? 'traveller' : 'travellers'}`,
    route.days > 0 ? `${route.days} nights` : null,
    best,
  ].filter(Boolean);
  const href = routeHref(route.slugs) as Href;
  const body = (
      <>
        <View>
          <Photo id={`route:${route.key}`} url={photo?.url} icon="🗺️" height={180} alt={i >= 0 ? route.names[i] : undefined} />
          <View style={styles.overlay}>
            <ThemedText style={[styles.kicker, onPhotoText]} numberOfLines={1}>
              {[countries.slice(0, 3).join(' · '), `${route.stops.length} stops`].filter(Boolean).join(' · ')}
            </ThemedText>
            <ThemedText style={[styles.title, onPhotoText]} numberOfLines={1}>
              {routeTitle(route)}
            </ThemedText>
          </View>
          {/* + keeps the route with a trip, as one Route card on its Resources tab (Mark, 2026-12-17). */}
          <AddToTripButton thing={routeThing(route, photo?.url)} label="Add route to a trip" />
        </View>
        <RouteLine route={route} max={5} />
        <CardStats save={routeThing(route, photo?.url)} votable={false} stats={{ trips: route.trips }} />
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {note ?? facts.join(' · ')}
        </ThemedText>
      </>
  );
  if (onOpen)
    return (
      <Pressable
        style={styles.card}
        accessibilityRole="button"
        accessibilityLabel={`Route: ${routeStopsLine(route)}. Quick look`}
        onPress={(e) => {
          const ev = e.nativeEvent as unknown as { metaKey?: boolean; ctrlKey?: boolean };
          if (ev.metaKey || ev.ctrlKey) router.push(href);
          else onOpen();
        }}>
        {body}
      </Pressable>
    );
  return (
    <Link href={href} asChild>
      <Pressable style={styles.card} accessibilityLabel={`Route: ${routeStopsLine(route)}`}>
        {body}
      </Pressable>
    </Link>
  );
}

export function RouteGrid({ routes, skip }: { routes: Route[]; skip?: string[] }) {
  const covers = routeCovers(routes, skip);
  const { open, look } = useRouteLook(routes);
  return (
    <>
      <CardGrid>
        {routes.map((r, i) => (
          <RouteCard key={r.key} route={r} cover={covers.get(r.key)} onOpen={() => open(i)} />
        ))}
      </CardGrid>
      {look}
    </>
  );
}

/**
 * "Top routes" on a city or country page: a swipe row of the routes most travellers took through it.
 * `skip`: cities whose photo the page already shows (the city's own page skips itself).
 */
export function TopRoutes({ city, country, name, skip }: { city?: string; country?: string; name: string; skip?: string[] }) {
  const [routes, setRoutes] = useState<Route[]>([]);
  useLoad(async () => {
    const r = await searchRoutes({ city, country }, 0, 8).catch(() => null);
    setRoutes(r?.routes ?? []);
  }, `top-routes:${city ?? ''}:${country ?? ''}`);
  const { open, look } = useRouteLook(routes);
  if (!routes.length) return null;
  const covers = routeCovers(routes, skip);
  const q = city ? `city=${encodeURIComponent(city)}` : `country=${encodeURIComponent(country ?? '')}`;
  return (
    <CitySection title={`Top routes ${city ? 'through' : 'in'} ${name}`} more={{ href: `/world/routes?${q}` as Href, label: 'View all' }}>
      <Shelf title="">
        {routes.map((r, i) => (
          <RouteCard key={r.key} route={r} cover={covers.get(r.key)} onOpen={() => open(i)} />
        ))}
      </Shelf>
      {look}
    </CitySection>
  );
}

/** One leg into a city: where travellers came from, every way they came (most first), and a rough time. */
type Arrival = { route: Route; from: number; here: number; ways: { mode: Exclude<RouteMode, ''>; trips: number }[] };

const ARRIVALS_SHOWN = 6;

/**
 * "How people get to X" on a city page: the single A to B legs travellers took into (or out of) it, with how
 * they went and a rough time. These legs aren't Explore routes (those have 3+ stops, Mark 2026-12-18); each row
 * still opens the leg's own page, the arriving way round.
 */
export function HowPeopleGetHere({ city, name }: { city: string; name: string }) {
  const theme = useTheme();
  const [rows, setRows] = useState<Arrival[]>([]);
  const [times, setTimes] = useState<Map<string, LegTimes | null>>(new Map());
  const [all, setAll] = useState(false);
  useLoad(async () => {
    const r = await searchRoutes({ city, legs: true }, 0, 12).catch(() => null);
    const list: Arrival[] = (r?.routes ?? [])
      .filter((x) => x.stops.length === 2 && x.stops.includes(city))
      .map((x) => {
        const here = x.stops.indexOf(city);
        const ways = Object.entries(x.modeCounts[0] ?? {})
          .filter(([m]) => m in MODE_LABEL)
          .map(([mode, trips]) => ({ mode: mode as Exclude<RouteMode, ''>, trips: Number(trips) }))
          .sort((a, b) => b.trips - a.trips);
        return { route: x, here, from: 1 - here, ways };
      });
    setRows(list);
    if (!list.length) return;
    // One road lookup per six legs: [from1, here, from2, here, ...] so every other hop is fromN → here.
    const here = await cityPoint(name, list[0].route.countries[list[0].here] || undefined).catch(() => null);
    if (!here) return;
    const out = new Map<string, LegTimes | null>();
    for (let i = 0; i < list.length; i += ARRIVALS_SHOWN) {
      const part = list.slice(i, i + ARRIVALS_SHOWN);
      const froms = await Promise.all(part.map((a) => cityPoint(a.route.names[a.from], a.route.countries[a.from] || undefined).catch(() => null)));
      const hops = await legTimes(froms.flatMap((p) => [p, here])).catch(() => [] as (LegTimes | null)[]);
      part.forEach((a, n) => out.set(a.route.key, hops[n * 2] ?? null));
    }
    setTimes(out);
  }, `arrivals:${city}`);
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, ARRIVALS_SHOWN);
  return (
    <CitySection title={`How people get to ${name}`} note={`Where travellers came from on their trips, and how they got here.`}>
      {/* Equal columns, three at most, so every row lines up (Mark: not 4 boxes over 2 wide ones). */}
      <Grid minWidth={260} max={3}>
        {shown.map((a) => {
          const r = a.route;
          const top = a.ways[0]?.mode ?? r.modes[0] ?? '';
          const time = legTimeLine(times.get(r.key) ?? null, top as RouteMode);
          const href = routeHref([r.slugs[a.from], r.slugs[a.here]]) as Href;
          return (
            <Link key={r.key} href={href} asChild>
              <Pressable
                style={StyleSheet.flatten([styles.arrival, { borderColor: theme.backgroundSelected }])}
                accessibilityLabel={`${r.names[a.from]} to ${name}: ${a.ways.map((w) => `${MODE_LABEL[w.mode]} ${w.trips}`).join(', ') || 'way unknown'}`}>
                <View style={styles.arrivalHead}>
                  <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                    From {r.names[a.from]}
                    {r.countries[a.from] && r.countries[a.from] !== r.countries[a.here] ? (
                      <ThemedText type="small" themeColor="textSecondary">
                        {`, ${r.countries[a.from]}`}
                      </ThemedText>
                    ) : null}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 0 }}>
                    {r.travellers} {r.travellers === 1 ? 'traveller' : 'travellers'}
                  </ThemedText>
                </View>
                <View style={styles.ways}>
                  {a.ways.length ? (
                    a.ways.slice(0, 3).map((w, i) => (
                      <View
                        key={w.mode}
                        style={StyleSheet.flatten([styles.way, { backgroundColor: i === 0 ? theme.backgroundSelected : theme.backgroundElement }])}>
                        <ThemedText type="small">
                          {MODE_ICON[w.mode]} {MODE_LABEL[w.mode]}
                          {a.ways.length > 1 ? ` · ${w.trips}` : ''}
                        </ThemedText>
                      </View>
                    ))
                  ) : (
                    <ThemedText type="small" themeColor="textSecondary">
                      Way not shared
                    </ThemedText>
                  )}
                </View>
                {time ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {time}
                  </ThemedText>
                ) : null}
              </Pressable>
            </Link>
          );
        })}
      </Grid>
      {rows.length > ARRIVALS_SHOWN ? (
        <Pressable onPress={() => setAll((v) => !v)} accessibilityRole="button">
          <ThemedText type="smallBold" style={{ color: Accent }}>
            {all ? 'Show fewer' : `Show all ${rows.length}`}
          </ThemedText>
        </Pressable>
      ) : null}
    </CitySection>
  );
}

/** A quiet "Build your own route" link card, for the end of route lists. */
export function BuildRouteLink({ from }: { from?: PlanStop[] }) {
  const theme = useTheme();
  const href = buildHref(from ?? []) as Href;
  return (
    <Link href={href} asChild>
      <Pressable style={StyleSheet.flatten([styles.build, { borderColor: theme.backgroundSelected }])}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          🧭 Build your own route →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  title: { color: '#ffffff', fontSize: 22, lineHeight: 27, fontWeight: '700' },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 4 },
  lineStop: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  nightPill: { borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 },
  nightText: { fontSize: 11, lineHeight: 15, fontWeight: '600' },
  arrival: { flex: 1, borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  arrivalHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.two },
  ways: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  way: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  build: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: Spacing.three, alignItems: 'center' },
});
