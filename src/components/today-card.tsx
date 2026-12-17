import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { directionsUrl } from '@/lib/directions';
import { airportBy, inLabel, nowIn, todayPlan, tripZone, type TodayPlan } from '@/lib/on-trip';
import { usePlanAddress } from '@/lib/plan-address';
import { formatTime } from '@/lib/prefs';
import { airportByCode, airportLabel, findAirport, itemLegs } from '@/lib/flight-times';
import type { ItineraryItem } from '@/lib/types';

import { FlightLiveStatus } from './flight-status';
import { LineIcon, type LineIconName } from './line-icon';
import { localToday } from '@/lib/local-today';
import { ThemedText } from './themed-text';

/**
 * "Now" in the trip's own time zone, ticking each minute, so the Today card and the route move on by
 * themselves while the page stays open.
 */
export function useTripNow(items: ItineraryItem[]): {
  day: string;
  time: string;
  zone: string | null;
} {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);
  const deviceDay = localToday();
  const zone = useMemo(() => tripZone(items, deviceDay), [items, deviceDay]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const now = useMemo(() => nowIn(zone), [zone, tick]);
  return { ...now, zone };
}

/** Folded away by someone who'd rather just see the itinerary; remembered in this browser for every trip. */
const FOLD_KEY = 'getmethere-today-folded';
const readFolded = () => Platform.OS === 'web' && typeof localStorage !== 'undefined' && localStorage.getItem(FOLD_KEY) === '1';

const PLACE_TYPES = new Set(['stay', 'activity']);

/** Where a plan is: its street address (or where a trip leaves from), with a Directions link. */
function WhereLine({ item }: { item: ItineraryItem }) {
  const d = item.details;
  const place = usePlanAddress(item, PLACE_TYPES.has(item.category));
  const travel = item.category === 'travel';
  // Flights leave from an airport: name it (and the terminal) rather than the town.
  const legs = item.subtype === 'flight' ? itemLegs(item) : [];
  const airport = item.subtype === 'flight' ? (airportByCode(legs[0]?.fromCode ?? d.fromCode) ?? findAirport(legs[0]?.from ?? d.from)) : null;
  const airportName = airport ? `${airportLabel(airport)}${d.fromTerminal ? `, Terminal ${d.fromTerminal}` : ''}` : undefined;
  const address = travel ? d.fromAddress?.trim() || airportName : place?.address;
  const label = address ?? (travel ? d.from : d.location)?.trim();
  if (!label) return null;
  const target = address ?? (travel ? d.from : [item.details.placeName ?? item.title, d.location].filter(Boolean).join(', '));
  return (
    <View style={styles.whereRow}>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={2} style={{ flexShrink: 1 }}>
        {label}
      </ThemedText>
      {target ? (
        <Pressable
          onPress={() => Linking.openURL(directionsUrl(target!))}
          hitSlop={6}
          accessibilityRole="link"
          accessibilityLabel={`Directions to ${item.title}`}>
          <ThemedText type="small" style={styles.link}>
            Directions
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

function Section({ icon, label, children }: { icon: LineIconName; label: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.icon}>
        <LineIcon name={icon} color={theme.textSecondary} size={16} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
          {label}
        </ThemedText>
        {children}
      </View>
    </View>
  );
}

function PlanTitle({ item, onOpen, prefix }: { item: ItineraryItem; onOpen: (i: ItineraryItem) => void; prefix?: string }) {
  return (
    <Pressable onPress={() => onOpen(item)} accessibilityRole="button" hitSlop={4}>
      <ThemedText type="smallBold" style={{ fontSize: 16, lineHeight: 22 }}>
        {prefix ? `${prefix}  ` : null}
        {item.title}
      </ThemedText>
    </Pressable>
  );
}

// Travel times are local at each end, so a range would mix zones: travel shows its start only.
const timeRange = (i: ItineraryItem) =>
  i.category === 'travel'
    ? ''
    : [formatTime(i.time), i.details.endTime && (!i.details.endDay || i.details.endDay === i.day) ? formatTime(i.details.endTime) : '']
        .filter(Boolean)
        .join(' to ');

/**
 * The top of an ongoing trip: what's happening now or next (with when to leave for a flight), where you
 * sleep tonight, and today's tickets and confirmation numbers for planners. Everything opens the plan.
 */
export function TodayCard({
  items,
  days,
  now,
  showBookings,
  filesFor,
  onOpen,
}: {
  /** The settled plans, with "Just my plans" applied. */
  items: ItineraryItem[];
  days: string[];
  now: { day: string; time: string; zone: string | null };
  /** Planners only: confirmation numbers and tickets. */
  showBookings: boolean;
  filesFor: (itemId: string) => number;
  onOpen: (item: ItineraryItem) => void;
}) {
  const theme = useTheme();
  const [folded, setFolded] = useState(readFolded);
  const t: TodayPlan = todayPlan(items, days, now);
  if (t.dayIndex < 0) return null;
  const toggle = () => {
    const next = !folded;
    setFolded(next);
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') localStorage.setItem(FOLD_KEY, next ? '1' : '');
  };
  const focus = t.current ?? t.next;
  const flight = focus ? airportBy(focus) : null;
  const lastDay = t.dayIndex === days.length - 1;
  const checkoutDue = t.checkout && (!t.checkout.details.endTime || t.checkout.details.endTime > now.time) && now.time < '15:00';
  const later = t.later.slice(0, 3);
  const bookings = showBookings ? t.bookings : [];

  return (
    <View
      nativeID="trip-today"
      style={[
        styles.card,
        {
          borderColor: theme.backgroundSelected,
          backgroundColor: theme.background,
        },
      ]}
      accessibilityLabel="Today on this trip">
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: !folded }}
        accessibilityLabel={folded ? 'Show today' : 'Fold today away'}
        style={styles.head}>
        <View style={[styles.headLeft, { flex: 1 }]}>
          <View style={[styles.dot, { backgroundColor: Accent }]} />
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Today
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Day {t.dayIndex + 1} of {days.length} · {formatDay(t.day)}
          </ThemedText>
          {folded && focus ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              · {t.current ? 'Now' : 'Next'} {formatTime(focus.time)} {focus.title}
            </ThemedText>
          ) : null}
        </View>
        {folded ? null : (
          <ThemedText type="small" themeColor="textSecondary">
            {formatTime(now.time)} local
          </ThemedText>
        )}
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {folded ? '▸' : '▾'}
        </ThemedText>
      </Pressable>
      {folded ? null : (
        <>
          {checkoutDue && t.checkout ? (
            <Section icon="luggage" label={t.checkout.details.endTime ? `Check out by ${formatTime(t.checkout.details.endTime)}` : 'Check out this morning'}>
              <PlanTitle item={t.checkout} onOpen={onOpen} />
            </Section>
          ) : null}

          {focus ? (
            <Section icon={flight ? 'plane' : 'clock'} label={t.current ? 'Happening now' : `Next up · ${inLabel(now.time, focus.time!)}`}>
              <PlanTitle item={focus} onOpen={onOpen} prefix={formatTime(focus.time)} />
              {timeRange(focus).includes(' to ') ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {timeRange(focus)}
                </ThemedText>
              ) : null}
              {flight && !t.current ? (
                <ThemedText type="small">
                  Be at the airport by <ThemedText type="smallBold">{formatTime(flight.time)}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {' '}
                    ({flight.hours}h before
                    {flight.hours === 3 ? ', international' : ''})
                  </ThemedText>
                </ThemedText>
              ) : null}
              {focus.category === 'travel' && focus.subtype === 'flight' ? <FlightLiveStatus item={focus} compact /> : null}
              <WhereLine item={focus} />
              {t.current && t.next ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  Then {formatTime(t.next.time)} {t.next.title}
                </ThemedText>
              ) : later.length ? (
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                  Later: {later.map((i) => `${formatTime(i.time)} ${i.title}`).join(' · ')}
                  {t.later.length > later.length ? ` · ${t.later.length - later.length} more` : ''}
                </ThemedText>
              ) : null}
            </Section>
          ) : (
            <Section icon="clock" label={t.anytime.length ? 'Today' : 'Nothing else planned today'}>
              {t.anytime.length ? (
                t.anytime.slice(0, 3).map((i) => <PlanTitle key={i.id} item={i} onOpen={onOpen} />)
              ) : t.tomorrow ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Tomorrow{t.tomorrow.time ? ` ${formatTime(t.tomorrow.time)}` : ''}:{' '}
                  <ThemedText type="small" style={{ fontWeight: '600' }} onPress={() => onOpen(t.tomorrow!)}>
                    {t.tomorrow.title}
                  </ThemedText>
                </ThemedText>
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  Free time. Enjoy it.
                </ThemedText>
              )}
            </Section>
          )}

          {t.tonight ? (
            <Section
              icon="bed"
              label={
                t.tonight.checkInToday
                  ? `Tonight · check in${t.tonight.item.time ? ` from ${formatTime(t.tonight.item.time)}` : ''}`
                  : `Tonight · night ${t.tonight.night} of ${t.tonight.total}`
              }>
              <PlanTitle item={t.tonight.item} onOpen={onOpen} />
              <WhereLine item={t.tonight.item} />
            </Section>
          ) : !lastDay ? (
            <Section icon="bed" label="Tonight">
              <ThemedText type="small" themeColor="textSecondary">
                Nowhere to sleep booked yet.
              </ThemedText>
            </Section>
          ) : null}

          {bookings.length ? (
            <Section icon="clip" label="Today's bookings">
              {bookings.map((i) => {
                const files = filesFor(i.id);
                return (
                  <Pressable key={i.id} onPress={() => onOpen(i)} accessibilityRole="button" style={styles.booking}>
                    <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                      {i.title}
                    </ThemedText>
                    <ThemedText type="small" style={styles.code} selectable>
                      {i.details.confirmation}
                    </ThemedText>
                    {files ? (
                      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                        {files === 1 ? '1 file' : `${files} files`}
                      </ThemedText>
                    ) : null}
                  </Pressable>
                );
              })}
            </Section>
          ) : null}
        </>
      )}
    </View>
  );
}

/**
 * A small floating "Jump to today" pill, shown while both the Today card and today's day in the plan are
 * scrolled out of view (web, where the page is one long scroll). It goes to today's day when the view has
 * one (opening it if it was folded), else to the Today card.
 */
export function JumpToToday({ onJump }: { onJump?: () => void }) {
  const theme = useTheme();
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<Element, boolean>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target, e.isIntersecting);
      setAway(seen.size > 0 && ![...seen.values()].some(Boolean));
    });
    // Views swap the day sections in and out, so look for them again now and then.
    const watch = () => {
      for (const id of ['trip-today', 'trip-today-day']) {
        const el = document.getElementById(id);
        if (el && !seen.has(el)) {
          seen.set(el, true);
          observer.observe(el);
        }
      }
      for (const el of [...seen.keys()])
        if (!el.isConnected) {
          observer.unobserve(el);
          seen.delete(el);
        }
    };
    const t = setInterval(watch, 1000);
    watch();
    return () => {
      clearInterval(t);
      observer.disconnect();
    };
  }, []);
  if (!away) return null;
  return (
    <View pointerEvents="box-none" style={styles.jumpWrap}>
      <Pressable
        onPress={() => {
          onJump?.();
          const target = document.getElementById('trip-today-day') ?? document.getElementById('trip-today');
          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        accessibilityRole="button"
        style={({ pressed }) => [styles.jump, { backgroundColor: theme.text }, pressed && { opacity: 0.85 }]}>
        <ThemedText type="smallBold" style={{ color: theme.background }}>
          Jump to today
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  headLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  section: { flexDirection: 'row', gap: Spacing.two + 2 },
  icon: { width: 18, paddingTop: 1, alignItems: 'center' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  whereRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  link: { color: Accent, fontWeight: '700' },
  booking: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: 2,
  },
  code: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.3,
  },
  jumpWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 24,
    alignItems: 'center',
    zIndex: 50,
  },
  jump: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three + 2,
    paddingVertical: Spacing.two + 2,
    borderRadius: 999,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
});
