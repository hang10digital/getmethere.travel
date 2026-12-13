import { Image } from 'expo-image';
import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { addItem, createTrip, PlanLimitError } from '@/lib/api';
import { adminCover, curatedCover } from '@/lib/city-photos';
import { usePlacePhoto } from '@/lib/place-photos';
import { usePlacePhotoFor, type PhotoSubject } from '@/lib/stored-place-photos';
import { selectCurrentUser, useStore, type NewItem } from '@/lib/store';

import type { Heartable } from '@/lib/hearts';
import type { TripSaveable } from '@/lib/trip-resources';

import { HeartButton } from './heart-button';
import { Photo, standInFor } from './place-card';
import { SaveToTrip } from './save-to-trip';
import { pickTripFor } from './trip-save';
import { ThemedText } from './themed-text';

/**
 * A deal, kept quiet: the photo with only a heart on it, then the name, where, one price line and one
 * line of facts, all below the photo so they're readable on any picture. Actions are small grey links.
 */
export function DealCard({
  id,
  photoOf,
  photoFallback,
  place,
  icon = '✈️',
  kicker,
  title,
  price,
  priceNote,
  off = 0,
  badge,
  facts,
  logo,
  extra,
  book,
  tripTitle,
  items,
  save,
  heart,
  href,
  more,
}: {
  id: string;
  /** What to find a photo of, e.g. "Lisbon" or "Park Hyatt Tokyo". */
  photoOf: string;
  /** A second place to try when the first has no photo, e.g. the hotel's city. */
  photoFallback?: string;
  /**
   * The place itself, when the card is about one (a hotel): its photo then comes the same way as on its
   * place page (an admin's pick, else Google's, else a strictly matched free one), and photoOf is unused.
   */
  place?: PhotoSubject;
  icon?: string;
  kicker: string;
  title: string;
  /** Left out when there's no real price to show. */
  price?: string;
  priceNote?: string;
  off?: number;
  badge?: string;
  /** One line each; nothing is cut short, so keep them brief. */
  facts?: string | (string | undefined)[];
  /** A small logo at the start of the first facts line, e.g. the airline's. */
  logo?: string;
  extra?: React.ReactNode;
  /** The booking link, shown first among the quiet actions: "See flights", "See prices". */
  book?: { label: string; onPress: () => void };
  tripTitle: string;
  items: NewItem[];
  /**
   * Save to a trip instead of Add to a trip: keeps the thing with a trip's saved resources rather than
   * putting it on its days (flight fares, whose prices change).
   */
  save?: TripSaveable;
  /** What the heart keeps, e.g. the hotel. No heart when left out. */
  heart?: Heartable;
  /** The thing's own page (e.g. the hotel's place page): the photo and name open it. */
  href?: Href;
  /** A quiet link after the actions, e.g. "More hotels in Lisbon". */
  more?: { href: Href; label: string };
}) {
  const user = useStore(selectCurrentUser);
  const first = usePlacePhoto(place ? '' : photoOf);
  const second = usePlacePhoto(place ? '' : (photoFallback ?? ''));
  const own = usePlacePhotoFor(place);
  // A city's own cover (an admin's pick or our hand-picked landmark) beats a looked-up photo, so San Francisco shows the Golden Gate.
  const cityKey = place ? '' : photoOf.trim().toLowerCase();
  const cover = cityKey ? (adminCover(cityKey) ?? curatedCover(cityKey)) : null;
  const photo = place ? own : (cover?.url ?? first ?? (photoFallback ? second : null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plan = async () => {
    if (!user) return router.push('/sign-in');
    setBusy(true);
    setError(null);
    try {
      const trip = await createTrip({ title: tripTitle, visibility: 'private', coverEmoji: '✈️' });
      for (const item of items) await addItem(trip.id, item);
      router.push(`/trips/${trip.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Linked href={href}>
        <View>
          <Photo id={id} url={photo?.url} icon={icon} height={190} standIn={place ? standInFor(place.category, place.subtype, place.title) : undefined} />
          {off >= 10 ? <OffBadge off={off} /> : null}
        </View>
      </Linked>
      <View style={{ gap: 2 }}>
        {/* Name and price share the top line; where and "round trip" the next. */}
        <View style={styles.row}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16, flexShrink: 1 }}>
            {href ? <Link href={href}>{title}</Link> : title}
          </ThemedText>
          {price ? (
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              {price}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.row}>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
            {[kicker, badge].filter(Boolean).join(' · ')}
          </ThemedText>
          {price && priceNote ? (
            <ThemedText type="small" themeColor="textSecondary">
              {priceNote}
            </ThemedText>
          ) : null}
        </View>
        {(Array.isArray(facts) ? facts : [facts]).filter(Boolean).map((line, i) => (
          <View key={i} style={styles.facts}>
            {logo && i === 0 ? <Image source={{ uri: logo }} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors /> : null}
            <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
              {line}
            </ThemedText>
          </View>
        ))}
        {extra}
      </View>
      <View style={styles.actions}>
        {heart ? <HeartButton thing={heart} look="stat" /> : null}
        {book ? (
          <Pressable onPress={book.onPress} hitSlop={8} accessibilityRole="link">
            <ThemedText type="small" themeColor="textSecondary">
              {book.label} ↗
            </ThemedText>
          </Pressable>
        ) : null}
        <Pressable onPress={plan} disabled={busy} hitSlop={8} accessibilityRole="button">
          <ThemedText type="small" themeColor="textSecondary" style={{ opacity: busy ? 0.5 : 1 }}>
            {busy ? 'Making your trip…' : 'Plan this trip'}
          </ThemedText>
        </Pressable>
        {save ? (
          <Pressable onPress={() => (user ? pickTripFor(save) : router.push('/sign-in'))} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" themeColor="textSecondary">
              Save to a trip
            </ThemedText>
          </Pressable>
        ) : (
          <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 120 }}>
            <SaveToTrip items={items} newTripTitle={tripTitle} label="Add to a trip" quiet />
          </View>
        )}
      </View>
      {more ? (
        <Link href={more.href}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
            {more.label} →
          </ThemedText>
        </Link>
      ) : null}
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Wraps its child in a link when there's somewhere to go. */
function Linked({ href, children }: { href?: Href; children: React.ReactNode }) {
  if (!href) return <>{children}</>;
  return (
    <Link href={href} asChild>
      <Pressable>{children}</Pressable>
    </Link>
  );
}

/** A quiet grey note under the filters: where the deals come from. */
export function SampleNote({ what, children }: { what?: string; children?: React.ReactNode }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {children ?? `Sample ${what} for now, to show how this will work. Live prices are coming.`}
    </ThemedText>
  );
}

/**
 * "-74%" in the photo's top right corner, greener the better the deal: deep green from half off,
 * our accent from 30%, a quiet dark glass below that.
 */
function OffBadge({ off }: { off: number }) {
  const bg = off >= 50 ? '#0A7D6D' : off >= 30 ? Accent : 'rgba(0,0,0,0.55)';
  return (
    <View style={[styles.off, { backgroundColor: bg }]} accessibilityLabel={`${off}% below the usual fare`}>
      <ThemedText style={styles.offText}>-{off}%</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.two },
  off: { position: 'absolute', top: 12, right: 12, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  offText: { color: '#fff', fontSize: 13, lineHeight: 16, fontWeight: '700' },
  card: { gap: Spacing.two },
  facts: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { width: 16, height: 16, borderRadius: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.four },
});
