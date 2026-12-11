import { Image } from 'expo-image';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useScheme } from '@/lib/color-scheme';
import { daysBetween, formatDay } from '@/lib/dates';
import { itemFacts, itemWhen } from '@/lib/essentials';
import { subtypeOf } from '@/lib/item-types';
import { useItemPhoto } from '@/lib/place-photos';
import { selectUser, useStore } from '@/lib/store';
import type { Attachment } from '@/lib/attachments';
import type { ItineraryItem } from '@/lib/types';

import { ExploreLinks } from './explore-links';
import { FlightLounges } from './flight-lounges';
import { ItemAttachments } from './item-attachments';
import { ItemIcon } from './item-icon';

import { ThemedText } from './themed-text';

/** Label/value rows for the expanded card. Empty values are left out. */
function detailRows(item: ItineraryItem): [string, string][] {
  const d = item.details;
  const when = (day?: string | null, time?: string | null) =>
    [day ? formatDay(day) : '', time ?? ''].filter(Boolean).join(' at ');
  const rows: [string, string | undefined][] = [];
  if (item.category === 'travel') {
    rows.push(['From', d.from], ['Departs', when(item.day, item.time)], ['To', d.to], ['Arrives', when(d.endDay ?? item.day, d.endTime)]);
    if (d.airline || d.flightNumber) rows.push(['Flight', [d.airline, d.flightNumber].filter(Boolean).join(' ')]);
  } else if (item.category === 'stay') {
    const nights = item.day && d.endDay ? daysBetween(item.day, d.endDay).length - 1 : 0;
    rows.push(
      ['Where', d.location],
      ['Check in', when(item.day, item.time)],
      ['Check out', d.endDay ? when(d.endDay, d.endTime) : ''],
      ['Nights', nights > 0 ? String(nights) : ''],
    );
  } else {
    const multiDay = !!d.endDay && d.endDay !== item.day;
    rows.push(
      ['Where', d.location],
      [multiDay || d.endTime ? 'Starts' : 'When', when(item.day, item.time)],
      ['Ends', multiDay ? when(d.endDay, d.endTime) : (d.endTime ?? '')],
    );
  }
  rows.push(['Confirmation #', d.confirmation]);
  return rows.filter((r): r is [string, string] => !!r[1]);
}

/** One itinerary item as a card: icon circle, title, place, time, optional photo. Tap it to see everything. */
export function ItemRow({
  item,
  onEdit,
  onDelete,
  defaultOpen = false,
  badge,
  attachments,
}: {
  item: ItineraryItem;
  /** The item's tickets and files. Only passed for the trip's planners; leave it out for everyone else. */
  attachments?: Attachment[];
  onEdit?: () => void;
  onDelete?: () => void;
  defaultOpen?: boolean;
  /** A highlighted label above the title, e.g. "Next up". */
  badge?: string;
}) {
  const theme = useTheme();
  const scheme = useScheme();
  const [open, setOpen] = useState(defaultOpen);
  const addedBy = useStore(selectUser(item.createdBy), item.createdBy);
  const sub = subtypeOf(item.category, item.subtype);
  const place = itemFacts(item, { booked: false }).join(' · ');
  const time = itemWhen(item);
  const d = item.details;
  const found = useItemPhoto(item);
  const photo = found?.url;
  const mapPlace = item.category === 'travel' ? d.to : d.location;
  const mapQuery = [item.category === 'travel' ? '' : item.title, mapPlace].filter(Boolean).join(', ');

  return (
    <View style={[styles.card, { backgroundColor: theme.background, borderColor: open ? Accent : theme.backgroundSelected }]}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${item.title}, ${open ? 'hide' : 'show'} details`}
        style={styles.main}>
        <View style={[styles.iconCircle, { backgroundColor: scheme === 'dark' ? '#12352F' : AccentTint }]}>
          <ItemIcon item={item} size={22} />
        </View>
        <View style={styles.text}>
          {badge ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700', textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.6 }}>
              {badge}
            </ThemedText>
          ) : null}
          {item.category === 'travel' ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.typeLabel}>
              {sub.label}
            </ThemedText>
          ) : null}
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
            {!open && (d.notes || d.confirmation) ? <Tag label={d.confirmation ? 'Booked' : 'Notes'} /> : null}
            {!open && attachments?.length ? (
              <Tag label={`🎫 ${attachments.length === 1 ? 'Ticket' : `${attachments.length} files`}`} />
            ) : null}
          </View>
        </View>
        {photo && !open ? <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" transition={150} /> : null}
        <ThemedText type="small" themeColor="textSecondary" style={styles.chevron}>
          {open ? '▴' : '▾'}
        </ThemedText>
      </Pressable>

      {open && (
        <View style={[styles.details, { borderColor: theme.backgroundSelected }]}>
          {photo ? <Image source={{ uri: photo }} style={styles.bigPhoto} contentFit="cover" transition={150} /> : null}
          {found?.auto ? (
            <Pressable onPress={() => Linking.openURL(found.auto!.link)} hitSlop={6} style={{ marginTop: -Spacing.one }}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
                Photo from {found.auto.credit}
              </ThemedText>
            </Pressable>
          ) : null}
          {detailRows(item).map(([label, value]) => (
            <View key={label} style={styles.detailRow}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.detailLabel}>
                {label}
              </ThemedText>
              <ThemedText type="small" style={styles.detailValue} selectable>
                {value}
              </ThemedText>
            </View>
          ))}
          {d.notes ? (
            <View style={[styles.notes, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" themeColor="textSecondary">
                Notes
              </ThemedText>
              <ThemedText type="small" selectable>
                {d.notes}
              </ThemedText>
            </View>
          ) : null}
          {attachments ? <ItemAttachments item={item} attachments={attachments} /> : null}
          <FlightLounges item={item} />
          <ExploreLinks item={item} />
          <View style={styles.actions}>
            {mapPlace ? (
              <Pressable
                onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`)}
                hitSlop={8}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  📍 Open in Maps
                </ThemedText>
              </Pressable>
            ) : null}
            <View style={{ flex: 1 }} />
            {addedBy ? (
              <ThemedText type="small" themeColor="textSecondary">
                Added by {addedBy.name}
              </ThemedText>
            ) : null}
            {onEdit && (
              <Pressable onPress={onEdit} accessibilityLabel={`Edit ${item.title}`} hitSlop={8}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Edit
                </ThemedText>
              </Pressable>
            )}
            {onDelete && (
              <Pressable onPress={onDelete} accessibilityLabel={`Remove ${item.title}`} hitSlop={8}>
                <ThemedText type="small" style={{ color: '#D93F3F' }}>
                  Remove
                </ThemedText>
              </Pressable>
            )}
          </View>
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
  typeLabel: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  photo: { width: 84, height: 84, borderRadius: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  tag: { backgroundColor: AccentTint, borderRadius: 6, paddingHorizontal: Spacing.two, paddingVertical: 1, marginTop: 2 },
  tagText: { color: Accent, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.one },
  chevron: { fontSize: 16, lineHeight: 22, paddingLeft: Spacing.one },
  details: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  bigPhoto: { width: '100%', height: 260, borderRadius: 12, marginBottom: Spacing.one },
  detailRow: { flexDirection: 'row', gap: Spacing.three },
  detailLabel: { width: 120 },
  detailValue: { flex: 1 },
  notes: { borderRadius: 10, padding: Spacing.three, gap: 2 },
});
