import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { subtypeOf } from '@/lib/item-types';
import type { ItineraryItem } from '@/lib/types';

import { ThemedText } from './themed-text';

/** The time line on a card, e.g. "11:40 → 15:25" or "Check in Sat, Apr 3". */
function timeLine(item: ItineraryItem): string {
  if (item.category === 'travel') return [item.time, item.details.endTime].filter(Boolean).join(' → ');
  if (item.category === 'stay' && item.day) {
    return `${formatDay(item.day)}${item.details.endDay ? ` to ${formatDay(item.details.endDay)}` : ''}`;
  }
  return item.time ?? '';
}

/** The place line on a card: the route for travel, otherwise the location. */
function placeLine(item: ItineraryItem): string {
  const d = item.details;
  if (item.category === 'travel') {
    return [[d.airline, d.flightNumber].filter(Boolean).join(' '), [d.from, d.to].filter(Boolean).join(' → ')]
      .filter(Boolean)
      .join(' · ');
  }
  return d.location ?? '';
}

/** One itinerary item as a card: icon circle, title, place, time, optional photo. */
export function ItemRow({ item, onEdit, onDelete }: { item: ItineraryItem; onEdit?: () => void; onDelete?: () => void }) {
  const theme = useTheme();
  const sub = subtypeOf(item.category, item.subtype);
  const place = placeLine(item);
  const time = timeLine(item);
  const photo = item.details.photoUrl;
  return (
    <View style={[styles.card, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
      <View style={styles.main}>
        <View style={styles.iconCircle}>
          <ThemedText style={styles.icon}>{sub.icon}</ThemedText>
        </View>
        <View style={styles.text}>
          <ThemedText type="smallBold" style={styles.title}>
            {item.title}
          </ThemedText>
          {place ? (
            <ThemedText type="small" themeColor="textSecondary">
              {place}
            </ThemedText>
          ) : null}
          {time ? (
            <ThemedText type="small" themeColor="textSecondary">
              🕘 {time}
            </ThemedText>
          ) : null}
          <View style={styles.tags}>
            {!item.day && <Tag label="Idea" />}
            {item.details.endDay && item.category !== 'stay' && item.details.endDay !== item.day && (
              <Tag label={`${item.category === 'travel' ? 'Arrives' : 'Until'} ${formatDay(item.details.endDay)}`} />
            )}
          </View>
          {item.details.confirmation ? (
            <ThemedText type="small" themeColor="textSecondary">
              Confirmation {item.details.confirmation}
            </ThemedText>
          ) : null}
          {item.details.notes ? <ThemedText type="small">{item.details.notes}</ThemedText> : null}
        </View>
        {photo ? <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" transition={150} /> : null}
      </View>
      {(onEdit || onDelete) && (
        <View style={styles.actions}>
          {onEdit && (
            <Pressable onPress={onEdit} accessibilityLabel={`Edit ${item.title}`} hitSlop={8}>
              <ThemedText type="small" themeColor="textSecondary">
                Edit
              </ThemedText>
            </Pressable>
          )}
          {onDelete && (
            <Pressable onPress={onDelete} accessibilityLabel={`Remove ${item.title}`} hitSlop={8}>
              <ThemedText type="small" themeColor="textSecondary">
                Remove
              </ThemedText>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <View style={styles.tag}>
      <ThemedText type="small" style={styles.tagText}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  main: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: AccentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: 22, lineHeight: 28 },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 16, lineHeight: 22 },
  photo: { width: 84, height: 84, borderRadius: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  tag: { backgroundColor: AccentTint, borderRadius: 6, paddingHorizontal: Spacing.two, paddingVertical: 1, marginTop: 2 },
  tagText: { color: Accent, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.three },
});
