import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useScheme } from '@/lib/color-scheme';
import { daysBetween, formatDay } from '@/lib/dates';
import { spanMarkers } from '@/lib/essentials';
import { itemTime } from '@/lib/item-types';
import type { ItineraryItem, Trip } from '@/lib/types';

import { jumpTo } from './guide-contents';
import { CompactRow, Expander, SpanMarkerRow } from './itinerary-views';
import { ItemIcon } from './item-icon';
import { localToday } from '@/lib/local-today';
import { ThemedText } from './themed-text';
import { formatTime } from '@/lib/prefs';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

/** The weeks (Sunday first) of one month, as ISO days or null for padding. */
function monthWeeks(year: number, month: number): (string | null)[][] {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => iso(year, month, i + 1))];
  while (cells.length % 7) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/**
 * The trip on a month calendar: stays as bars across their nights, other items on their day.
 * On desktop each day lists its items; on phones it shows icons, and tapping a day lists that
 * day's plan underneath.
 */
export function CalendarView({
  trip,
  items,
  openId,
  onOpen,
  renderOpen,
}: {
  trip: Trip;
  items: ItineraryItem[];
  /** The plan open in the day's list under the calendar: a plan id, or "day|kind|id" for a check-out or Tonight line. */
  openId: string | null;
  /** Opens (or, if it's open, folds away) the plan with this key. */
  onOpen: (key: string) => void;
  /** A plan's full card, opened in place in the list. */
  renderOpen: (item: ItineraryItem, from: 'band' | 'row') => ReactNode;
}) {
  const theme = useTheme();
  const scheme = useScheme();
  const { width } = useWindowDimensions();
  const roomy = width >= 720;
  const tripDays = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const today = localToday();
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? (tripDays.includes(today) ? today : (tripDays[0] ?? null));
  // A plan tapped on the calendar itself opens in the day's list below it, and the page glides down to it.
  const [reveal, setReveal] = useState(0);
  useEffect(() => {
    if (!reveal) return;
    const t = setTimeout(() => jumpTo('calendar-open-plan'), 60);
    return () => clearTimeout(t);
  }, [reveal]);
  const openFromGrid = (day: string, key: string) => {
    setPicked(day);
    if (openId !== key) onOpen(key);
    setReveal((n) => n + 1);
  };

  if (!tripDays.length) {
    return <ThemedText themeColor="textSecondary">Add something with a date and your calendar shows up here.</ThemedText>;
  }

  const months: { year: number; month: number }[] = [];
  for (const d of tripDays) {
    const year = Number(d.slice(0, 4));
    const month = Number(d.slice(5, 7)) - 1;
    if (!months.some((m) => m.year === year && m.month === month)) months.push({ year, month });
  }
  const stays = items.filter((i) => i.category === 'stay' && i.day);
  // Everything happening that day except stays (those are the bars): items starting that day, plus
  // overnight travel landing and multi-day events still running.
  const onDay = (day: string) =>
    items
      .filter((i) => i.category !== 'stay' && i.day && (i.day === day || (i.day < day && !!i.details.endDay && day <= i.details.endDay)))
      .sort((a, b) => (a.day === day ? itemTime(a) : '00:00').localeCompare(b.day === day ? itemTime(b) : '00:00'));
  const entryText = (i: ItineraryItem, day: string) => {
    // Flights lead with their number ("3:45 PM NH125 · Fly LAX to Tokyo"), as on the other views.
    const number = i.category === 'travel' && i.subtype === 'flight' ? (i.details.legs?.[0]?.flightNumber ?? i.details.flightNumber) : undefined;
    if (i.day === day) return `${i.time ? `${formatTime(i.time)} ` : ''}${number ? `${number} · ` : ''}${i.title}`;
    if (i.category === 'travel') return `Arrives ${formatTime(i.details.endTime)} ${i.details.to ?? i.title}`.replace(/\s+/g, ' ');
    return `↳ ${i.title}`;
  };
  // The stay you sleep in that night (check-in day up to the night before check-out).
  const stayFor = (day: string) => stays.find((s) => s.day! <= day && (s.details.endDay ? day < s.details.endDay : s.day === day));
  const barColor = scheme === 'dark' ? '#12352F' : AccentTint;

  const selectedItems = selected ? items.filter((i) => i.day === selected).sort((a, b) => itemTime(a).localeCompare(itemTime(b))) : [];
  const spans = selected ? spanMarkers(items, selected) : { morning: [], evening: [] };
  const markers = { checkouts: spans.morning, nights: spans.evening };
  // A check-out or Tonight line opens its stay under it, like the itinerary.
  const markerRows = (list: typeof spans.morning) =>
    list.map((m) => {
      const key = `${selected}|${m.kind}|${m.item.id}`;
      return (
        <View key={key} style={{ gap: Spacing.two }}>
          <SpanMarkerRow marker={m} onPress={() => onOpen(key)} open={openId === key} />
          {openId === key ? (
            <View nativeID="calendar-open-plan">
              <Expander pointAt={24}>{renderOpen(m.item, 'band')}</Expander>
            </View>
          ) : null}
        </View>
      );
    });

  return (
    <View style={{ gap: Spacing.four }}>
      {months.map(({ year, month }) => (
        <View key={`${year}-${month}`} style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            {MONTHS[month]} {year}
          </ThemedText>
          <View style={styles.weekRow}>
            {WEEKDAYS.map((w) => (
              <ThemedText key={w} type="small" themeColor="textSecondary" style={styles.weekday}>
                {roomy ? w : w[0]}
              </ThemedText>
            ))}
          </View>
          {monthWeeks(year, month).map((week, wi) => (
            <View key={wi} style={[styles.weekRow, styles.week, { borderColor: theme.backgroundSelected }]}>
              {week.map((day, di) => {
                if (!day) return <View key={di} style={[styles.cell, { minHeight: roomy ? 104 : 64 }]} />;
                const inTrip = tripDays.includes(day);
                const stay = inTrip ? stayFor(day) : undefined;
                const startsBar = stay && (stay.day === day || di === 0);
                const lastNight = stay && (!stay.details.endDay || daysBetween(day, stay.details.endDay).length === 2);
                const endsBar = stay && (lastNight || di === 6);
                const dayItems = inTrip ? onDay(day) : [];
                const isSelected = day === selected;
                return (
                  <View
                    key={day}
                    style={[
                      styles.cell,
                      { minHeight: roomy ? 104 : 64 },
                      !inTrip && { opacity: 0.35 },
                      isSelected && { backgroundColor: theme.backgroundElement },
                    ]}>
                    {/* The whole day is tappable; its bars and entries sit on top and open the item. */}
                    <Pressable
                      disabled={!inTrip}
                      onPress={() => setPicked(day)}
                      accessibilityRole="button"
                      accessibilityLabel={formatDay(day)}
                      accessibilityState={{ selected: isSelected }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View pointerEvents="none">
                      <ThemedText
                        type="small"
                        style={[styles.dayNum, day === today && { color: Accent, fontWeight: '800' }]}
                        themeColor={inTrip ? 'text' : 'textSecondary'}>
                        {Number(day.slice(8))}
                      </ThemedText>
                    </View>
                    {stay ? (
                      <Pressable
                        // The night's line in the list below (the stay itself on its check-in day).
                        onPress={() => (roomy ? openFromGrid(day, stay.day === day ? stay.id : `${day}|night|${stay.id}`) : setPicked(day))}
                        accessibilityLabel={`${stay.title}, night of ${formatDay(day)}`}
                        style={[
                          styles.bar,
                          { backgroundColor: barColor },
                          startsBar ? styles.barStart : styles.barMid,
                          endsBar ? styles.barEnd : styles.barMidRight,
                        ]}>
                        <ThemedText type="small" numberOfLines={1} style={styles.barText}>
                          {startsBar ? (roomy ? `🏨 ${stay.title}` : '🏨') : ' '}
                        </ThemedText>
                      </Pressable>
                    ) : null}
                    {roomy ? (
                      dayItems.slice(0, 3).map((i) => (
                        <Pressable
                          key={i.id}
                          // Started that day: its own row below; still running (an overnight arrival, a festival's day 2): its line.
                          onPress={() => openFromGrid(day, i.day === day ? i.id : `${day}|${i.category === 'travel' ? 'arrive' : day === i.details.endDay ? 'ends' : 'continues'}|${i.id}`)}
                          style={styles.entry}
                          accessibilityRole="button">
                          <ItemIcon item={i} size={12} />
                          <ThemedText type="small" numberOfLines={1} style={styles.entryText}>
                            {entryText(i, day)}
                          </ThemedText>
                        </Pressable>
                      ))
                    ) : (
                      <View style={styles.icons} pointerEvents="none">
                        {dayItems.slice(0, 3).map((i) => (
                          <ItemIcon key={i.id} item={i} size={11} />
                        ))}
                      </View>
                    )}
                    {dayItems.length > 3 ? (
                      <View pointerEvents="none">
                        <ThemedText type="small" themeColor="textSecondary" style={styles.more}>
                          +{dayItems.length - 3} more
                        </ThemedText>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ))}

      {selected ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            Day {tripDays.indexOf(selected) + 1}{' '}
            <ThemedText type="small" themeColor="textSecondary">
              {formatDay(selected)}
            </ThemedText>
          </ThemedText>
          {markerRows(markers.checkouts)}
          <View>
            {selectedItems.map((i) =>
              openId === i.id ? (
                <View key={i.id} nativeID="calendar-open-plan" style={styles.listOpen}>
                  {renderOpen(i, 'row')}
                </View>
              ) : (
                <CompactRow key={i.id} item={i} onPress={() => onOpen(i.id)} />
              ),
            )}
          </View>
          {markerRows(markers.nights)}
          {!selectedItems.length && !markers.checkouts.length && !markers.nights.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              Free day. Nothing planned yet.
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  weekRow: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12 },
  week: { borderTopWidth: 1 },
  cell: { flex: 1, paddingTop: 4, paddingBottom: 6, gap: 3, overflow: 'hidden' },
  dayNum: { fontSize: 13, lineHeight: 18, paddingHorizontal: 6 },
  bar: { height: 20, justifyContent: 'center', paddingHorizontal: 6 },
  barStart: { marginLeft: 3, borderTopLeftRadius: 6, borderBottomLeftRadius: 6 },
  barMid: { marginLeft: 0 },
  barEnd: { marginRight: 3, borderTopRightRadius: 6, borderBottomRightRadius: 6 },
  barMidRight: { marginRight: 0 },
  barText: { color: Accent, fontSize: 11, lineHeight: 14, fontWeight: '700' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  entryText: { flex: 1, fontSize: 11, lineHeight: 14 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, paddingHorizontal: 4 },
  listOpen: { marginVertical: Spacing.two },
  more: { fontSize: 10, lineHeight: 12, paddingHorizontal: 6 },
});
