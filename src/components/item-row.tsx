import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { formatDay, timeOf } from '@/lib/dates';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

const ICONS = { flight: '✈️', hotel: '🛏️', transport: '🚆', activity: '📍' } as const;

export function describeItem(item: ItineraryItem): string {
  const d = item.details;
  switch (d.kind) {
    case 'flight':
      return `${d.airline} ${d.flightNumber} · ${d.from} ${timeOf(d.departAt)} → ${d.to} ${timeOf(d.arriveAt)}${
        d.arriveAt.slice(0, 10) !== d.departAt.slice(0, 10) ? ` (${formatDay(d.arriveAt)})` : ''
      }`;
    case 'hotel':
      return `${d.name} · ${formatDay(d.checkIn)} to ${formatDay(d.checkOut)}`;
    case 'transport':
      return `${d.mode[0].toUpperCase()}${d.mode.slice(1)} · ${d.from} → ${d.to} · ${timeOf(d.departAt)}`;
    case 'activity':
      return `${d.place}${d.startsAt ? ` · ${d.startsAt}` : ''}`;
  }
}

/** Sort key so items within a day appear in time order. */
export function itemTime(item: ItineraryItem): string {
  const d = item.details;
  if (d.kind === 'flight' || d.kind === 'transport') return timeOf(d.departAt);
  if (d.kind === 'activity') return d.startsAt ?? '99:99';
  return '15:00'; // hotel check-in
}

export function ItemRow({ item, onDelete }: { item: ItineraryItem; onDelete?: () => void }) {
  const d = item.details;
  return (
    <View style={styles.row}>
      <ThemedText style={styles.icon}>{ICONS[d.kind]}</ThemedText>
      <View style={styles.text}>
        <ThemedText type="smallBold">{item.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {describeItem(item)}
        </ThemedText>
        {'confirmation' in d && d.confirmation ? (
          <ThemedText type="small" themeColor="textSecondary">
            Confirmation {d.confirmation}
          </ThemedText>
        ) : null}
        {d.kind === 'activity' && d.notes ? <ThemedText type="small">{d.notes}</ThemedText> : null}
      </View>
      {onDelete && (
        <Pressable onPress={onDelete} accessibilityLabel={`Remove ${item.title}`}>
          <ThemedText type="small" themeColor="textSecondary">
            Remove
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start', paddingVertical: Spacing.one },
  icon: { fontSize: 20, lineHeight: 24 },
  text: { flex: 1 },
});
