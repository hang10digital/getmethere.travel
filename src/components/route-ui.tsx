import { Link, router, type Href } from 'expo-router';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { useCityCover } from '@/lib/city-photos';
import type { City } from '@/lib/discover';
import { routeBestMonths, routeTitle, searchRoutes, type Route } from '@/lib/routes';
import { MODE_ICON, MODE_LABEL, routeHref } from '@/lib/route-facts';
import { buildHref, routeStayIdeas, type PlanStop } from '@/lib/route-plan';

import type { Heartable } from '@/lib/hearts';

import { CardStats } from './card-stats';
import { CitySection } from './city-ui';
import { AddToTripButton } from './save-to-trip';
import { CardGrid, Photo } from './place-card';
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
const cardTitle = (r: Route) => (r.names.length <= 3 ? routeTitle(r) : `${r.names[0]} to ${r.names[r.names.length - 1]}`);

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
          <Photo id={`route:${route.key}`} url={photo?.url} icon="🗺️" height={180} />
          <View style={styles.overlay}>
            <ThemedText style={styles.kicker} numberOfLines={1}>
              {[countries.slice(0, 3).join(' · '), `${route.stops.length} stops`].filter(Boolean).join(' · ')}
            </ThemedText>
            <ThemedText style={styles.title} numberOfLines={2}>
              {cardTitle(route)}
            </ThemedText>
          </View>
          {/* + puts the route's cities into a trip as stay ideas (Mark, 2026-12-17). */}
          <AddToTripButton items={routeStayIdeas(routePlanStops(route))} newTripTitle={routeTitle(route)} name={routeTitle(route)} label="Add route to a trip" />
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
        accessibilityLabel={`Route: ${routeTitle(route)}. Quick look`}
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
      <Pressable style={styles.card} accessibilityLabel={`Route: ${routeTitle(route)}`}>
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
  kicker: { color: '#ffffff', fontSize: 13, fontWeight: '600', opacity: 0.9 },
  title: { color: '#ffffff', fontSize: 22, lineHeight: 27, fontWeight: '700' },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 4 },
  lineStop: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  nightPill: { borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1 },
  nightText: { fontSize: 11, lineHeight: 15, fontWeight: '600' },
  build: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: Spacing.three, alignItems: 'center' },
});
