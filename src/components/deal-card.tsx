import { Image } from 'expo-image';
import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { addItem, createTrip, PlanLimitError } from '@/lib/api';
import { usePlacePhoto } from '@/lib/place-photos';
import { selectCurrentUser, useStore, type NewItem } from '@/lib/store';

import type { Heartable } from '@/lib/hearts';

import { HeartButton } from './heart-button';
import { Photo } from './place-card';
import { SaveToTrip } from './save-to-trip';
import { ThemedText } from './themed-text';

/**
 * A deal, kept quiet: the photo with only a heart on it, then the name, where, one price line and one
 * line of facts, all below the photo so they're readable on any picture. Actions are small grey links.
 */
export function DealCard({
  id,
  photoOf,
  photoFallback,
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
  heart,
  href,
  more,
}: {
  id: string;
  /** What to find a photo of, e.g. "Lisbon" or "Park Hyatt Tokyo". */
  photoOf: string;
  /** A second place to try when the first has no photo, e.g. the hotel's city. */
  photoFallback?: string;
  icon?: string;
  kicker: string;
  title: string;
  /** Left out when there's no real price to show. */
  price?: string;
  priceNote?: string;
  off?: number;
  badge?: string;
  facts?: string;
  /** A small logo at the start of the facts line, e.g. the airline's. */
  logo?: string;
  extra?: React.ReactNode;
  /** The booking link, shown first among the quiet actions: "See flights", "See prices". */
  book?: { label: string; onPress: () => void };
  tripTitle: string;
  items: NewItem[];
  /** What the heart keeps, e.g. the hotel. No heart when left out. */
  heart?: Heartable;
  /** The thing's own page (e.g. the hotel's place page): the photo and name open it. */
  href?: Href;
  /** A quiet link after the actions, e.g. "More hotels in Lisbon". */
  more?: { href: Href; label: string };
}) {
  const user = useStore(selectCurrentUser);
  const first = usePlacePhoto(photoOf);
  const second = usePlacePhoto(photoFallback ?? '');
  const photo = first ?? (photoFallback ? second : null);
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
          <Photo id={id} url={photo?.url} icon={icon} height={190} />
          {heart ? <HeartButton thing={heart} /> : null}
        </View>
      </Linked>
      <View style={{ gap: 2 }}>
        <Linked href={href}>
          <ThemedText type="smallBold" numberOfLines={1} style={{ fontSize: 16 }}>
            {title}
          </ThemedText>
        </Linked>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {[kicker, badge].filter(Boolean).join(' · ')}
        </ThemedText>
        {price ? (
          <ThemedText type="small" numberOfLines={1}>
            <ThemedText type="smallBold">{price}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {` ${priceNote ?? ''}${off > 0 ? ` · ${off}% below usual` : ''}`}
            </ThemedText>
          </ThemedText>
        ) : null}
        {facts ? (
          <View style={styles.facts}>
            {logo ? <Image source={{ uri: logo }} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors /> : null}
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
              {facts}
            </ThemedText>
          </View>
        ) : null}
        {extra}
      </View>
      <View style={styles.actions}>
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
        <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 120 }}>
          <SaveToTrip items={items} newTripTitle={tripTitle} label="Add to a trip" quiet />
        </View>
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

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  facts: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { width: 16, height: 16, borderRadius: 3 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.four },
});
