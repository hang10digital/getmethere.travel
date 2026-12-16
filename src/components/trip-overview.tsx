import { Fragment, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, formatDay } from '@/lib/dates';
import { routeHere } from '@/lib/on-trip';
import { tripRoute } from '@/lib/trip-stats';
import type { ItineraryItem, Trip } from '@/lib/types';

import { LineIcon } from './line-icon';
import { isTripOngoing, localToday } from './today-view';
import { ThemedText } from './themed-text';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The few facts worth knowing before anything else, in one quiet line under the cover:
 * when it starts (or which day of it you're on), how long it is, and for planners what's priced so far.
 * Counts nobody plans by (miles, flights, things to do) are left out on purpose.
 */
export function TripFacts({
  trip,
  items,
  budget,
  lead,
  today: tripToday,
}: {
  trip: Trip;
  items: ItineraryItem[];
  budget?: string | null;
  lead?: ReactNode;
  /** On the trip: today in the trip's own time zone (else the device's). */
  today?: string;
}) {
  const theme = useTheme();
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const nights = tripRoute(items)
    .filter((s) => !s.home)
    .reduce((n, s) => n + s.nights, 0);
  const today = tripToday ?? localToday();
  const left = trip.startDate ? Math.round((Date.parse(`${trip.startDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000) : null;

  let when: string | null = null;
  if (isTripOngoing(trip) && days.includes(today)) when = `Day ${days.indexOf(today) + 1} of ${days.length}`;
  else if (left !== null && left > 1) when = `Starts in ${left} days`;
  else if (left === 1) when = 'Starts tomorrow';
  else if (left === 0) when = 'Starts today';

  const parts: { value: string; label: string }[] = [];
  if (days.length) parts.push({ value: String(days.length), label: days.length === 1 ? 'day' : 'days' });
  if (nights) parts.push({ value: String(nights), label: nights === 1 ? 'night' : 'nights' });
  if (budget) parts.push({ value: budget, label: 'priced so far' });

  if (!when && !parts.length && !lead) return null;
  return (
    <View style={[styles.facts, lead ? { zIndex: 30 } : null]} accessibilityRole="summary">
      {lead}
      {when ? (
        <View style={styles.when}>
          <View style={[styles.dot, { backgroundColor: Accent }]} />
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            {when}
          </ThemedText>
        </View>
      ) : null}
      {/* Days and nights stay together, so a narrow phone never starts a line with a lone divider. */}
      {parts.length ? (
        <View style={styles.when}>
          {parts.map((p, i) => (
            <View key={p.label} style={styles.when}>
              {when || i > 0 ? (
                <ThemedText type="small" style={{ color: theme.backgroundSelected }}>
                  |
                </ThemedText>
              ) : null}
              <ThemedText type="small" themeColor="textSecondary">
                <ThemedText type="smallBold">{p.value}</ThemedText> {p.label}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Route stops shown before the rest fold behind "Show all N stops". */
const ROUTE_FOLD = 6;

const SIDE_KEY = 'getmethere-side-cards';
const readClosed = (): Record<string, boolean> => {
  if (Platform.OS !== 'web' || typeof localStorage === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(SIDE_KEY) ?? '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
};

/**
 * A card in the trip page's side column with a heading you can tap to fold it away. Folded cards stay
 * folded on every trip (remembered in the browser), so people who never look at the route can tuck it away once.
 */
export function SideCard({ id, title, right, children }: { id: string; title: string; right?: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const [closed, setClosed] = useState(() => !!readClosed()[id]);
  const toggle = () => {
    const next = !closed;
    setClosed(next);
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') localStorage.setItem(SIDE_KEY, JSON.stringify({ ...readClosed(), [id]: next }));
  };
  return (
    <View style={[styles.panel, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }, closed && { gap: 0 }]}>
      <View style={styles.cardHead}>
        <Pressable
          onPress={toggle}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ expanded: !closed }}
          accessibilityLabel={`${title}, ${closed ? 'show' : 'hide'}`}
          style={styles.cardToggle}>
          <Heading>{title}</Heading>
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11, lineHeight: 14 }}>
            {closed ? '▸' : '▾'}
          </ThemedText>
        </Pressable>
        {!closed && right ? right : null}
      </View>
      {closed ? null : children}
    </View>
  );
}

/** Which stops to show when a long route is folded: the first, the last, and a few around where you are. */
function foldRoute(count: number, here: number): (number | { gap: number; from: number })[] {
  const keep = new Set<number>([0, count - 1]);
  if (here < 0) for (let k = 0; k < ROUTE_FOLD - 1; k++) keep.add(k);
  else {
    const from = Math.max(1, Math.min(here - 1, count - ROUTE_FOLD + 1));
    for (let k = from; k < from + ROUTE_FOLD - 2 && k < count; k++) keep.add(k);
  }
  const out: (number | { gap: number; from: number })[] = [];
  let k = 0;
  while (k < count) {
    if (keep.has(k)) {
      out.push(k);
      k++;
    } else {
      const from = k;
      while (k < count && !keep.has(k)) k++;
      out.push({ gap: k - from, from });
    }
  }
  return out;
}

/**
 * The route as a timeline with nights. Long routes show the first stops and the last, with the middle folded.
 * On the trip (`today` given) it tracks where you are: stops behind you go quiet, the line fills in green up
 * to "You are here", and a folded long route keeps the stops around you in view.
 */
function RouteTimeline({ items, today }: { items: ItineraryItem[]; today?: string }) {
  const theme = useTheme();
  const route = tripRoute(items);
  const [all, setAll] = useState(false);
  const here = today ? routeHere(route, items, today) : -1;
  const long = route.length > ROUTE_FOLD + 1;
  const folded = long && !all;
  const shown = folded ? foldRoute(route.length, here) : route.map((_, k) => k);
  return (
    <View style={styles.route}>
      {shown.map((entry, i) => {
        const last = i === shown.length - 1;
        if (typeof entry !== 'number') {
          const behind = here >= 0 && entry.from < here;
          return (
            <View key={`gap-${entry.from}`} style={styles.stop}>
              <View style={styles.rail}>
                <View style={[styles.line, styles.dashed, { borderColor: behind ? Accent : theme.textSecondary }]} />
              </View>
              <Pressable onPress={() => setAll(true)} hitSlop={6} accessibilityRole="button" style={{ flex: 1, paddingBottom: Spacing.two + 2 }}>
                <ThemedText type="small" style={{ color: behind ? theme.textSecondary : Accent, fontWeight: '700' }}>
                  {entry.gap} {behind ? 'earlier' : 'more'} {entry.gap === 1 ? 'stop' : 'stops'} · Show all {route.length}
                </ThemedText>
              </Pressable>
            </View>
          );
        }
        const s = route[entry];
        // Behind you: the stop goes quiet and the line under it turns green, up to You are here.
        const done = here >= 0 && entry < here;
        const isHere = entry === here;
        return (
          <View key={`${s.name}-${entry}`} style={styles.stop}>
            <View style={styles.rail}>
              {isHere ? (
                <View style={[styles.hereNode, { borderColor: Accent, backgroundColor: theme.background }]}>
                  <View style={[styles.hereDot, { backgroundColor: Accent }]} />
                </View>
              ) : (
                <View
                  style={[
                    styles.node,
                    done
                      ? { borderColor: Accent, backgroundColor: Accent }
                      : s.home
                        ? { borderColor: theme.textSecondary }
                        : {
                            borderColor: theme.text,
                            backgroundColor: theme.text,
                          },
                  ]}
                />
              )}
              {!last ? (
                <View
                  style={[
                    styles.line,
                    {
                      backgroundColor: done ? Accent : theme.backgroundSelected,
                    },
                  ]}
                />
              ) : null}
            </View>
            <View style={{ flex: 1, paddingBottom: !last ? Spacing.two + 2 : 0 }}>
              <ThemedText type="smallBold" themeColor={done ? 'textSecondary' : undefined} style={done ? { fontWeight: '600' } : null}>
                {s.name}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                {[s.day ? formatDay(s.day) : '', s.home ? (entry === 0 ? 'Start' : 'Home') : s.nights ? plural(s.nights, 'night', 'nights') : 'Day trip']
                  .filter(Boolean)
                  .join(' · ')}
                {isHere ? (
                  <ThemedText
                    type="small"
                    style={{ fontSize: 12, lineHeight: 16, color: Accent, fontWeight: '700' }}>
                    {' '}
                    · You are here
                  </ThemedText>
                ) : null}
              </ThemedText>
            </View>
          </View>
        );
      })}
      {long && all ? (
        <Pressable onPress={() => setAll(false)} hitSlop={6} accessibilityRole="button">
          <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
            Show fewer stops
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * The side of the trip page: the route as a timeline with nights, and who's going, each in its own card
 * that folds away. On wide screens they sit in a sticky side column; on phones in the Trip tools sheet
 * (TripSummary is the slim card that opens it).
 */
export function TripOverview({
  items,
  emptyText,
  peopleHeading = "Who's going",
  children,
  today,
}: {
  items: ItineraryItem[];
  /** On the trip: today in the trip's own time zone, so the route shows where you are. */
  today?: string;
  /** "Who's going" for people on the trip; "Planned by" for everyone else. */
  peopleHeading?: string;
  emptyText: string;
  /** Who's going. */
  children?: ReactNode;
}) {
  const theme = useTheme();
  const route = tripRoute(items);
  const hasRoute = route.length > 1;

  return (
    <View style={{ gap: Spacing.three }}>
      {hasRoute ? (
        <SideCard id="route" title={route.length > 2 ? `Route · ${route.length} stops` : 'Route'}>
          <RouteTimeline items={items} today={today} />
        </SideCard>
      ) : !items.length ? (
        <View style={[styles.panel, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <ThemedText type="small" themeColor="textSecondary">
            {emptyText}
          </ThemedText>
        </View>
      ) : null}
      {children ? (
        <SideCard id="people" title={peopleHeading}>
          <View style={styles.section}>{children}</View>
        </SideCard>
      ) : null}
    </View>
  );
}

/**
 * Phones: the side column folded down to one slim card above the tabs, so the itinerary leads the page.
 * The route sits on one line (from where you are, on the trip) and who's going under it; the rest of the
 * side column (route timeline, money, cards, essentials, every trip tool) opens from "Trip tools".
 */
export function TripSummary({
  items,
  today,
  emptyText,
  onOpen,
  badge = 0,
  children,
}: {
  items: ItineraryItem[];
  today?: string;
  emptyText: string;
  /** Opens the sheet with the whole side column. */
  onOpen: () => void;
  /** Things waiting on you in there (Trip check issues, polls to vote on). */
  badge?: number;
  /** Who's going (or who planned it, on someone else's trip). */
  children?: ReactNode;
}) {
  const theme = useTheme();
  const route = tripRoute(items);
  const here = today ? routeHere(route, items, today) : -1;
  // On the trip, the line starts one stop before where you are: the stops behind that are one "…".
  const from = here > 1 ? here - 1 : 0;
  const shown = route.slice(from);
  return (
    <View style={[styles.panel, styles.summary, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <View style={styles.summaryTop}>
        <Pressable onPress={onOpen} style={styles.summaryRoute} accessibilityRole="button" accessibilityLabel="Route and trip tools">
          <LineIcon name="route" color={theme.textSecondary} size={16} />
          {route.length > 1 ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1, lineHeight: 20 }}>
              {from ? '…  →  ' : ''}
              {shown.map((s, k) => (
                <Fragment key={`${s.name}-${k}`}>
                  {k ? '  →  ' : ''}
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    style={[{ lineHeight: 20 }, k + from === here && { color: Accent, fontWeight: '700' }]}>
                    {k + from === here ? '● ' : ''}
                    {s.name}
                  </ThemedText>
                </Fragment>
              ))}
            </ThemedText>
          ) : (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
              {items.length ? (route[0]?.name ?? 'Trip tools') : emptyText}
            </ThemedText>
          )}
        </Pressable>
        <Pressable
          onPress={onOpen}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={badge ? `Trip tools, ${badge} waiting on you` : 'Trip tools'}
          style={[styles.toolsButton, { backgroundColor: theme.backgroundElement }]}>
          <LineIcon name="grid" color={theme.text} size={15} />
          <ThemedText type="small" style={{ fontWeight: '600', lineHeight: 18 }}>
            Trip tools
          </ThemedText>
          {badge ? (
            <View style={styles.badge}>
              <ThemedText style={styles.badgeText}>{badge > 9 ? '9+' : badge}</ThemedText>
            </View>
          ) : null}
        </Pressable>
      </View>
      {children ? <View style={styles.section}>{children}</View> : null}
    </View>
  );
}

/** The small grey caps heading used in the side column. */
export function Heading({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="small" themeColor="textSecondary" style={styles.heading}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.two, rowGap: Spacing.one },
  when: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: 4 },
  panel: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.three },
  route: { gap: Spacing.two },
  section: { gap: Spacing.two },
  summary: { paddingVertical: Spacing.two + 2, gap: Spacing.two },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  summaryRoute: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  toolsButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  badge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 11, lineHeight: 14, fontWeight: '700' },
  heading: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  stop: { flexDirection: 'row', gap: Spacing.two + 2 },
  rail: { width: 12, alignItems: 'center', paddingTop: 5 },
  node: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  hereNode: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: -2 },
  hereDot: { width: 6, height: 6, borderRadius: 3 },
  line: { width: 2, flex: 1, marginTop: 2 },
  dashed: { width: 0, backgroundColor: 'transparent', borderLeftWidth: 2, borderStyle: 'dashed', marginTop: 0 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  cardToggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
