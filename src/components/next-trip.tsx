import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { stayNights } from '@/lib/essentials';
import { membersOf } from '@/lib/group';
import { itemTime } from '@/lib/item-types';
import { formatTime } from '@/lib/prefs';
import { useStore, type State } from '@/lib/store';
import { isBookedItem, type TripStage } from '@/lib/trip-stage';
import type { ItineraryItem, Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { shortRange, tripDays } from './trip-card';
import { TripCover } from './trip-cover';

/** Whole days from `from` to `to` (YYYY-MM-DD), negative when `to` is earlier. */
const dayDiff = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);

/** The countdown, said once: "5 weeks" / "until you leave", "Tomorrow", or "Day 2 of 4" while you're away. */
export function countdown(trip: Trip, today: string): { big: string; small: string; now: boolean } {
  const start = trip.startDate!;
  const end = trip.endDate ?? start;
  const until = dayDiff(today, start);
  if (until <= 0) return { big: `Day ${dayDiff(start, today) + 1}`, small: `of ${tripDays(start, end)} · you're away`, now: true };
  if (until === 1) return { big: 'Tomorrow', small: 'you leave', now: false };
  if (until < 21) return { big: `${until} days`, small: 'until you leave', now: false };
  if (until < 70) return { big: `${Math.round(until / 7)} weeks`, small: 'until you leave', now: false };
  return { big: `${Math.round(until / 30.4)} months`, small: 'until you leave', now: false };
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const selectUsers = (s: State) => s.users;

type Check = { icon: LineIconName; label: string; text: string; done: boolean; muted?: boolean };

/** What's sorted for the trip and what isn't: getting there, where you sleep, plans. */
function readiness(trip: Trip, items: ItineraryItem[]): Check[] {
  const dated = items.filter((i) => i.day);
  const travel = dated.filter((i) => i.category === 'travel');
  const travelBooked = travel.filter(isBookedItem).length;
  const stays = dated.filter((i) => i.category === 'stay');
  const tripNights = trip.startDate && trip.endDate ? Math.max(0, dayDiff(trip.startDate, trip.endDate)) : 0;
  const covered = Math.min(tripNights || Infinity, stays.reduce((n, s) => n + stayNights(s), 0));
  const bookedNights = Math.min(covered, stays.filter(isBookedItem).reduce((n, s) => n + stayNights(s), 0));
  const plans = items.filter((i) => i.category === 'activity' || i.category === 'other');
  const onDays = plans.filter((i) => i.day).length;
  const ideas = plans.length - onDays;
  return [
    {
      icon: 'plane',
      label: 'Getting there',
      text: !travel.length
        ? 'No flights or rides yet'
        : travelBooked === travel.length
          ? `${plural(travel.length, 'flight or ride', 'flights and rides')}, all booked`
          : `${travelBooked} of ${plural(travel.length, 'flight or ride', 'flights and rides')} booked`,
      done: !!travel.length && travelBooked === travel.length,
      muted: !travel.length,
    },
    {
      icon: 'bed',
      label: 'Places to stay',
      text: !stays.length
        ? tripNights
          ? `${plural(tripNights, 'night')} to cover`
          : 'No stays yet'
        : tripNights
          ? bookedNights === tripNights
            ? `All ${plural(tripNights, 'night')} booked`
            : covered === tripNights
              ? bookedNights ? `Every night has a stay, ${bookedNights} booked` : 'Every night has a stay, none booked yet'
              : `${covered} of ${plural(tripNights, 'night')} have a stay`
          : plural(stays.length, 'stay'),
      done: !!tripNights && bookedNights === tripNights,
      muted: !stays.length,
    },
    {
      icon: 'pin',
      label: 'Things to do',
      text: plans.length ? [onDays ? `${onDays} on the plan` : '', ideas ? plural(ideas, 'idea') : ''].filter(Boolean).join(' · ') : 'Nothing planned yet',
      done: onDays > 0,
      muted: !plans.length,
    },
  ];
}

/** The first thing on the itinerary from today on: "Thu, Jan 15 · 7:05 AM", "Flight to Mammoth Lakes". */
function firstUp(items: ItineraryItem[], today: string): { when: string; what: string } | null {
  const next = items
    .filter((i) => i.day && i.day >= today)
    .sort((a, b) => `${a.day}${itemTime(a)}`.localeCompare(`${b.day}${itemTime(b)}`))[0];
  if (!next) return null;
  const when = [next.day === today ? 'Today' : formatDay(next.day!), next.time ? formatTime(next.time) : ''].filter(Boolean).join(' · ');
  const what = next.category === 'travel' && next.details.to ? `${next.title} to ${next.details.to.split(',')[0]}` : next.title;
  return { when, what };
}

/**
 * The top of My travel: the trip you're on or going on next. The photo carries the name, dates and stage;
 * the card beside it says the countdown once (with a calendar tile for the day you leave), what's sorted
 * so far as a short checklist, what's first on the itinerary, and who's going. Phones stack the two.
 */
export function NextTrip({ trip, items, today, stage }: { trip: Trip; items: ItineraryItem[]; today: string; stage?: TripStage }) {
  const theme = useTheme();
  const users = useStore(selectUsers);
  const [width, setWidth] = useState(0);
  const wide = width >= 760;
  const when = countdown(trip, today);
  const start = trip.startDate!;
  const end = trip.endDate ?? start;
  const d = new Date(`${start}T00:00:00Z`);
  const checks = readiness(trip, items);
  const first = firstUp(items, today);
  const going = [trip.ownerId, ...membersOf(trip).filter((m) => m.rsvp === 'going').map((m) => m.userId)];
  const faces = going.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  const nights = Math.max(0, dayDiff(start, end));
  const badge = when.now ? 'Happening now' : stage === 'booked' ? '✓ Booked' : stage === 'planning' ? 'Planning · not booked yet' : null;
  const href = `/trips/${trip.id}` as const;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.wrap, wide && { flexDirection: 'row' }]}>
      <Link href={href} asChild>
        <Pressable style={wide ? { flex: 1.55 } : undefined} accessibilityLabel={`${trip.title}, ${when.big} ${when.small}`}>
          {/* Wide: the photo stretches to the card's height so the two sides line up. */}
          <TripCover trip={trip} height={wide ? 340 : 230} style={wide ? { height: '100%', minHeight: 300 } : undefined}>
            {badge ? (
              <View style={styles.badge}>
                <ThemedText style={styles.badgeText}>{badge}</ThemedText>
              </View>
            ) : null}
            <View style={styles.overlay}>
              <ThemedText style={styles.kicker}>{when.now ? 'YOU’RE ON THIS TRIP' : 'NEXT UP'}</ThemedText>
              <ThemedText style={[styles.title, !wide && { fontSize: 26, lineHeight: 31 }]} numberOfLines={2}>
                {trip.title}
              </ThemedText>
              <ThemedText style={styles.sub} numberOfLines={1}>
                {[shortRange(start, end), trip.destination].filter(Boolean).join(' · ')}
              </ThemedText>
            </View>
          </TripCover>
        </Pressable>
      </Link>

      <View style={[styles.panel, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }, wide ? { flex: 1 } : styles.panelNarrow]}>
        <View style={styles.top}>
          <View style={[styles.tile, { borderColor: theme.backgroundSelected }]}>
            <View style={[styles.tileHead, { backgroundColor: Accent }]}>
              <ThemedText style={styles.tileMonth}>{MONTHS[d.getUTCMonth()]}</ThemedText>
            </View>
            <ThemedText style={styles.tileDay}>{d.getUTCDate()}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.tileWeekday}>
              {WEEKDAYS[d.getUTCDay()]}
            </ThemedText>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <ThemedText style={[styles.big, { color: theme.text }]}>{when.big}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {when.small}
              {!when.now ? ` · ${plural(tripDays(start, end), 'day')}${nights ? `, ${plural(nights, 'night')}` : ''}` : ''}
            </ThemedText>
          </View>
        </View>

        <View style={[styles.rule, { backgroundColor: theme.backgroundSelected }]} />

        <View style={styles.checks}>
          {checks.map((c) => (
            <View key={c.label} style={styles.check}>
              <View
                style={[
                  styles.mark,
                  c.done ? { backgroundColor: Accent, borderColor: Accent } : { borderColor: theme.backgroundSelected },
                ]}>
                {c.done ? <LineIcon name="check" size={12} color="#ffffff" /> : <LineIcon name={c.icon} size={12} color={theme.textSecondary} />}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.checkLabel}>
                  {c.label}
                </ThemedText>
                <ThemedText type="small" themeColor={c.muted ? 'textSecondary' : 'text'} style={{ fontWeight: c.muted ? '400' : '600' }} numberOfLines={1}>
                  {c.text}
                </ThemedText>
              </View>
            </View>
          ))}
          {first ? (
            <View style={styles.check}>
              <View style={[styles.mark, { borderColor: theme.backgroundSelected }]}>
                <LineIcon name="clock" size={12} color={theme.textSecondary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.checkLabel}>
                  {when.now ? 'Next' : 'First up'} · {first.when}
                </ThemedText>
                <ThemedText type="small" style={{ fontWeight: '600' }} numberOfLines={1}>
                  {first.what}
                </ThemedText>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.foot}>
          <View style={styles.faces}>
            {faces.slice(0, 5).map((u, i) => (
              <View key={u.id} style={[styles.face, { borderColor: theme.background, marginLeft: i ? -8 : 0 }]}>
                <Avatar user={u} size={26} />
              </View>
            ))}
            <ThemedText type="small" themeColor="textSecondary" style={{ marginLeft: Spacing.two }}>
              {going.length === 1 ? 'Just you so far' : `${going.length} going`}
            </ThemedText>
          </View>
          <Link href={href} accessibilityRole="link">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Open trip →
            </ThemedText>
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  badge: { position: 'absolute', top: Spacing.three, left: Spacing.three, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: '#10302a', fontSize: 12, lineHeight: 17, fontWeight: '700' },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: 4 },
  kicker: { color: 'rgba(255,255,255,0.88)', fontSize: 12, lineHeight: 16, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.92)', fontSize: 15, lineHeight: 20, fontWeight: '600' },
  panel: { borderRadius: 20, borderWidth: 1, padding: Spacing.four, gap: Spacing.three },
  panelNarrow: { padding: Spacing.three },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tile: { width: 58, borderWidth: 1, borderRadius: 12, overflow: 'hidden', alignItems: 'center', paddingBottom: 4 },
  tileHead: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 2 },
  tileMonth: { color: '#ffffff', fontSize: 11, lineHeight: 15, fontWeight: '800', letterSpacing: 1 },
  tileDay: { fontSize: 24, lineHeight: 30, fontWeight: '800' },
  tileWeekday: { fontSize: 10, lineHeight: 12, fontWeight: '700', letterSpacing: 0.8 },
  big: { fontSize: 30, lineHeight: 34, fontWeight: '800' },
  rule: { height: 1 },
  checks: { gap: Spacing.three, flex: 1 },
  check: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  checkLabel: { fontSize: 12, lineHeight: 16 },
  mark: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  faces: { flexDirection: 'row', alignItems: 'center' },
  face: { borderWidth: 2, borderRadius: 15 },
});
