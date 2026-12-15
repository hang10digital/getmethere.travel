import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, daysUntil, formatDay } from '@/lib/dates';
import { spanMarkers } from '@/lib/essentials';
import { itemTime } from '@/lib/item-types';
import type { ItineraryItem, Trip } from '@/lib/types';

import { SpanMarkerRow } from './itinerary-views';
import { ThemedText } from './themed-text';

/** Today's date as YYYY-MM-DD in the viewer's own time zone. */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** True while the trip is happening, so the trip page can open straight to Today. */
export function isTripOngoing(trip: Trip): boolean {
  const today = localToday();
  return !!trip.startDate && !!trip.endDate && trip.startDate <= today && today <= trip.endDate;
}

/**
 * One day at a time, built for using on the trip: the day's plan with every detail open,
 * what's next, and where you're sleeping tonight. Opens on today when the trip is under way.
 */
export function TodayView({
  trip,
  items,
  renderItem,
  onOpen,
  today: tripToday,
}: {
  /** On the trip: today in the trip's own time zone. */
  today?: string;
  trip: Trip;
  items: ItineraryItem[];
  renderItem: (item: ItineraryItem, opts: { open: boolean; badge?: string }) => React.ReactNode;
  /** Opens an item's full details, e.g. from a check-out line. */
  onOpen: (item: ItineraryItem) => void;
}) {
  const theme = useTheme();
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const today = tripToday ?? localToday();
  const startIndex = Math.max(0, days.indexOf(today) >= 0 ? days.indexOf(today) : today > (trip.endDate ?? '') ? days.length - 1 : 0);
  const [index, setIndex] = useState(startIndex);

  if (days.length === 0) {
    return <ThemedText themeColor="textSecondary">Add something with a date and your day-by-day plan shows up here.</ThemedText>;
  }

  const day = days[Math.min(index, days.length - 1)];
  const dayItems = items.filter((i) => i.day === day).sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
  const tonight = items.find(
    (i) => i.category === 'stay' && i.day && i.day <= day && (i.details.endDay ? day < i.details.endDay : i.day === day),
  );
  const { morning: checkouts, evening: nights } = spanMarkers(items, day);
  const tonightNight = nights.find((m) => m.item.id === tonight?.id);
  const isToday = day === today;
  const nowTime = new Date().toTimeString().slice(0, 5);
  const next = isToday ? dayItems.find((i) => i.time && i.time >= nowTime) : undefined;

  let banner = '';
  if (today < days[0]) {
    const n = daysUntil(days[0]) ?? 0;
    banner = `Your trip starts in ${n} ${n === 1 ? 'day' : 'days'}. Here's day 1.`;
  } else if (today > days[days.length - 1]) banner = 'This trip is over. Hope it was a good one!';

  return (
    <View style={{ gap: Spacing.three }}>
      {banner ? (
        <ThemedText type="small" themeColor="textSecondary">
          {banner}
        </ThemedText>
      ) : null}

      {!isToday && days.includes(today) ? (
        <Pressable onPress={() => setIndex(days.indexOf(today))} hitSlop={8} accessibilityRole="button" style={{ alignSelf: 'center' }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            Back to today
          </ThemedText>
        </Pressable>
      ) : null}
      <View style={[styles.stepper, { backgroundColor: theme.backgroundElement }]}>
        <Pressable
          onPress={() => setIndex(Math.max(0, index - 1))}
          disabled={index === 0}
          hitSlop={10}
          accessibilityLabel="Previous day"
          style={{ opacity: index === 0 ? 0.3 : 1 }}>
          <ThemedText style={styles.arrow}>‹</ThemedText>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <ThemedText type="smallBold" style={{ fontSize: 18 }}>
            {isToday ? 'Today' : `Day ${index + 1}`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {isToday ? `Day ${index + 1} · ` : ''}
            {formatDay(day)}
          </ThemedText>
        </View>
        <Pressable
          onPress={() => setIndex(Math.min(days.length - 1, index + 1))}
          disabled={index === days.length - 1}
          hitSlop={10}
          accessibilityLabel="Next day"
          style={{ opacity: index === days.length - 1 ? 0.3 : 1 }}>
          <ThemedText style={styles.arrow}>›</ThemedText>
        </Pressable>
      </View>

      {checkouts.map((m) => (
        <SpanMarkerRow key={m.item.id} marker={m} onPress={() => onOpen(m.item)} />
      ))}

      {dayItems.length === 0 && checkouts.length === 0 ? (
        <ThemedText themeColor="textSecondary">Nothing planned. A free day!</ThemedText>
      ) : (
        dayItems.map((i) => renderItem(i, { open: false, badge: next?.id === i.id ? 'Next up' : undefined }))
      )}

      {/* On the trip, today's card at the top already says where you sleep tonight. */}
      {tonight && !dayItems.some((i) => i.id === tonight.id) && !(isToday && isTripOngoing(trip)) ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            🌙 Sleeping tonight{tonightNight?.kind === 'night' ? ` · night ${tonightNight.night} of ${tonightNight.total}` : ''}
          </ThemedText>
          {renderItem(tonight, { open: false })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
  arrow: { fontSize: 32, lineHeight: 36, color: Accent },
});
