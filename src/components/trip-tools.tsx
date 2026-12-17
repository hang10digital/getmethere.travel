import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatRange } from '@/lib/dates';
import { canNativeShare, copyText, nativeShare, siteUrl } from '@/lib/share';
import { icsFileName, tripIcs } from '@/lib/trip-calendar';
import { kmlFileName, MAX_VENUES, tripKml } from '@/lib/trip-kml';
import type { ItineraryItem, Trip } from '@/lib/types';

import { CalendarFeedSheet } from './calendar-feed-sheet';
import { ItemSheet } from './itinerary-views';
import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { SideCard } from './trip-overview';
import { TripCover } from './trip-cover';
import { Button } from './ui';

/** One quiet action in the Trip tools list: grey line icon and grey words, like "Print or save as PDF". */
export function ToolLink({ icon, label, onPress, hint, badge }: { icon: LineIconName; label: string; onPress: () => void; hint?: string; badge?: number }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} to look at` : label}
      accessibilityHint={hint}
      style={styles.link}>
      <LineIcon name={icon} color={theme.textSecondary} size={16} />
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      {badge ? (
        <View style={styles.badge}>
          <ThemedText type="small" style={styles.badgeText}>
            {badge}
          </ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * The trip's small utilities, kept together and out of the way: print (passed in), share, add to calendar
 * and make a copy. Share follows the trip's privacy: public and unlisted trips get the link, the phone's
 * share sheet and quick social links; a private trip's link only opens for people on it, and its owner is
 * pointed to the sharing settings instead.
 */
export function TripTools({
  trip,
  items,
  planner,
  isOwner,
  compact,
  print,
  albumUrl,
  onManageSharing,
  onDuplicate,
  onCheck,
  checkCount,
  onPolls,
  pollCount,
  voteCount,
  onShareSocial,
  me,
  onDates,
  onPacking,
  extra,
}: {
  trip: Trip;
  items: ItineraryItem[];
  /** Planners get booking codes in the calendar file and can duplicate the trip. */
  planner: boolean;
  isOwner: boolean;
  /** Phones: the tools sit in a wrapping row instead of a list. */
  compact?: boolean;
  /** The Print or save as PDF link (PrintTrip). */
  print: ReactNode;
  /** The saved shared photo album link (people on the trip only); shows a Trip photos row. */
  albumUrl?: string | null;
  /** Opens who's going / sharing settings (owner of a private trip). */
  onManageSharing?: () => void;
  onDuplicate?: () => void;
  /** Check my trip: runs the trip check on demand (planners). */
  onCheck?: () => void;
  /** Trip check issues still open, shown as a small amber count beside Check my trip. */
  checkCount?: number;
  /** Open polls (options nobody has picked from yet): opens them all in one sheet. */
  onPolls?: () => void;
  pollCount?: number;
  /** Polls you haven't voted on: the badge beside "Needs your vote". */
  voteCount?: number;
  /** Opens Share on social (route video, carousel, story cards). */
  onShareSocial?: () => void;
  /** The signed-in person (their own live calendar link). */
  me?: string;
  /** When can everyone go: opens the date grid (group trips). */
  onDates?: () => void;
  /** Opens the packing lists. */
  onPacking?: () => void;
  /** More rows at the end (phones: the local money line). */
  extra?: ReactNode;
}) {
  const [sharing, setSharing] = useState(false);
  const [feeding, setFeeding] = useState(false);
  const [kml, setKml] = useState<string | null>(null);
  const dated = items.some((i) => i.day);
  const url = siteUrl(`/trips/${trip.id}`);

  const addToCalendar = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const ics = tripIcs(trip, items, { url, bookings: planner });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = icsFileName(trip);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  };

  // Google My Maps / Earth file: every plan as a pin, grouped by day, plus the route. Places are looked up first.
  const exportKml = async () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || kml) return;
    setKml('Finding places…');
    try {
      const text = await tripKml(trip, items, (done, total) => setKml(`Finding places ${done} of ${total}…`));
      const href = URL.createObjectURL(new Blob([text], { type: 'application/vnd.google-earth.kml+xml' }));
      const a = document.createElement('a');
      a.href = href;
      a.download = kmlFileName(trip);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 2000);
    } finally {
      setKml(null);
    }
  };

  const tools = (
    <>
      {onCheck ? <ToolLink icon="clipboardCheck" label="Check my trip" hint="Looks for missing nights, gaps and clashes" onPress={onCheck} badge={checkCount} /> : null}
      {onPolls ? (
        <ToolLink
          icon="sliders"
          label={voteCount ? 'Needs your vote' : `Open polls (${pollCount ?? 0})`}
          hint="Every choice the group hasn't made yet"
          onPress={onPolls}
          badge={voteCount || undefined}
        />
      ) : null}
      {onDates ? <ToolLink icon="calendar" label="When can everyone go?" hint="Everyone picks the days they’re free" onPress={onDates} /> : null}
      {onPacking ? <ToolLink icon="luggage" label="Packing list" hint="A shared list and one for each person" onPress={onPacking} /> : null}
      {print}
      {albumUrl ? <ToolLink icon="image" label="Trip photos" hint="Opens the shared photo album" onPress={() => Linking.openURL(albumUrl)} /> : null}
      <ToolLink icon="share" label="Share trip" onPress={() => setSharing(true)} />
      {onShareSocial && Platform.OS === 'web' ? (
        <ToolLink icon="image" label="Share as image or video" hint="Route video, photo reel, Instagram carousel and story cards" onPress={onShareSocial} />
      ) : null}
      {dated && me ? (
        <ToolLink icon="calendarPlus" label="Live calendar" hint="Subscribe in Google, Apple or Outlook Calendar so changes show up by themselves" onPress={() => setFeeding(true)} />
      ) : dated && Platform.OS === 'web' ? (
        <ToolLink icon="calendarPlus" label="Add to calendar" hint="Downloads a calendar file with every plan" onPress={addToCalendar} />
      ) : null}
      {dated && Platform.OS === 'web' ? (
        <ToolLink icon="pin" label={kml ?? 'Export to Google Maps'} hint={`Downloads a KML file for Google My Maps. Looks up the first ${MAX_VENUES} places`} onPress={exportKml} />
      ) : null}
      {planner && onDuplicate ? <ToolLink icon="copyPlus" label="Duplicate trip" hint="Makes a private copy you can change" onPress={onDuplicate} /> : null}
      {extra}
    </>
  );

  return (
    <>
      {compact ? (
        <View style={styles.row}>{tools}</View>
      ) : (
        <SideCard id="tools" title="Trip tools">
          {tools}
        </SideCard>
      )}
      {feeding && me ? <CalendarFeedSheet tripId={trip.id} me={me} onDownload={addToCalendar} onClose={() => setFeeding(false)} /> : null}
      {sharing ? (
        <ShareTripSheet
          trip={trip}
          url={url}
          isOwner={isOwner}
          onClose={() => setSharing(false)}
          onShareSocial={
            onShareSocial && Platform.OS === 'web'
              ? () => {
                  setSharing(false);
                  onShareSocial();
                }
              : undefined
          }
          onManageSharing={
            onManageSharing
              ? () => {
                  setSharing(false);
                  onManageSharing();
                }
              : undefined
          }
        />
      ) : null}
    </>
  );
}

/** Share a trip: a preview of how it looks, the link to copy or send, and quick links for social apps. */
/** Share this trip: link, copy, native share, social links and Share as image or video. Also opened from the trip cover. */
export function ShareTripSheet({
  trip,
  url,
  isOwner,
  onClose,
  onManageSharing,
  onShareSocial,
}: {
  trip: Trip;
  url: string;
  isOwner: boolean;
  onClose: () => void;
  onShareSocial?: () => void;
  onManageSharing?: () => void;
}) {
  const theme = useTheme();
  const [copied, setCopied] = useState<boolean | null>(null);
  const open = trip.visibility !== 'private';
  const message = open ? `${trip.title} on getmethere.travel` : `Our trip plan: ${trip.title}`;
  const copy = async () => {
    const ok = await copyText(url);
    setCopied(ok);
    setTimeout(() => setCopied(null), 2000);
  };
  const social: { label: string; href: string }[] = open
    ? [
        { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${message} ${url}`)}` },
        { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
        { label: 'X', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(url)}` },
        { label: 'Email', href: `mailto:?subject=${encodeURIComponent(trip.title)}&body=${encodeURIComponent(`${message}\n${url}`)}` },
      ]
    : [];
  const who =
    trip.visibility === 'public'
      ? 'Public: anyone with the link can see it, and links show a preview with the cover photo.'
      : trip.visibility === 'unlisted'
        ? 'Unlisted: anyone with the link can see it, but it isn’t shown on Explore.'
        : 'Private: this link only opens for people on the trip.';

  return (
    <ItemSheet onClose={onClose}>
      <View style={[styles.card, { backgroundColor: theme.background }]}>
        <View style={styles.head}>
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            Share this trip
          </ThemedText>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
            <LineIcon name="x" color={theme.textSecondary} size={18} />
          </Pressable>
        </View>

        <View style={[styles.preview, { borderColor: theme.backgroundSelected }]}>
          <TripCover trip={trip} height={150} style={{ borderRadius: 0 }} />
          <View style={{ padding: Spacing.three, gap: 2 }}>
            <ThemedText type="smallBold">{trip.title}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {[trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : '', url.replace(/^https?:\/\//, '')].filter(Boolean).join(' · ')}
            </ThemedText>
          </View>
        </View>

        <View style={styles.who}>
          <LineIcon name={open ? 'globe' : 'lock'} color={theme.textSecondary} size={15} />
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
            {who}
            {isOwner && onManageSharing ? ' ' : ''}
            {isOwner && onManageSharing ? (
              <ThemedText type="small" onPress={onManageSharing} style={{ textDecorationLine: 'underline' }} themeColor="textSecondary">
                Change who can see it
              </ThemedText>
            ) : null}
          </ThemedText>
        </View>

        <View style={styles.actions}>
          <Button label={copied ? 'Copied!' : 'Copy link'} onPress={copy} />
          {canNativeShare() ? <Button label="Share…" variant="secondary" onPress={() => nativeShare(trip.title, message, url)} /> : null}
        </View>
        {onShareSocial ? (
          <Pressable onPress={onShareSocial} accessibilityRole="button" style={[styles.social2, { borderColor: theme.backgroundSelected }]}>
            <LineIcon name="image" color={theme.text} size={18} />
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold">Share as image or video</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                A route video or photo reel for Reels and TikTok, an Instagram carousel, and story cards.
              </ThemedText>
            </View>
            <LineIcon name="chevronRight" color={theme.textSecondary} size={16} />
          </Pressable>
        ) : null}
        {copied === false ? (
          <ThemedText type="small" themeColor="textSecondary" selectable>
            Couldn’t copy. Here’s the link: {url}
          </ThemedText>
        ) : null}

        {social.length ? (
          <View style={styles.social}>
            {social.map((s) => (
              <Pressable key={s.label} onPress={() => Linking.openURL(s.href)} hitSlop={6} accessibilityRole="link">
                <ThemedText type="small" themeColor="textSecondary" style={{ fontWeight: '600' }}>
                  {s.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </ItemSheet>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: 18, padding: Spacing.three, gap: Spacing.two },
  heading: { fontSize: 11, lineHeight: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  badge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: '#E9B949', alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: '#3D2E00' },
  link: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start', paddingVertical: Spacing.one },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.one },
  card: { gap: Spacing.three, borderRadius: 20, padding: Spacing.four, width: '100%', maxWidth: 480, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  preview: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  who: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  social2: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, padding: Spacing.three },
  social: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.two },
});
