import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, daysUntil, formatDay } from '@/lib/dates';
import { itemWhen, spanMarkers, type SpanMarker } from '@/lib/essentials';
import { itemFacts } from '@/lib/item-facts';
import { itemTime } from '@/lib/item-types';
import { formatTime } from '@/lib/prefs';
import type { ItineraryItem } from '@/lib/types';

import { ItemIcon } from './item-icon';
import { ThemedText } from './themed-text';
import { localToday } from '@/lib/local-today';

const mapsUrl = (item: ItineraryItem) => {
  const d = item.details;
  // A saved street address is the exact spot.
  const q = item.category === 'travel' ? d.toAddress || d.to : d.address || [d.placeName ?? item.title, d.location].filter(Boolean).join(', ');
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
};

/**
 * The client link during the trip, built for a phone in one hand: one day at a time (today first), each
 * plan as a big time + title + where, with its booking number to show at the desk and a Directions link.
 * Where they sleep tonight, and the planner's number to call, sit at the bottom.
 */
export function ClientToday({
  trip,
  items,
  plannerName,
  contact,
}: {
  trip: { startDate: string | null; endDate: string | null };
  /** The plans that count (options settled), already without prices. */
  items: ItineraryItem[];
  plannerName: string;
  /** Ways to reach the planner, shown under the day. */
  contact?: { label: string; href: string }[];
}) {
  const theme = useTheme();
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const today = localToday();
  const start = days.indexOf(today) >= 0 ? days.indexOf(today) : today > (trip.endDate ?? '') ? days.length - 1 : 0;
  const [index, setIndex] = useState(Math.max(0, start));
  if (!days.length) return null;

  const day = days[Math.min(index, days.length - 1)];
  const list = items.filter((i) => i.day === day).sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
  const { morning, evening } = spanMarkers(items, day);
  const tonight =
    list.find((i) => i.category === 'stay') ?? evening.find((m): m is Extract<SpanMarker, { kind: 'night' }> => m.kind === 'night')?.item;
  const isToday = day === today;
  const now = new Date().toTimeString().slice(0, 5);
  const next = isToday ? list.find((i) => i.time && i.time >= now) : undefined;
  const before = today < days[0] ? daysUntil(days[0]) : null;

  return (
    <View style={{ gap: Spacing.three }}>
      {before ? (
        <ThemedText type="small" themeColor="textSecondary">
          Your trip starts in {before} {before === 1 ? 'day' : 'days'}. Here&apos;s day 1.
        </ThemedText>
      ) : null}
      <View style={[styles.stepper, { backgroundColor: theme.backgroundElement }]}>
        <Pressable onPress={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} hitSlop={12} accessibilityLabel="Previous day" style={{ opacity: index === 0 ? 0.3 : 1 }}>
          <ThemedText style={styles.arrow}>‹</ThemedText>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <ThemedText type="smallBold" style={{ fontSize: 20 }}>
            {isToday ? 'Today' : `Day ${index + 1}`}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {isToday ? `Day ${index + 1} of ${days.length} · ` : ''}
            {formatDay(day)}
          </ThemedText>
        </View>
        <Pressable
          onPress={() => setIndex(Math.min(days.length - 1, index + 1))}
          disabled={index === days.length - 1}
          hitSlop={12}
          accessibilityLabel="Next day"
          style={{ opacity: index === days.length - 1 ? 0.3 : 1 }}>
          <ThemedText style={styles.arrow}>›</ThemedText>
        </Pressable>
      </View>

      {morning.map((m) => (
        <ThemedText key={m.item.id} type="small" themeColor="textSecondary">
          {m.kind === 'checkout' ? `🧳 Check out of ${m.item.title}${m.item.details.endTime ? ` by ${formatTime(m.item.details.endTime)}` : ''}` : m.kind === 'arrive' ? `🛬 ${m.item.title} arrives` : `⏳ ${m.item.title} ends today`}
        </ThemedText>
      ))}

      {list.length === 0 ? (
        <ThemedText themeColor="textSecondary">Nothing planned. A free day to explore!</ThemedText>
      ) : (
        <View style={{ gap: Spacing.two }}>
          {list.map((i) => (
            <Stop key={i.id} item={i} next={next?.id === i.id} />
          ))}
        </View>
      )}

      {tonight && !list.some((i) => i.id === tonight.id) ? (
        <View style={[styles.tonight, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            🌙 Sleeping tonight
          </ThemedText>
          <Stop item={tonight} quiet />
        </View>
      ) : null}

      {contact?.length ? (
        <View style={[styles.help, { backgroundColor: AccentTint }]}>
          <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
            Need a hand? {plannerName} is a message away.
          </ThemedText>
          <View style={{ flexDirection: 'row', gap: Spacing.four, flexWrap: 'wrap' }}>
            {contact.map((c) => (
              <Pressable key={c.href} onPress={() => Linking.openURL(c.href)} hitSlop={8} accessibilityRole="link">
                <ThemedText type="small" style={{ color: '#0B5D52', fontWeight: '700', textDecorationLine: 'underline' }}>
                  {c.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** One plan on the day: time, title, the essentials, booking number and directions. */
function Stop({ item, next, quiet }: { item: ItineraryItem; next?: boolean; quiet?: boolean }) {
  const theme = useTheme();
  const when = itemWhen(item);
  const facts = itemFacts(item, { booked: false });
  const map = mapsUrl(item);
  const d = item.details;
  return (
    <View style={[styles.stop, !quiet && { backgroundColor: theme.backgroundElement }, next && { borderColor: Accent, borderWidth: 2 }]}>
      <View style={styles.stopHead}>
        <ItemIcon item={item} size={20} />
        <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
          {next ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '800', fontSize: 12 }}>
              NEXT UP
            </ThemedText>
          ) : null}
          {when ? (
            <ThemedText type="smallBold" style={{ fontSize: 15 }}>
              {when}
            </ThemedText>
          ) : null}
          <ThemedText type="subtitle" style={{ fontSize: 19, lineHeight: 24 }}>
            {item.title}
          </ThemedText>
          {facts.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              {facts.join(' · ')}
            </ThemedText>
          ) : null}
          {d.notes ? (
            <ThemedText type="small" style={{ marginTop: 2 }}>
              {d.notes}
            </ThemedText>
          ) : null}
        </View>
      </View>
      {d.confirmation || map ? (
        <View style={styles.stopFoot}>
          {d.confirmation ? (
            <View style={[styles.conf, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
                BOOKING
              </ThemedText>
              <ThemedText type="smallBold" selectable style={{ fontSize: 16, letterSpacing: 1, fontVariant: ['tabular-nums'] }}>
                {d.confirmation}
              </ThemedText>
            </View>
          ) : null}
          {map ? (
            <Pressable onPress={() => Linking.openURL(map)} hitSlop={8} accessibilityRole="link" style={[styles.directions, { borderColor: Accent }]}>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                Directions
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two },
  arrow: { fontSize: 34, lineHeight: 38, color: Accent },
  stop: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two, borderWidth: 2, borderColor: 'transparent' },
  stopHead: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  stopFoot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap', paddingLeft: 44 },
  conf: { borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.two, paddingVertical: 4 },
  directions: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6 },
  tonight: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.one },
  help: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
});
