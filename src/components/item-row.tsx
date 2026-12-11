import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useScheme } from '@/lib/color-scheme';
import { daysBetween, formatDay } from '@/lib/dates';
import { costLabel, type ItemCost } from '@/lib/budget';
import { itemFacts, itemWhen } from '@/lib/essentials';
import { journey, type Journey } from '@/lib/flight-times';
import { subtypeOf } from '@/lib/item-types';
import { useItemPhoto } from '@/lib/place-photos';
import { selectUser, useStore } from '@/lib/store';
import type { Attachment } from '@/lib/attachments';
import type { ItineraryItem } from '@/lib/types';

import { ExploreLinks } from './explore-links';
import { FlightNote, FlightRoute, FlightTimeline } from './flight-card';
import { FlightLounges } from './flight-lounges';
import { ItemAttachments } from './item-attachments';
import { ItemIcon } from './item-icon';
import { hasPlacePage, itemPlaceHref } from './place-card';

import { WhoFaces } from './who-faces';
import { ThemedText } from './themed-text';
import { formatTime } from '@/lib/prefs';

/** Label/value rows for the expanded card. Empty values are left out. */
function detailRows(item: ItineraryItem, flight: boolean, cost?: ItemCost): [string, string][] {
  const d = item.details;
  const when = (day?: string | null, time?: string | null) =>
    [day ? formatDay(day) : '', formatTime(time)].filter(Boolean).join(' at ');
  const rows: [string, string | undefined][] = [];
  if (flight) {
    // The timeline above shows the route, times and flight numbers.
  } else if (item.category === 'travel') {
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
      ['Ends', multiDay ? when(d.endDay, d.endTime) : formatTime(d.endTime)],
    );
  }
  rows.push(['Confirmation #', d.confirmation]);
  if (cost) rows.push(['Price', costLabel(cost)]);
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
  cost,
  comments = 0,
  onComment,
}: {
  item: ItineraryItem;
  /** Trip chat messages about this plan, and opening the chat about it (people on the trip only). */
  comments?: number;
  onComment?: () => void;
  /** The item's price. Only passed for the trip's planners. */
  cost?: ItemCost;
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
  const j = item.category === 'travel' && item.subtype === 'flight' ? journey(item) : null;
  const { width } = useWindowDimensions();
  // Flights give their width to the route; the destination photo shows once the card is open.
  const showThumb = !!photo && !open && (!j || width >= 640);

  return (
    <View style={[styles.card, { backgroundColor: theme.background, borderColor: open ? Accent : theme.backgroundSelected }]}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${item.title}, ${open ? 'hide' : 'show'} details`}
        style={styles.main}>
        {j ? null : (
          <View style={[styles.iconCircle, { backgroundColor: scheme === 'dark' ? '#12352F' : AccentTint }]}>
            <ItemIcon item={item} size={22} />
          </View>
        )}
        <View style={styles.text}>
          {badge ? (
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700', textTransform: 'uppercase', fontSize: 11, letterSpacing: 0.6 }}>
              {badge}
            </ThemedText>
          ) : null}
          {j ? (
            // Flights give the whole width to the route: the airline's logo sits on the label line.
            <View style={styles.flightHead}>
              <ItemIcon item={item} size={14} />
              <ThemedText type="small" themeColor="textSecondary" style={[styles.typeLabel, { flex: 1 }]} numberOfLines={1}>
                {flightLabel(j)}
              </ThemedText>
            </View>
          ) : item.category === 'travel' ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.typeLabel} numberOfLines={1}>
              {sub.label}
            </ThemedText>
          ) : null}
          {!j || customTitle(item.title, j) ? (
            <ThemedText type="smallBold" style={styles.title}>
              {item.title}
            </ThemedText>
          ) : null}
          {j ? (
            <View style={styles.flight}>
              <FlightRoute j={j} />
              <FlightNote j={j} />
            </View>
          ) : null}
          {j ? null : place ? (
            <ThemedText type="small" themeColor="textSecondary">
              {place}
            </ThemedText>
          ) : null}
          {time && !j ? (
            <ThemedText type="small" themeColor="textSecondary">
              🕘 {time}
            </ThemedText>
          ) : null}
          <WhoFaces item={item} />
          <View style={styles.tags}>
            {!item.day && <Tag label="Idea" />}
            {cost ? <Tag label={costLabel(cost)} quiet /> : null}
            {!open && (d.notes || d.confirmation) ? <Tag label={d.confirmation ? 'Booked' : 'Notes'} /> : null}
            {!open && comments ? <Tag label={`💬 ${comments}`} quiet /> : null}
            {!open && attachments?.length ? (
              <Tag label={`🎫 ${attachments.length === 1 ? 'Ticket' : `${attachments.length} files`}`} />
            ) : null}
          </View>
        </View>
        {showThumb ? <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" transition={150} /> : null}
        <ThemedText type="small" themeColor="textSecondary" style={styles.chevron}>
          {open ? '▴' : '▾'}
        </ThemedText>
      </Pressable>

      {open && (
        <View style={[styles.details, { borderColor: theme.backgroundSelected }]}>
          {photo && hasPlacePage(item) ? (
            <Link href={itemPlaceHref(item)} asChild>
              <Pressable accessibilityLabel={`About ${item.title}`}>
                <Image source={{ uri: photo }} style={styles.bigPhoto} contentFit="cover" transition={150} />
              </Pressable>
            </Link>
          ) : photo ? (
            <Image source={{ uri: photo }} style={styles.bigPhoto} contentFit="cover" transition={150} />
          ) : null}
          {found?.auto ? (
            <Pressable onPress={() => Linking.openURL(found.auto!.link)} hitSlop={6} style={{ marginTop: -Spacing.one }}>
              <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 11 }}>
                Photo from {found.auto.credit}
              </ThemedText>
            </Pressable>
          ) : null}
          {j ? (
            <View style={[styles.timeline, { backgroundColor: theme.backgroundElement }]}>
              <FlightTimeline j={j} />
            </View>
          ) : null}
          {detailRows(item, !!j, cost).map(([label, value]) => (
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
            {onComment && (
              <Pressable onPress={onComment} accessibilityLabel={`Comment on ${item.title}`} hitSlop={8}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  💬 {comments ? `${comments} ${comments === 1 ? 'comment' : 'comments'}` : 'Comment'}
                </ThemedText>
              </Pressable>
            )}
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

/** "Lufthansa LH467", or "LH467 + LH2034" for a connection. Upper-cased by the label style. */
function flightLabel(j: Journey): string {
  const s = j.segments;
  if (s.length > 1) {
    const numbers = s.map((x) => x.flightNumber).filter(Boolean);
    return ['Flight', numbers.length ? numbers.join(' + ') : ''].filter(Boolean).join(' · ');
  }
  const f = [s[0].airline, s[0].flightNumber].filter(Boolean).join(' ');
  return f ? `Flight · ${f}` : 'Flight';
}

/** True if a flight's name says more than its route ("Honeymoon flight"), so it's worth showing. */
function customTitle(title: string, j: Journey): boolean {
  const t = title.toLowerCase();
  const last = j.segments[j.segments.length - 1];
  const places = [last.to, last.toAirport?.city, last.toAirport?.code].filter(Boolean).map((p) => p!.toLowerCase());
  return !places.some((p) => t.includes(p));
}

function Tag({ label, quiet }: { label: string; quiet?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.tag, quiet && { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" style={[styles.tagText, quiet && { color: theme.text }]}>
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
  flightHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flight: { gap: 6, marginTop: 4, marginBottom: 2 },
  timeline: { borderRadius: 12, padding: Spacing.three },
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
