import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useScheme } from '@/lib/color-scheme';
import { formatDay } from '@/lib/dates';
import { costLabel, type ItemCost } from '@/lib/budget';
import { itemFacts, itemWhen } from '@/lib/essentials';
import { journey, type Journey } from '@/lib/flight-times';
import { subtypeOf } from '@/lib/item-types';
import { useItemPhoto } from '@/lib/place-photos';
import { accessTo, airportByCode, loungeDetails, loungeOfItem, loungeRules, type Lounge } from '@/lib/lounges';
import { selectMyWallet, selectUser, useStore } from '@/lib/store';
import type { Attachment } from '@/lib/attachments';
import type { ItineraryItem } from '@/lib/types';

import { useInfoHref } from './explore-links';
import { BookLinks, itemBookLinks } from './book-links';
import { FlightNote, FlightRoute, FlightTimeline } from './flight-card';
import { FlightLounges } from './flight-lounges';
import { ItemAttachments, useAttach } from './item-attachments';
import { ItemIcon } from './item-icon';
import { LineIcon } from './line-icon';
import { hasPlacePage, itemPlaceHref } from './place-card';

import { WhoFaces } from './who-faces';
import { ThemedText } from './themed-text';
import { formatTime } from '@/lib/prefs';

/**
 * Label/value rows for the expanded card. Empty values are left out, and so is anything the card's
 * header already says (the place, the route, the number of nights).
 */
function detailRows(item: ItineraryItem, flight: boolean, cost?: ItemCost, extra: [string, string | undefined][] = []): [string, string][] {
  const d = item.details;
  const when = (day?: string | null, time?: string | null) =>
    [day ? formatDay(day) : '', formatTime(time)].filter(Boolean).join(' at ');
  const rows: [string, string | undefined][] = [...extra];
  if (flight) {
    // The timeline above shows the route, times and flight numbers.
  } else if (item.category === 'travel') {
    rows.push(['Departs', when(item.day, item.time)], ['Arrives', when(d.endDay ?? item.day, d.endTime)]);
  } else if (item.category === 'stay') {
    rows.push(['Check in', when(item.day, item.time)], ['Check out', d.endDay ? when(d.endDay, d.endTime) : '']);
  } else {
    const multiDay = !!d.endDay && d.endDay !== item.day;
    rows.push(
      [multiDay || d.endTime ? 'Starts' : 'When', when(item.day, item.time)],
      ['Ends', multiDay ? when(d.endDay, d.endTime) : formatTime(d.endTime)],
    );
  }
  rows.push(['Confirmation #', d.confirmation]);
  if (cost) rows.push(['Price', costLabel(cost)]);
  return rows.filter((r): r is [string, string] => !!r[1]);
}

/** "SAN · Terminal 2": where a lounge is, for the card's header. */
const loungePlace = (l: Lounge) => [l.airport, l.terminal].filter(Boolean).join(' · ');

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
  const wallet = useStore(selectMyWallet);
  const lounge = loungeOfItem(item);
  const place = lounge ? loungePlace(lounge) : itemFacts(item, { booked: false }).join(' · ');
  const loungeRows: [string, string | undefined][] = lounge
    ? [
        ['Airport', airportByCode(lounge.airport) ? `${airportByCode(lounge.airport)!.name} (${lounge.airport})` : lounge.airport],
        ['Hours', loungeDetails(lounge).hours],
        wallet && accessTo(lounge, wallet).yours
          ? ['You get in with', [accessTo(lounge, wallet).yours, accessTo(lounge, wallet).condition].filter(Boolean).join(', ')]
          : ['Who gets in', loungeRules(lounge).join(' · ')],
      ]
    : [];
  const infoHref = useInfoHref(item);
  const attach = useAttach(item);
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
          {/* The header already shows a nonstop flight's route and times; the timeline is for connections. */}
          {j && j.segments.length > 1 ? (
            <View style={[styles.timeline, { backgroundColor: theme.backgroundElement }]}>
              <FlightTimeline j={j} />
            </View>
          ) : null}
          {detailRows(item, !!j, cost, loungeRows).map(([label, value]) => (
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
          {attachments ? <ItemAttachments attachments={attachments} /> : null}
          <FlightLounges item={item} />
          <BookLinks links={itemBookLinks(item)} source="trip" />
          <View style={styles.actions}>
            {mapPlace ? (
              <IconButton
                icon="pin"
                label={`Open ${item.title} in Maps`}
                onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`)}
              />
            ) : null}
            {attachments ? (
              attach.busy ? (
                <ActivityIndicator size="small" color={theme.textSecondary} style={styles.iconButton} />
              ) : (
                <IconButton icon="clip" label="Add a ticket or booking (PDF or photo)" onPress={attach.add} />
              )
            ) : null}
            {infoHref ? <IconButton icon="info" label={`About ${item.title.trim()}`} onPress={() => router.push(infoHref)} /> : null}
            <View style={{ flex: 1 }} />
            {addedBy ? (
              <ThemedText type="small" themeColor="textSecondary">
                Added by {addedBy.name}
              </ThemedText>
            ) : null}
            {onComment && (
              <Pressable onPress={onComment} accessibilityLabel={`Comment on ${item.title}`} hitSlop={8} style={styles.comment}>
                <LineIcon name="chat" color={theme.textSecondary} size={15} />
                <ThemedText type="small" themeColor="textSecondary">
                  {comments ? comments : 'Comment'}
                </ThemedText>
              </Pressable>
            )}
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
          {attach.error ? (
            <ThemedText type="small" style={{ color: '#D93F3F' }}>
              {attach.error}
            </ThemedText>
          ) : null}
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

/** A quiet round icon button: map pin, paperclip, info. Its label is read out and shown as a tooltip on web. */
function IconButton({ icon, label, onPress }: { icon: 'pin' | 'clip' | 'info'; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
      title={label}
      hitSlop={6}
      style={({ pressed }) => [styles.iconButton, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <LineIcon name={icon} color={theme.textSecondary} size={16} />
    </Pressable>
  );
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
  card: { borderWidth: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, gap: Spacing.two },
  main: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start' },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
  photo: { width: 64, height: 64, borderRadius: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  tag: { backgroundColor: AccentTint, borderRadius: 6, paddingHorizontal: Spacing.two, paddingVertical: 1, marginTop: 2 },
  tagText: { color: Accent, fontSize: 12, lineHeight: 18, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.two, marginTop: Spacing.one },
  iconButton: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginRight: -Spacing.one },
  comment: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chevron: { fontSize: 16, lineHeight: 22, paddingLeft: Spacing.one },
  details: { borderTopWidth: 1, paddingTop: 12, gap: 6 },
  bigPhoto: { width: '100%', height: 260, borderRadius: 12, marginBottom: Spacing.one },
  detailRow: { flexDirection: 'row', gap: Spacing.three },
  detailLabel: { width: 112 },
  detailValue: { flex: 1 },
  notes: { borderRadius: 10, padding: Spacing.three, gap: 2 },
});
