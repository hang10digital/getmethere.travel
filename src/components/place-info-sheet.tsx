import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { openPartner } from '@/lib/affiliate';
import { deletePlaceRating, loadPlace, savePlaceInfo, votePlace, type PlaceToRemember } from '@/lib/api';
import { cityKeyOf, placeId } from '@/lib/discover';
import { logPlaceEvent } from '@/lib/business';
import { categoryOf, subtypeOf } from '@/lib/item-types';
import { bookingFor, quickFacts } from '@/lib/place-facts';
import { usableAddress, usePlaceInfo, type StoredPlaceInfo } from '@/lib/place-info';
import { usePlanAddress } from '@/lib/plan-address';
import { itemPlaceName } from '@/lib/plan-kind';
import { goodLeadPhoto, stayFits, wikimediaUrl } from '@/lib/stored-place-photos';
import { standInFor } from '@/lib/stock-photos';
import { selectCurrentUser, selectPlaceReviews, selectPlaceRow, useStore } from '@/lib/store';
import { sightLabel } from '@/lib/thing-kinds';
import { isListedPlace } from '@/lib/travel-place';
import type { ItineraryItem } from '@/lib/types';

import { useThingStats } from './heart-button';
import { ItemSheet } from './item-sheet';
import { LineIcon, type LineIconName } from './line-icon';
import { itemPlaceHref, Photo } from './place-card';
import { VoteArrows } from './reviews';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * The ⓘ on an opened plan: a short look at the place itself (photo, what it is, where, votes, hours,
 * tickets or prices) without leaving the trip. Not the booking details, which the plan already shows.
 * Only for plans that are a real place (a hotel, a sight, a restaurant), never drives, flights or a town.
 *
 * Costs nothing per view: our own stored row, votes and photo, and free Wikipedia/OpenStreetMap facts
 * (read from the database once someone has looked them up). No Google calls.
 */
export function PlaceInfoSheet({
  item,
  photoUrl,
  onClose,
  embedded,
}: {
  item: ItineraryItem;
  photoUrl?: string;
  onClose: () => void;
  /** Drawn inside another sheet (Ask AI's quick look), which has its own frame, close and page link. */
  embedded?: boolean;
}) {
  const theme = useTheme();
  // Phones: the shared sheet is nearly edge to edge (for plans); this one gets a little breathing room.
  const phone = useWindowDimensions().width < 560;
  const d = item.details;
  const name = itemPlaceName(item) ?? item.title.trim();
  const town = d.location || undefined;
  const townName = town?.split(',')[0].trim();
  const category = item.category;
  const subtype = item.subtype ?? 'other';
  // The same key the place's own page uses.
  const placeKey = `${cityKeyOf(town) ?? 'anywhere'}/${placeId(name)}`;
  const user = useStore(selectCurrentUser);
  const row = useStore(selectPlaceRow(placeKey), placeKey);
  const reviews = useStore(selectPlaceReviews(placeKey), placeKey);
  const rowLoad = useLoad(() => loadPlace(placeKey), placeKey);
  const stats = useThingStats('place', placeKey);
  const listed = isListedPlace(placeKey, name);
  const toRemember: PlaceToRemember = { placeKey, name, category, subtype, location: town };
  // Free facts found now are kept, so the next look (here or on the page) reads them from the database.
  const saveInfo = (found: StoredPlaceInfo) => {
    if (listed) void savePlaceInfo(toRemember, found).catch(() => undefined);
  };
  const info = usePlaceInfo(
    row === undefined && rowLoad.loading ? '' : name,
    town,
    row?.googlePlaceId ?? d.googlePlaceId ?? null,
    undefined,
    (row?.info as StoredPlaceInfo | undefined) ?? null,
    saveInfo,
  );
  const osm = info.osm;
  const wiki = info.wiki;
  // The plan's own photo first (the one on the card), then the place's Wikipedia lead photo.
  const wikiUrl = wikimediaUrl(wiki?.photo);
  const wikiPhoto = wiki && wikiUrl && goodLeadPhoto({ source: wikiUrl }) && (category !== 'stay' || stayFits(name, townName, wiki.title)) ? wikiUrl : undefined;
  const photo = photoUrl ?? wikiPhoto;

  const type = subtypeOf(category, subtype);
  const typeLabel = (category === 'activity' ? sightLabel(name, subtype) : null) ?? (subtype === 'other' ? categoryOf(category).label : type.label);
  const kicker = [typeLabel, osm?.area, townName].filter(Boolean).join(' · ');
  const facts = quickFacts({ category, name, subtype, g: info.google, osm, place: null });
  const book = bookingFor({ name, town, category, subtype, placeKey });
  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  const trips = stats?.trips ?? 0;
  const saves = stats?.hearts ?? 0;
  // A real street address, not just the town again.
  // The same address the plan's Address row shows, so the two never disagree.
  const planAddress = usePlanAddress(item, true);
  const address = planAddress?.address ?? usableAddress(osm?.address, townName);
  const summary = wiki?.summary;

  const openFull = () => {
    onClose();
    router.push(itemPlaceHref(item));
  };

  const body = (
      <View style={{ gap: Spacing.three, padding: phone && !embedded ? Spacing.two : 0 }}>
        <View style={styles.photo}>
          <Photo id={placeKey} url={photo} icon={type.icon} height={220} alt={name} standIn={standInFor(category, subtype, name)} />
          {embedded ? null : (
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} style={styles.close}>
              <LineIcon name="x" color="#ffffff" size={16} />
            </Pressable>
          )}
        </View>

        <View style={{ gap: 4 }}>
          {kicker ? (
            <ThemedText type="small" themeColor="textSecondary" style={styles.kicker} numberOfLines={1}>
              {kicker}
            </ThemedText>
          ) : null}
          <ThemedText type="subtitle" style={styles.title} numberOfLines={2}>
            {name}
          </ThemedText>
        </View>

        <View style={styles.statsRow}>
          {listed ? (
            <VoteArrows
              votes={reviews}
              mine={mine}
              signedIn={!!user}
              onSave={(vote, note) => votePlace(toRemember, vote, note)}
              onRemove={() => deletePlaceRating(placeKey)}
            />
          ) : null}
          {saves > 0 ? <Stat icon="bookmark" text={`${saves} ${saves === 1 ? 'save' : 'saves'}`} /> : null}
          {trips > 0 ? <Stat icon="luggage" text={`In ${trips} ${trips === 1 ? 'trip' : 'trips'}`} /> : null}
        </View>

        {summary ? (
          <ThemedText type="small" style={styles.summary} numberOfLines={5}>
            {summary}
          </ThemedText>
        ) : info.loading ? (
          <ThemedText type="small" themeColor="textSecondary">
            Looking up {name}…
          </ThemedText>
        ) : null}

        {address || facts.length ? (
          <View style={[styles.facts, { borderColor: theme.backgroundSelected }]}>
            {address ? (
              <Fact
                icon="pin"
                label="Address"
                value={address}
                onPress={() =>
                  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, address].join(', '))}`)
                }
              />
            ) : null}
            {facts.map((f) => (
              <Fact key={f.label} icon={f.icon} label={f.label} value={f.value} strong={f.strong} />
            ))}
          </View>
        ) : null}

        <View style={styles.buttons}>
          {book ? (
            <Button
              label={`${book.button} ↗`}
              onPress={() => {
                logPlaceEvent(placeKey, 'booking_click');
                openPartner(book.url, 'trip');
              }}
            />
          ) : null}
          {embedded ? null : <Button label="Open full page" variant="tertiary" onPress={openFull} />}
        </View>
      </View>
  );
  if (embedded) return body;
  return (
    <ItemSheet onClose={onClose} panel={{ maxWidth: 560, backgroundColor: theme.background }}>
      {body}
    </ItemSheet>
  );
}

function Stat({ icon, text }: { icon: LineIconName; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.stat}>
      <LineIcon name={icon} color={theme.textSecondary} size={15} />
      <ThemedText type="small" themeColor="textSecondary">
        {text}
      </ThemedText>
    </View>
  );
}

function Fact({ icon, label, value, strong, onPress }: { icon: LineIconName; label: string; value: string; strong?: string; onPress?: () => void }) {
  const theme = useTheme();
  const body = (
    <View style={styles.fact}>
      <LineIcon name={icon} color={theme.textSecondary} size={16} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {label}
        </ThemedText>
        <ThemedText type="small" style={[strong ? { color: strong, fontWeight: '600' } : null, onPress ? { color: Accent } : null]}>
          {value}
        </ThemedText>
      </View>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="link">
      {body}
    </Pressable>
  ) : (
    body
  );
}

const styles = StyleSheet.create({
  photo: { borderRadius: 14, overflow: 'hidden', position: 'relative' },
  close: {
    position: 'absolute',
    top: Spacing.two,
    right: Spacing.two,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 12 },
  title: { fontSize: 22, lineHeight: 28 },
  statsRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summary: { lineHeight: 21 },
  facts: { borderTopWidth: 1, paddingTop: Spacing.two, gap: Spacing.two },
  fact: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
});
