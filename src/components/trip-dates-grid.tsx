import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatRange } from '@/lib/dates';
import { shortName } from '@/lib/profile';
import { addDays, bestWindows, useTripAvailability, type Avail } from '@/lib/trip-availability';
import type { Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { TitledSheet } from './compare-sheet';
import { ThemedText } from './themed-text';
import { Button, Chip } from './ui';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const LENGTHS = [2, 3, 4, 5, 7, 10, 14];
const GREEN = '#2E9D5B';
const YELLOW = '#E9B949';
const RED = '#D93F3F';
const TINT: Record<Avail, string> = { yes: GREEN, maybe: YELLOW, no: RED };
const WORD: Record<Avail, string> = { yes: 'free', maybe: 'maybe', no: 'can’t' };

const todayIso = () => new Date().toISOString().slice(0, 10);

/** First day of the month a grid starts on: the trip's dates, else its rough month, else next month. */
function startMonth(trip: Trip): string {
  const pick = trip.plannedStart ?? (trip.roughMonth ? `${trip.roughMonth}-01` : null) ?? trip.startDate;
  if (pick && pick >= todayIso()) return `${pick.slice(0, 7)}-01`;
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}

const shiftMonth = (first: string, n: number) => {
  const d = new Date(`${first}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * "When can everyone go?": a month calendar where each person taps the days they can make it (once = yes,
 * twice = maybe, again = clear). Every day shows how many people are free, and the best stretches that fit
 * the trip length appear underneath, with a one-tap way for a planner to use them as the trip's dates.
 */
export function TripDatesGrid({
  trip,
  people,
  me,
  planner,
  onUseDates,
  onClose,
}: {
  trip: Trip;
  /** Everyone on the trip, the owner first. */
  people: User[];
  me: string | undefined;
  planner: boolean;
  onUseDates: (start: string, end: string) => Promise<void> | void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const asking = useMemo(() => people.filter((p) => p.id === trip.ownerId || (trip.members?.find((m) => m.userId === p.id)?.rsvp ?? 'going') !== 'no'), [people, trip]);
  const ids = useMemo(() => asking.map((p) => p.id), [asking]);
  const avail = useTripAvailability(trip.id, me, true);
  const [month, setMonth] = useState(() => startMonth(trip));
  const [length, setLength] = useState(() => {
    const span = trip.plannedStart && trip.plannedEnd ? Math.round((Date.parse(trip.plannedEnd) - Date.parse(trip.plannedStart)) / 86_400_000) + 1 : 0;
    return LENGTHS.includes(span) ? span : 3;
  });
  const [error, setError] = useState<string | null>(null);
  const [using, setUsing] = useState<string | null>(null);

  const mine = useMemo(() => new Map(avail.rows.filter((r) => r.userId === me).map((r) => [r.day, r.status])), [avail.rows, me]);
  const counts = useMemo(() => {
    const m = new Map<string, { yes: number; maybe: number }>();
    for (const r of avail.rows) {
      if (!ids.includes(r.userId) || r.status === 'no') continue;
      const c = m.get(r.day) ?? { yes: 0, maybe: 0 };
      c[r.status]++;
      m.set(r.day, c);
    }
    return m;
  }, [avail.rows, ids]);
  // Every answer on each day, green first, so a day reads as a row of coloured dots.
  const dots = useMemo(() => {
    const m = new Map<string, Avail[]>();
    for (const r of avail.rows) {
      if (!ids.includes(r.userId)) continue;
      (m.get(r.day) ?? m.set(r.day, []).get(r.day)!).push(r.status);
    }
    const rank: Record<Avail, number> = { yes: 0, maybe: 1, no: 2 };
    for (const list of m.values()) list.sort((a, b) => rank[a] - rank[b]);
    return m;
  }, [avail.rows, ids]);
  // How each person answered: green / yellow / red day counts, and their own calendar.
  const byPerson = useMemo(() => {
    const m = new Map<string, { days: Map<string, Avail>; yes: number; maybe: number; no: number }>();
    for (const r of avail.rows) {
      if (!ids.includes(r.userId)) continue;
      const e = m.get(r.userId) ?? m.set(r.userId, { days: new Map(), yes: 0, maybe: 0, no: 0 }).get(r.userId)!;
      e.days.set(r.day, r.status);
      e[r.status]++;
    }
    return m;
  }, [avail.rows, ids]);
  const [focus, setFocus] = useState<string | null>(null);
  const viewing = focus && focus !== me ? asking.find((p) => p.id === focus) ?? null : null;
  const windows = useMemo(() => bestWindows(avail.rows.filter((r) => r.day >= todayIso()), ids, length), [avail.rows, ids, length]);

  const tap = (day: string) => {
    const now = mine.get(day);
    const next: Avail | null = now === 'yes' ? 'maybe' : now === 'maybe' ? 'no' : now === 'no' ? null : 'yes';
    avail.set([day], next).then(
      () => setError(null),
      (e: Error) => setError(e.message),
    );
  };

  // The month's cells, Monday first, with blanks before the 1st.
  const first = new Date(`${month}T00:00:00Z`);
  const lead = (first.getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => addDays(month, i))];
  const today = todayIso();
  const nameOf = (u: User) => (u.id === me ? 'You' : shortName(u));

  return (
    <TitledSheet
      title="When can everyone go?"
      intro="Mark the days you’re free. Tap a day once for yes (green), again for maybe (yellow), again for no (red), and once more to clear it. Everyone’s answers show up here as they come in."
      onClose={onClose}>
      {avail.missing ? (
        <ThemedText type="small" themeColor="textSecondary">
          Picking dates needs a database update first: run group-trip-tools.sql in the Supabase SQL Editor.
        </ThemedText>
      ) : null}

      <View style={styles.monthRow}>
        <Pressable onPress={() => setMonth(shiftMonth(month, -1))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Previous month">
          <ThemedText type="smallBold" style={{ fontSize: 18 }}>
            ‹
          </ThemedText>
        </Pressable>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {MONTHS[first.getUTCMonth()]} {first.getUTCFullYear()}
        </ThemedText>
        <Pressable onPress={() => setMonth(shiftMonth(month, 1))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Next month">
          <ThemedText type="smallBold" style={{ fontSize: 18 }}>
            ›
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.grid}>
        {WEEK.map((w, i) => (
          <View key={i} style={styles.cellWrap}>
            <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', fontSize: 11 }}>
              {w}
            </ThemedText>
          </View>
        ))}
        {cells.map((day, i) => {
          if (!day) return <View key={`b${i}`} style={styles.cellWrap} />;
          const c = counts.get(day);
          const d = dots.get(day);
          const m = viewing ? byPerson.get(viewing.id)?.days.get(day) : mine.get(day);
          const past = day < today;
          const everyoneFree = !!c && c.yes + c.maybe === ids.length && ids.length > 1;
          return (
            <View key={day} style={styles.cellWrap}>
              <Pressable
                disabled={past || !me || !!viewing}
                onPress={() => tap(day)}
                accessibilityRole="button"
                accessibilityState={{ disabled: past }}
                accessibilityLabel={`${day}: ${past ? 'in the past' : m ? `${viewing ? nameOf(viewing) : 'you'} said ${WORD[m]}` : 'not answered'}${c ? `, ${c.yes} free, ${c.maybe} maybe` : ''}`}
                style={[
                  styles.cell,
                  {
                    backgroundColor: past ? 'transparent' : m ? `${TINT[m]}33` : theme.backgroundElement,
                    borderColor: past ? 'transparent' : m ? TINT[m] : everyoneFree ? GREEN : 'transparent',
                    borderStyle: m === 'maybe' ? 'dashed' : 'solid',
                  },
                ]}>
                <ThemedText
                  type="small"
                  style={{ fontSize: 12, fontWeight: '600', opacity: past ? 0.3 : 1, textDecorationLine: past ? 'line-through' : 'none' }}>
                  {Number(day.slice(8))}
                </ThemedText>
                {d && !past && !viewing ? (
                  <View style={styles.dots}>
                    {d.map((st, k) => (
                      <View key={k} style={[styles.dot, { backgroundColor: TINT[st] }]} />
                    ))}
                  </View>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={styles.legend}>
        {(['yes', 'maybe', 'no'] as Avail[]).map((k) => (
          <View key={k} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: `${TINT[k]}33`, borderColor: TINT[k], borderStyle: k === 'maybe' ? 'dashed' : 'solid' }]} />
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              {k === 'yes' ? 'I’m free' : k === 'maybe' ? 'Maybe' : 'I can’t'}
            </ThemedText>
          </View>
        ))}
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          Dots under a day: one for each person’s answer. Tap a name below to see their calendar.
        </ThemedText>
      </View>
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">How long is the trip?</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          Pick a length and we’ll find the dates when the most people are free for that many days in a row.
        </ThemedText>
        <View style={styles.chips}>
          {LENGTHS.map((n) => (
            <Chip key={n} label={`${n} days`} selected={length === n} onPress={() => setLength(n)} />
          ))}
        </View>
      </View>
      {windows.length ? (
        <View style={{ gap: Spacing.two }}>
          {windows.map((w) => {
            const everyone = w.everyone.length === ids.length;
            const start = w.start;
            const end = addDays(w.start, length - 1);
            const key = `${w.start}|${w.everyone.length}`;
            return (
              <View key={key} style={[styles.window, { backgroundColor: theme.backgroundElement }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText type="smallBold">{formatRange(start, end)}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                    {everyone ? 'Everyone can go' : `${w.everyone.length} of ${ids.length} can go`}
                    {w.maybes ? ` · ${w.maybes} ${w.maybes === 1 ? 'is' : 'are'} a maybe` : ''}
                    {w.days > length ? ` · free for ${w.days} days in a row` : ''}
                  </ThemedText>
                </View>
                {planner ? (
                  <Button
                    label={using === key ? 'Saving…' : 'Use these dates'}
                    size="sm"
                    variant="secondary"
                    disabled={using !== null}
                    onPress={() => {
                      setUsing(key);
                      Promise.resolve(onUseDates(start, end)).then(
                        () => {
                          setUsing(null);
                          onClose();
                        },
                        (e: Error) => {
                          setUsing(null);
                          setError(e.message);
                        },
                      );
                    }}
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {avail.rows.length ? `No ${length} days in a row where at least two people are free yet. Try a shorter trip, or mark more days you’re free.` : 'Nobody has marked their days yet. Be the first.'}
        </ThemedText>
      )}

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Who has answered</ThemedText>
        {viewing ? (
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            Showing {nameOf(viewing)}’s calendar. Tap their name again to go back to everyone.
          </ThemedText>
        ) : null}
        {asking.map((p) => {
          const e = byPerson.get(p.id);
          const on = viewing?.id === p.id;
          return (
            <Pressable
              key={p.id}
              disabled={!e}
              onPress={() => setFocus(on ? null : p.id)}
              accessibilityRole="button"
              accessibilityLabel={e ? `${nameOf(p)}: ${e.yes} free, ${e.maybe} maybe, ${e.no} can’t. Show their calendar` : `${nameOf(p)} hasn’t answered yet`}
              style={[styles.person, { borderRadius: 10, paddingVertical: 4, paddingHorizontal: 6, backgroundColor: on ? theme.backgroundSelected : 'transparent' }]}>
              <Avatar user={p} size={22} />
              <ThemedText type="small" style={{ flex: 1 }}>
                {nameOf(p)}
              </ThemedText>
              {e ? (
                <View style={styles.tally}>
                  {(['yes', 'maybe', 'no'] as Avail[]).map((k) => (
                    <View key={k} style={styles.tallyItem}>
                      <View style={[styles.dot, { backgroundColor: TINT[k] }]} />
                      <ThemedText type="small" style={{ fontSize: 12 }}>
                        {e[k]}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              ) : (
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  Hasn’t answered yet
                </ThemedText>
              )}
            </Pressable>
          );
        })}
      </View>
      {mine.size ? (
        <Button
          label="Clear my days"
          variant="tertiary"
          size="sm"
          onPress={() =>
            avail.set([...mine.keys()], null).then(
              () => setError(null),
              (e: Error) => setError(e.message),
            )
          }
        />
      ) : null}
    </TitledSheet>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellWrap: { width: `${100 / 7}%`, padding: 2 },
  cell: { aspectRatio: 1, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: Spacing.one },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 14, height: 14, borderRadius: 4, borderWidth: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  window: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderRadius: 14, padding: Spacing.three },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 2, maxWidth: '80%', marginTop: 1 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  tally: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  tallyItem: { flexDirection: 'row', alignItems: 'center', gap: 3 },
});
