import { Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { formatDay } from '@/lib/dates';
import { subtypeOf } from '@/lib/item-types';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

/** One line of detail under the item's title, e.g. "LAX 11:40 → Tokyo 15:25 (Sat, Apr 3)". */
export function describeItem(item: ItineraryItem): string {
  const d = item.details;
  const parts: string[] = [];
  if (item.category === 'travel') {
    if (d.airline || d.flightNumber) parts.push([d.airline, d.flightNumber].filter(Boolean).join(' '));
    const leg = [
      [d.from, item.time].filter(Boolean).join(' '),
      [d.to, d.endTime].filter(Boolean).join(' '),
    ].filter(Boolean);
    if (leg.length) parts.push(leg.join(' → '));
    if (d.endDay && d.endDay !== item.day) parts.push(`arrives ${formatDay(d.endDay)}`);
  } else {
    if (d.location) parts.push(d.location);
    if (item.time) parts.push(item.time);
    if (item.category === 'stay' && d.endDay) parts.push(`until ${formatDay(d.endDay)}`);
    else if (d.endDay && d.endDay !== item.day) parts.push(`to ${formatDay(d.endDay)}`);
  }
  return parts.join(' · ');
}

export function ItemRow({ item, onEdit, onDelete }: { item: ItineraryItem; onEdit?: () => void; onDelete?: () => void }) {
  const sub = subtypeOf(item.category, item.subtype);
  const line = describeItem(item);
  return (
    <View style={styles.row}>
      <ThemedText style={styles.icon}>{sub.icon}</ThemedText>
      <View style={styles.text}>
        <ThemedText type="smallBold">{item.title}</ThemedText>
        {line ? (
          <ThemedText type="small" themeColor="textSecondary">
            {line}
          </ThemedText>
        ) : null}
        {item.details.confirmation ? (
          <ThemedText type="small" themeColor="textSecondary">
            Confirmation {item.details.confirmation}
          </ThemedText>
        ) : null}
        {item.details.notes ? <ThemedText type="small">{item.details.notes}</ThemedText> : null}
      </View>
      {onEdit && (
        <Pressable onPress={onEdit} accessibilityLabel={`Edit ${item.title}`}>
          <ThemedText type="small" themeColor="textSecondary">
            Edit
          </ThemedText>
        </Pressable>
      )}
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
  row: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', paddingVertical: Spacing.one },
  icon: { fontSize: 20, lineHeight: 24 },
  text: { flex: 1 },
});
